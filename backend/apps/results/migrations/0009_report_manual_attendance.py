from django.core.validators import MinValueValidator
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('results', '0008_alter_result_options_remove_result_school_class_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='report',
            name='manual_attendance',
            field=models.BooleanField(
                default=False,
                help_text='If True, use the typed-in attendance_* fields instead of the Attendance model.',
            ),
        ),
        migrations.AddField(
            model_name='report',
            name='attendance_absent',
            field=models.PositiveIntegerField(
                default=0,
                help_text='Manual override: days absent. Only used when manual_attendance=True.',
                validators=[MinValueValidator(0)],
            ),
        ),
        migrations.AddField(
            model_name='report',
            name='attendance_late',
            field=models.PositiveIntegerField(
                default=0,
                help_text='Manual override: days late. Only used when manual_attendance=True.',
                validators=[MinValueValidator(0)],
            ),
        ),
    ]
