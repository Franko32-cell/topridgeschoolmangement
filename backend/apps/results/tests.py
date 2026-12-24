from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.classes.models import SchoolClass
from apps.results.models import MockResult
from apps.students.models import Student
from apps.subjects.models import Subject


class MockResultBulkSaveTests(TestCase):
    def setUp(self):
        user_model = get_user_model()
        admin = user_model.objects.create_user(
            username="mock-results-admin",
            password="test-password",
            role="admin",
        )
        self.client = APIClient()
        self.client.force_authenticate(user=admin)
        self.url = reverse("mock-result-bulk-save")

        self.school_class = SchoolClass.objects.create(
            name="JHS 3",
            level="basic_7_9",
        )
        student_user = user_model.objects.create_user(
            username="mock-results-student",
            password="test-password",
            role="student",
        )
        self.student = Student.objects.create(
            user=student_user,
            admission_number="TR-MOCK-001",
            student_name="Test Candidate",
            school_class=self.school_class,
        )
        self.english = Subject.objects.create(
            name="English Language",
            school_class=self.school_class,
        )
        self.mathematics = Subject.objects.create(
            name="Mathematics",
            school_class=self.school_class,
        )

    def record(self, subject, score):
        return {
            "student": self.student.id,
            "subject": subject.id,
            "school_class": self.school_class.id,
            "mock": "mock1",
            "year": 2026,
            "score": score,
        }

    def test_bulk_save_creates_multiple_scores_and_updates_existing_scores(self):
        response = self.client.post(
            self.url,
            [self.record(self.english, 45), self.record(self.mathematics, 90)],
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, {"saved": 2, "errors": []})
        self.assertEqual(MockResult.objects.count(), 2)

        response = self.client.post(
            self.url,
            [self.record(self.english, 72.5)],
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, {"saved": 1, "errors": []})
        self.assertEqual(MockResult.objects.count(), 2)
        self.assertEqual(
            MockResult.objects.get(student=self.student, subject=self.english).score,
            72.5,
        )

    def test_blank_score_does_not_clear_an_existing_score(self):
        result = MockResult.objects.create(
            student=self.student,
            subject=self.english,
            school_class=self.school_class,
            mock="mock1",
            year=2026,
            score=61.5,
        )

        response = self.client.post(
            self.url,
            [self.record(self.english, "")],
            format="json",
        )

        result.refresh_from_db()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, {"saved": 0, "errors": []})
        self.assertEqual(result.score, 61.5)

    def test_out_of_range_score_is_rejected(self):
        response = self.client.post(
            self.url,
            [self.record(self.english, 101)],
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data["saved"], 0)
        self.assertEqual(len(response.data["errors"]), 1)
        self.assertIn("score must be between 0 and 100", response.data["errors"][0]["error"])
        self.assertFalse(MockResult.objects.exists())
