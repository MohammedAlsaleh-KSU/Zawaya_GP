from django.db import migrations, models


class Migration(migrations.Migration):
    """
    Re-declare contact columns so MySQL gets explicit DEFAULT ''.
    Fixes error 1364 when an INSERT omits these columns (e.g. old app code)
    or when columns were added without a server default.
    """

    dependencies = [
        ('services', '0008_proposal_contact_phone_email'),
    ]

    operations = [
        migrations.AlterField(
            model_name='proposal',
            name='contact_phone',
            field=models.CharField(blank=True, default='', max_length=32),
        ),
        migrations.AlterField(
            model_name='proposal',
            name='contact_email',
            field=models.EmailField(blank=True, default='', max_length=254),
        ),
    ]
