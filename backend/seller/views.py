from datetime import timedelta
from django.db.models import Count, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status
from products.models import Product
from products.serializers import ProductSerializer
from orders.models import OrderItem

def seller_required(request):
    return request.user.is_authenticated and request.user.user_type == "seller"

class SellerProductListView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        if not seller_required(request):
            return Response({"detail": "Seller access required."}, status=403)
        qs = Product.objects.filter(seller=request.user)
        search = request.query_params.get("search")
        if search:
            qs = qs.filter(title__icontains=search)
        data = []
        for p in qs:
            data.append({
                "id": p.id, "title": p.title, "brand": p.brand, "model_code": p.model_code,
                "category": p.category, "price": f"{p.price:.2f}",
                "image_url": p.imageUrl, "specs": p.specs, "warranty": p.warranty,
                "availability": p.availability, "is_refurbished": p.is_refurbished,
                "description": p.description,
            })
        return Response({"count": len(data), "results": data})
    def post(self, request):
        if not seller_required(request):
            return Response({"detail": "Seller access required."}, status=403)
        s = ProductSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        s.save(seller=request.user)
        p = s.instance
        return Response({"id": p.id, "image_url": p.imageUrl}, status=201)

class SellerProductDetailView(APIView):
    permission_classes = [IsAuthenticated]
    def get_object(self, request, pk):
        return get_object_or_404(Product, pk=pk, seller=request.user)
    def get(self, request, pk):
        if not seller_required(request):
            return Response({"detail": "Seller access required."}, status=403)
        p = self.get_object(request, pk)
        s = ProductSerializer(p)
        data = s.data
        data["image_url"] = data.pop("imageUrl")
        return Response(data)
    def patch(self, request, pk):
        if not seller_required(request):
            return Response({"detail": "Seller access required."}, status=403)
        p = self.get_object(request, pk)
        s = ProductSerializer(p, data=request.data, partial=True)
        s.is_valid(raise_exception=True)
        s.save(seller=request.user)
        return Response(s.data)
    def delete(self, request, pk):
        if not seller_required(request):
            return Response({"detail": "Seller access required."}, status=403)
        p = get_object_or_404(Product, pk=pk)
        if p.seller_id != request.user.id:
            return Response({"detail": "You may not delete this gadget."}, status=403)
        p.delete()
        return Response(status=204)

class SellerOrderListView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        if not seller_required(request):
            return Response({"detail": "Seller access required."}, status=403)
        rows = []
        for i in OrderItem.objects.filter(seller=request.user).select_related("order").order_by("-order__created_at"):
            rows.append({
                "id": i.id, "order_number": i.order.id, "title": i.title,
                "quantity": i.quantity, "amount": f"{i.price * i.quantity:.2f}", "status": i.status,
            })
        return Response(rows)

class SellerOrderAdvanceView(APIView):
    permission_classes = [IsAuthenticated]
    def patch(self, request, pk):
        if not seller_required(request):
            return Response({"detail": "Seller access required."}, status=403)
        item = get_object_or_404(OrderItem, pk=pk, seller=request.user)
        next_status = {"placed": "shipped", "shipped": "delivered"}
        if item.status not in next_status:
            return Response({"detail": "Status cannot be advanced."}, status=400)
        item.status = next_status[item.status]
        item.save()
        return Response({"id": item.id, "status": item.status})

class SellerDashboardView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        if not seller_required(request):
            return Response({"detail": "Seller access required."}, status=403)
        items = OrderItem.objects.filter(seller=request.user)
        seven = timezone.now() - timedelta(days=6)
        daily = list(items.filter(order__created_at__gte=seven).annotate(day=TruncDate("order__created_at"))
                     .values("day").annotate(sales=Sum("price")).order_by("day"))
        chart = []
        for offset in range(7):
            day = (timezone.now() - timedelta(days=6-offset)).date()
            sale = next((float(d["sales"]) for d in daily if str(d["day"]) == str(day)), 0)
            chart.append({"date": str(day), "sales": sale})
        status_counts = list(items.values("status").annotate(count=Count("id")))
        top = list(items.values("title").annotate(quantity=Sum("quantity"), sales=Sum("price"))
                   .order_by("-sales")[:5])
        return Response({
            "total_sales": f"{items.aggregate(total=Sum('price'))['total'] or 0:.2f}",
            "total_orders": items.values("order").distinct().count(),
            "items_sold": items.aggregate(total=Sum("quantity"))["total"] or 0,
            "still_to_ship": items.filter(status="placed").count(),
            "chart": chart,
            "top_gadgets": top,
            "items_by_status": status_counts,
        })
