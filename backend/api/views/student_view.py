from rest_framework.viewsets import ModelViewSet
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework import status

from apps.students.models import Student
from api.serializers.student_serializer import StudentSerializer

DEFAULT_STUDENT_PASSWORD = "student123"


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
        # Only admins/teachers can trigger a password reset.
        if self.action == "reset_password":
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