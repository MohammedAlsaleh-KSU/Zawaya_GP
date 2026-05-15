"""
API tests for Make My Design (customer + designer flow).
"""
from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from users.models import Customer, Designer
from .models import DesignRequest, Proposal

User = get_user_model()


def _make_customer(username="tcust1"):
    u = User.objects.create_user(
        username=username,
        password="pass12345",
        email=f"{username}@test.com",
        is_customer=True,
        is_designer=False,
        is_vendor=False,
    )
    return u, Customer.objects.get(user=u)


def _make_designer(username="tdes1"):
    u = User.objects.create_user(
        username=username,
        password="pass12345",
        email=f"{username}@test.com",
        is_customer=False,
        is_designer=True,
        is_vendor=False,
    )
    return u, Designer.objects.get(user=u)


class MakeMyDesignFlowTests(APITestCase):
    """Happy path: post request → offer → accept → deliver → approve."""

    def setUp(self):
        self.cust_user, self.customer = _make_customer("mm_flow_cust")
        self.des_user, self.designer = _make_designer("mm_flow_des")

    def test_full_flow_create_through_completed(self):
        self.client.force_authenticate(user=self.cust_user)

        # 1) Customer creates design request
        r = self.client.post(
            "/api/services/request/create/",
            {
                "description": "Need a modern desk",
                "budget": "1200.00",
            },
            format="json",
        )
        self.assertEqual(r.status_code, status.HTTP_201_CREATED, r.data)
        req_id = r.data["id"]
        self.assertEqual(r.data.get("status"), "open")

        # 2) Designer lists open requests
        self.client.force_authenticate(user=self.des_user)
        r = self.client.get("/api/services/requests/open/")
        self.assertEqual(r.status_code, status.HTTP_200_OK)
        ids = [row["id"] for row in r.data]
        self.assertIn(req_id, ids)

        # 3) Designer submits proposal (contact required)
        r = self.client.post(
            "/api/services/offer/submit/",
            {
                "request": req_id,
                "price": "900.00",
                "expected_time": "2 weeks",
                "message": "I can build it.",
                "contact_phone": "+966500000000",
                "contact_email": "designer@test.com",
            },
            format="json",
        )
        self.assertEqual(r.status_code, status.HTTP_201_CREATED, r.data)
        prop_id = r.data["id"]

        # 4) Customer accepts offer
        self.client.force_authenticate(user=self.cust_user)
        r = self.client.post(f"/api/services/offer/{prop_id}/accept/", {}, format="json")
        self.assertEqual(r.status_code, status.HTTP_200_OK, r.data)

        dr = DesignRequest.objects.get(id=req_id)
        self.assertEqual(dr.status, "in_progress")
        prop = Proposal.objects.get(id=prop_id)
        self.assertEqual(prop.status, "accepted")

        # 5) Designer delivers
        self.client.force_authenticate(user=self.des_user)
        r = self.client.post(f"/api/services/requests/{req_id}/deliver/", {}, format="json")
        self.assertEqual(r.status_code, status.HTTP_200_OK, r.data)
        dr.refresh_from_db()
        self.assertEqual(dr.status, "delivered")

        # 6) Customer approves → completed
        self.client.force_authenticate(user=self.cust_user)
        r = self.client.post(f"/api/services/requests/{req_id}/approve/", {}, format="json")
        self.assertEqual(r.status_code, status.HTTP_200_OK, r.data)
        dr.refresh_from_db()
        self.assertEqual(dr.status, "completed")


class MakeMyDesignRoleTests(APITestCase):
    def setUp(self):
        self.cust_user, self.customer = _make_customer("mm_role_cust")
        self.des_user, self.designer = _make_designer("mm_role_des")

    def test_designer_cannot_create_request(self):
        self.client.force_authenticate(user=self.des_user)
        r = self.client.post(
            "/api/services/request/create/",
            {"description": "x", "budget": "100.00"},
            format="json",
        )
        self.assertEqual(r.status_code, status.HTTP_403_FORBIDDEN)

    def test_customer_cannot_submit_offer(self):
        dr = DesignRequest.objects.create(
            customer=self.customer,
            description="Job",
            budget=Decimal("500.00"),
            status="open",
        )
        self.client.force_authenticate(user=self.cust_user)
        r = self.client.post(
            "/api/services/offer/submit/",
            {
                "request": dr.id,
                "price": "400.00",
                "expected_time": "1 week",
                "message": "Hi",
                "contact_phone": "+966500000001",
                "contact_email": "c@test.com",
            },
            format="json",
        )
        self.assertEqual(r.status_code, status.HTTP_403_FORBIDDEN)

    def test_my_requests_returns_only_own(self):
        other_user, other_customer = _make_customer("mm_other_cust")
        DesignRequest.objects.create(
            customer=self.customer,
            description="Mine",
            budget=Decimal("100.00"),
            status="open",
        )
        DesignRequest.objects.create(
            customer=other_customer,
            description="Not mine",
            budget=Decimal("200.00"),
            status="open",
        )
        self.client.force_authenticate(user=self.cust_user)
        r = self.client.get("/api/services/requests/mine/")
        self.assertEqual(r.status_code, status.HTTP_200_OK)
        self.assertEqual(len(r.data), 1)
        self.assertEqual(r.data[0]["description"], "Mine")


class MakeMyDesignDisputeTests(APITestCase):
    def setUp(self):
        self.cust_user, self.customer = _make_customer("mm_disp_cust")
        self.des_user, self.designer = _make_designer("mm_disp_des")

    def _create_in_progress_request(self):
        dr = DesignRequest.objects.create(
            customer=self.customer,
            description="Dispute test",
            budget=Decimal("800.00"),
            status="in_progress",
        )
        Proposal.objects.create(
            request=dr,
            designer=self.designer,
            price=Decimal("700.00"),
            expected_time="1 week",
            message="On it",
            contact_phone="+966500000002",
            contact_email="des@test.com",
            status="accepted",
        )
        return dr

    def test_customer_dispute_requires_message(self):
        dr = self._create_in_progress_request()
        self.client.force_authenticate(user=self.cust_user)
        r = self.client.post(
            f"/api/services/requests/{dr.id}/dispute/",
            {"message": "too short"},
            format="json",
        )
        self.assertEqual(r.status_code, status.HTTP_400_BAD_REQUEST)
        dr.refresh_from_db()
        self.assertEqual(dr.status, "in_progress")
        self.assertEqual(dr.dispute_message, "")

    def test_customer_dispute_saves_message(self):
        dr = self._create_in_progress_request()
        self.client.force_authenticate(user=self.cust_user)
        msg = "The delivered design does not match what we agreed."
        r = self.client.post(
            f"/api/services/requests/{dr.id}/dispute/",
            {"message": msg},
            format="json",
        )
        self.assertEqual(r.status_code, status.HTTP_200_OK, r.data)
        dr.refresh_from_db()
        self.assertEqual(dr.status, "disputed")
        self.assertEqual(dr.dispute_message, msg)

    def test_designer_dispute_saves_message(self):
        dr = self._create_in_progress_request()
        self.client.force_authenticate(user=self.des_user)
        msg = "Customer is not responding to revision requests at all."
        r = self.client.post(
            f"/api/services/requests/{dr.id}/designer-dispute/",
            {"message": msg},
            format="json",
        )
        self.assertEqual(r.status_code, status.HTTP_200_OK, r.data)
        dr.refresh_from_db()
        self.assertEqual(dr.status, "disputed")
        self.assertEqual(dr.dispute_message, msg)
