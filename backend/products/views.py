from django.db.models import Q
from rest_framework import generics, filters
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.permissions import IsAuthenticatedOrReadOnly
from .models import Product
from .serializers import ProductSerializer

class ProductListView(generics.ListCreateAPIView):
    serializer_class = ProductSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["category", "brand", "is_refurbished"]
    search_fields = ["title", "brand"]
    ordering_fields = ["price", "rating"]

    def get_queryset(self):
        queryset = Product.objects.all()
        if not (self.request.user.is_authenticated and self.request.user.user_type in ("customer", "seller")):
            queryset = queryset.filter(is_refurbished=False)
        rating = self.request.query_params.get("rating")
        if rating:
            try:
                queryset = queryset.filter(rating__gte=float(rating))
            except ValueError:
                pass
        return queryset.order_by("id")

    def perform_create(self, serializer):
        serializer.save(seller=self.request.user)

class ProductDetailView(generics.RetrieveAPIView):
    serializer_class = ProductSerializer

    def get_queryset(self):
        if self.request.user.is_authenticated:
            return Product.objects.all()
        return Product.objects.filter(is_refurbished=False)
