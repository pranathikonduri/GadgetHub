from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from cart.models import Cart, CartItem
from orders.models import Order
from products.models import Product


class OrderCheckoutTests(TestCase):
    def setUp(self):
        user_model = get_user_model()
        self.customer = user_model.objects.create_user(
            username="customer", password="password", user_type="customer"
        )
        seller = user_model.objects.create_user(
            username="seller", password="password", user_type="seller"
        )
        product = Product.objects.create(
            title="Test phone",
            brand="Test",
            model_code="TEST-001",
            category="Mobiles",
            price=Decimal("100.00"),
            imageUrl="https://example.com/test-phone.jpg",
            seller=seller,
        )
        self.cart = Cart.objects.create(user=self.customer)
        CartItem.objects.create(cart=self.cart, product=product, quantity=2)
        self.client = APIClient()
        self.client.force_authenticate(user=self.customer)
        self.checkout_data = {
            "payment_method": "COD",
            "delivery_type": "STANDARD",
            "address": {
                "full_name": "Test Customer",
                "phone": "1234567890",
                "address": "1 Test Street",
                "city": "Test City",
                "state": "Test State",
                "pincode": "123456",
            },
        }

    def test_checkout_returns_order_and_clears_cart(self):
        response = self.client.post("/api/orders/", self.checkout_data, format="json")

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["item_count"], 2)
        self.assertEqual(response.data["total"], "200.00")
        self.assertEqual(Order.objects.filter(user=self.customer).count(), 1)
        self.assertFalse(self.cart.items.exists())

    def test_checkout_rolls_back_if_order_response_fails(self):
        with patch("orders.views.order_payload", side_effect=RuntimeError("response failed")):
            with self.assertRaises(RuntimeError):
                self.client.post("/api/orders/", self.checkout_data, format="json")

        self.assertFalse(Order.objects.filter(user=self.customer).exists())
        self.assertTrue(self.cart.items.exists())
