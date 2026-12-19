from decimal import Decimal
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status
from cart.models import Cart
from .models import Order, OrderItem

def order_payload(order):
    items = [{
        "id": i.id, "title": i.title, "brand": i.brand, "model_code": i.model_code,
        "imageUrl": i.imageUrl, "price": f"{i.price:.2f}", "quantity": i.quantity,
        "status": i.status,
    } for i in order.items.all()]
    return {
        "id": order.id, "created_at": order.created_at.isoformat(),
        "status": "delivered" if items and all(i["status"] == "delivered" for i in items)
        else "cancelled" if items and all(i["status"] == "cancelled" for i in items)
        else "shipped" if any(i["status"] in ("shipped", "delivered") for i in items)
        else "placed",
        "payment_method": order.payment_method, "delivery_type": order.delivery_type,
        "address": {"full_name": order.full_name, "phone": order.phone, "address": order.address,
                    "city": order.city, "state": order.state, "pincode": order.pincode},
        "total": f"{order.total:.2f}", "is_paid": order.is_paid,
        "item_count": sum(i["quantity"] for i in items),
        "can_cancel": any(i["status"] == "placed" for i in items),
        "items": items,
    }

class OrderListCreateView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        return Response([order_payload(o) for o in Order.objects.filter(user=request.user).order_by("-created_at")])
    @transaction.atomic
    def post(self, request):
        try:
            cart = Cart.objects.get(user=request.user)
        except Cart.DoesNotExist:
            return Response({"detail": "Cart is empty."}, status=400)
        cart_items = list(cart.items.select_related("product"))
        if not cart_items:
            return Response({"detail": "Cart is empty."}, status=400)
        address = request.data.get("address", {})
        required = ("full_name", "phone", "address", "city", "state", "pincode")
        if any(not address.get(field) for field in required):
            return Response({"address": ["All address fields are required."]}, status=400)
        total = sum((item.product.price * item.quantity for item in cart_items), Decimal("0"))
        order = Order.objects.create(
            user=request.user,
            payment_method=request.data.get("payment_method", "COD"),
            delivery_type=request.data.get("delivery_type", "STANDARD"),
            full_name=address["full_name"], phone=address["phone"], address=address["address"],
            city=address["city"], state=address["state"], pincode=address["pincode"], total=total,
        )
        for item in cart_items:
            p = item.product
            OrderItem.objects.create(order=order, product=p, seller=p.seller, title=p.title,
                brand=p.brand, model_code=p.model_code, imageUrl=p.imageUrl,
                price=p.price, quantity=item.quantity)
        cart.items.all().delete()
        return Response(order_payload(order), status=201)

class OrderDetailView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request, pk):
        order = get_object_or_404(Order, pk=pk, user=request.user)
        return Response(order_payload(order))
    def post(self, request, pk):
        order = get_object_or_404(Order, pk=pk, user=request.user)
        if not order.items.filter(status="placed").exists():
            return Response({"detail": "Order cannot be cancelled."}, status=400)
        order.items.filter(status="placed").update(status="cancelled")
        return Response(order_payload(order))
