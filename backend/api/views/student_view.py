from rest_framework.viewsets import ModelViewSet
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework import status

from apps.students.models import Student
from api.serializers.student_serializer import StudentSerializer

DEFAULT_STUDENT_PASSWORD = "student123"

PROMOTION_CHAIN = [
    ("Basic 8", "Basic 9"),
    ("Basic 7", "Basic 8"),
    ("Basic 6", "Basic 7"),
    ("Basic 5", "Basic 6"),
    ("Basic 4", "Basic 5"),
    ("Basic 3", "Basic 4"),
    ("Basic 2", "Basic 3"),
    ("Basic 1", "Basic 2"),
]


class IsAdminOrTeacher(IsAuthenticated):
    """Only admins or teachers may reset a student's password."""

    def has_permission(self, request, view):
        return (
            super().has_permission(request, view)
            and getattr(request.user, "role", None) in ("admin", "teacher")
        )


class StudentViewSet(ModelViewSet):
    serializer_class = StudentSerializer
    parser_classes   = [MultiPartParser, FormParser, JSONParser]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = (
            Student.objects
            .select_related("user", "school_class")
            .all()
        )

        school_class     = self.request.query_params.get("school_class")
        admission_number = self.request.query_params.get("admission_number")

        if school_class:
            queryset = queryset.filter(school_class_id=school_class)
        if admission_number:
            queryset = queryset.filter(admission_number__iexact=admission_number)

        return queryset

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["request"] = self.request
        return context

    def get_permissions(self):
        # Only admins/teachers can trigger a password reset or bulk promotion.
        if self.action in ("reset_password", "bulk_promote"):
            return [IsAdminOrTeacher()]
        return super().get_permissions()

    @action(detail=True, methods=["post"], url_path="reset-password")
    def reset_password(self, request, pk=None):
        """
        Reset a student's password back to the default (student123),
        or to a custom value if 'new_password' is supplied in the body.
        """
        student = self.get_object()
        new_password = request.data.get("new_password", "").strip() or DEFAULT_STUDENT_PASSWORD

        if len(new_password) < 6:
            return Response(
                {"error": "Password must be at least 6 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        student.user.set_password(new_password)
        student.user.save(update_fields=["password"])

        return Response(
            {
                "message": f"Password for {student.admission_number} has been reset.",
                "username": student.user.username,
                "default_password_used": new_password == DEFAULT_STUDENT_PASSWORD,
            },
            status=status.HTTP_200_OK,
        )

    @action(detail=False, methods=["post"], url_path="bulk-promote")
    def bulk_promote(self, request):
        """
        Promotes every student up one class level, following the fixed
        Basic 1 -> 2 -> ... -> 8 -> 9 chain. Basic 1 ends up empty after
        this runs. Historical Result/Report rows are untouched -- each
        Result already carries its own school_class snapshot from the
        term it was recorded in, so past reports remain accurate
        regardless of a student's current class.

        This is atomic: every student's current class is captured first,
        then all reassignments are applied together, so processing order
        cannot cause a student to be promoted twice in one run.
        """
        from django.db import transaction
        from apps.classes.models import SchoolClass

        classes_by_name = {c.name: c for c in SchoolClass.objects.all()}

        missing = [
            name for pair in PROMOTION_CHAIN for name in pair
            if name not in classes_by_name
        ]
        if missing:
            return Response(
                {"error": f"Missing expected class(es): {', '.join(sorted(set(missing)))}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        from_classes = [classes_by_name[from_name] for from_name, _ in PROMOTION_CHAIN]
        students_by_from_class = {
            sc.id: list(Student.objects.filter(school_class=sc))
            for sc in from_classes
        }

        summary = []
        with transaction.atomic():
            for from_name, to_name in PROMOTION_CHAIN:
                from_class = classes_by_name[from_name]
                to_class   = classes_by_name[to_name]
                students   = students_by_from_class[from_class.id]

                Student.objects.filter(
                    id__in=[s.id for s in students]
                ).update(school_class=to_class)

                summary.append({
                    "from": from_name,
                    "to":   to_name,
                    "count": len(students),
                })

        return Response({
            "detail": "Promotion complete.",
            "summary": summary,
        }, status=status.HTTP_200_OK)
