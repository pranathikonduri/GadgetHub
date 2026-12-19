from django.urls import path
from .views import SellerProductListView, SellerProductDetailView, SellerOrderListView, SellerOrderAdvanceView, SellerDashboardView

urlpatterns = [
    path("products/", SellerProductListView.as_view()),
    path("products/<int:pk>/", SellerProductDetailView.as_view()),
    path("orders/", SellerOrderListView.as_view()),
    path("orders/<int:pk>/advance/", SellerOrderAdvanceView.as_view()),
    path("dashboard/", SellerDashboardView.as_view()),
]
