from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('services', '0007_tile_product'),
    ]

    operations = [
        migrations.AddField(
            model_name='proposal',
            name='contact_phone',
            field=models.CharField(blank=True, default='', max_length=32),
        ),
        migrations.AddField(
            model_name='proposal',
            name='contact_email',
            field=models.EmailField(blank=True, default='', max_length=254),
        ),
    ]
