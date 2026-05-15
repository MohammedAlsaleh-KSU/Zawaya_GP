from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class ProfileApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='profile_user',
            email='profile@test.com',
            password='oldpass123',
            is_customer=True,
        )
        self.client.force_authenticate(user=self.user)

    def test_username_and_email_are_read_only(self):
        r = self.client.patch(
            '/api/auth/profile/',
            {'username': 'new_name', 'email': 'new@test.com'},
            format='json',
        )
        self.assertEqual(r.status_code, status.HTTP_200_OK, r.data)
        self.user.refresh_from_db()
        self.assertEqual(self.user.username, 'profile_user')
        self.assertEqual(self.user.email, 'profile@test.com')

    def test_change_password(self):
        r = self.client.post(
            '/api/auth/change-password/',
            {
                'current_password': 'oldpass123',
                'new_password': 'newpass456',
                'new_password_confirm': 'newpass456',
            },
            format='json',
        )
        self.assertEqual(r.status_code, status.HTTP_200_OK, r.data)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('newpass456'))

    def test_change_password_wrong_current(self):
        r = self.client.post(
            '/api/auth/change-password/',
            {
                'current_password': 'wrong',
                'new_password': 'newpass456',
                'new_password_confirm': 'newpass456',
            },
            format='json',
        )
        self.assertEqual(r.status_code, status.HTTP_400_BAD_REQUEST)
