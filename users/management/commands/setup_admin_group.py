"""
Grant staff users full admin access to Zawaya models.

Usage:
  python manage.py setup_admin_group
  python manage.py setup_admin_group --username staff1

Superusers already have all permissions. Use this for is_staff users
who should manage disputes, users, and catalog data without superuser flag.
"""
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group, Permission
from django.core.management.base import BaseCommand

GROUP_NAME = 'Zawaya Admins'

# Apps whose models appear in Django admin for this project
ADMIN_APP_LABELS = ('users', 'services', 'products', 'auth')


class Command(BaseCommand):
    help = 'Create Zawaya Admins group with full model permissions and optionally assign users.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--username',
            action='append',
            dest='usernames',
            help='Add this user to the Zawaya Admins group (repeat for multiple users).',
        )

    def handle(self, *args, **options):
        group, created = Group.objects.get_or_create(name=GROUP_NAME)
        perms = Permission.objects.filter(content_type__app_label__in=ADMIN_APP_LABELS)
        group.permissions.set(perms)

        if created:
            self.stdout.write(self.style.SUCCESS(f'Created group "{GROUP_NAME}".'))
        else:
            self.stdout.write(f'Updated permissions on group "{GROUP_NAME}".')
        self.stdout.write(f'Assigned {perms.count()} permissions.')

        usernames = options.get('usernames') or []
        User = get_user_model()
        for username in usernames:
            try:
                user = User.objects.get(username=username)
            except User.DoesNotExist:
                self.stderr.write(self.style.ERROR(f'User not found: {username}'))
                continue
            user.groups.add(group)
            user.is_staff = True
            user.save(update_fields=['is_staff'])
            self.stdout.write(
                self.style.SUCCESS(
                    f'Added {username} to "{GROUP_NAME}" (is_staff=True).',
                ),
            )

        self.stdout.write(
            '\nTip: Create a superuser with: python manage.py createsuperuser\n'
            'Or assign staff: python manage.py setup_admin_group --username youruser',
        )
