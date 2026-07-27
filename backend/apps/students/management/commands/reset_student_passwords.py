"""
apps/students/management/commands/reset_student_passwords.py

Bulk-resets every student whose password does not match the default
('student123') back to that default.
"""

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.students.models import Student

DEFAULT_STUDENT_PASSWORD = "student123"


class Command(BaseCommand):
    help = "Reset all students without the default password back to it."

    def add_arguments(self, parser):
        parser.add_argument(
            "--apply",
            action="store_true",
            help="Actually perform the reset. Without this flag, only lists affected students.",
        )
        parser.add_argument(
            "--password",
            type=str,
            default=DEFAULT_STUDENT_PASSWORD,
            help="Password to reset affected students to (default: student123).",
        )

    def handle(self, *args, **options):
        apply_changes = options["apply"]
        new_password = options["password"]

        students = Student.objects.select_related("user").all()

        affected = []
        for student in students:
            if not student.user_id:
                self.stdout.write(
                    self.style.WARNING(
                        f"SKIP {student.admission_number}: no linked user account."
                    )
                )
                continue
            if not student.user.check_password(new_password):
                affected.append(student)

        if not affected:
            self.stdout.write(self.style.SUCCESS("No students need a password reset."))
            return

        self.stdout.write(
            f"Found {len(affected)} student(s) not matching password '{new_password}'."
        )

        if not apply_changes:
            for s in affected:
                self.stdout.write(f"  - {s.admission_number} (user: {s.user.username})")
            self.stdout.write(
                self.style.WARNING(
                    "\nDry run only. Re-run with --apply to actually reset these passwords."
                )
            )
            return

        with transaction.atomic():
            for s in affected:
                s.user.set_password(new_password)
                s.user.save(update_fields=["password"])

        self.stdout.write(
            self.style.SUCCESS(
                f"Reset {len(affected)} student password(s) to '{new_password}'."
            )
        )