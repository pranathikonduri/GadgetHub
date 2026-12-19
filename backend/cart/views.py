from decimal import Decimal
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status
from products.models import Product
from .models import Cart, CartItem

def get_cart(user):
    cart, _ = Cart.objects.get_or_create(user=user)
    items = []
    total = Decimal("0")
    for item in cart.items.select_related("product"):
        price = item.product.price
        total += price * item.quantity
        items.append({
            "id": item.id,
            "product": item.product_id,
            "product_title": item.product.title,
            "product_model_code": item.product.model_code,
            "product_price": f"{item.product.price:.2f}",
            "quantity": item.quantity,
        })
    return {"id": cart.id, "items": items, "total_items": sum(i["quantity"] for i in items),
            "total_price": f"{total:.2f}"}

class CartView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        return Response(get_cart(request.user))

class CartAddView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        try:
            product = Product.objects.get(pk=request.data["product"])
        except (KeyError, Product.DoesNotExist):
            return Response({"detail": "Product not found."}, status=404)
        cart, _ = Cart.objects.get_or_create(user=request.user)
        item, created = CartItem.objects.get_or_create(cart=cart, product=product)
        if not created:
            item.quantity += int(request.data.get("quantity", 1))
            item.save()
        return Response(get_cart(request.user), status=201)

class CartItemView(APIView):
    permission_classes = [IsAuthenticated]
    def patch(self, request, pk):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        try:
            item = CartItem.objects.get(pk=pk, cart=cart)
        except CartItem.DoesNotExist:
            return Response({"detail": "Cart item not found."}, status=404)
        try:
            quantity = int(request.data["quantity"])
        except (KeyError, ValueError, TypeError):
            return Response({"quantity": ["A valid quantity is required."]}, status=400)
        if quantity < 1:
            return Response({"quantity": ["Quantity must be at least 1."]}, status=400)
        item.quantity = quantity
        item.save()
        return Response(get_cart(request.user))
    def delete(self, request, pk):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        deleted, _ = CartItem.objects.filter(pk=pk, cart=cart).delete()
        if not deleted:
            return Response({"detail": "Cart item not found."}, status=404)
        return Response(status=204)
