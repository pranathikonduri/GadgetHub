from django.conf import settings
from django.db import models
from products.models import Product

class Order(models.Model):
    PAYMENT_CHOICES = (("COD", "COD"), ("CARD", "CARD"))
    DELIVERY_CHOICES = (("STANDARD", "Standard"), ("EXPRESS", "Express"))
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="orders")
    payment_method = models.CharField(max_length=10, choices=PAYMENT_CHOICES)
    delivery_type = models.CharField(max_length=10, choices=DELIVERY_CHOICES)
    full_name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20)
    address = models.CharField(max_length=300)
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    pincode = models.CharField(max_length=20)
    total = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    is_paid = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

class OrderItem(models.Model):
    STATUS_CHOICES = (("placed", "Placed"), ("shipped", "Shipped"), ("delivered", "Delivered"), ("cancelled", "Cancelled"))
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True)
    seller = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="sold_items")
    title = models.CharField(max_length=200)
    brand = models.CharField(max_length=100)
    model_code = models.CharField(max_length=50)
    imageUrl = models.URLField(max_length=500)
    price = models.DecimalField(max_digits=12, decimal_places=2)
    quantity = models.PositiveIntegerField(default=1)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="placed")

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if self.order.items.exclude(status="cancelled").count() == 0:
            return
        if not self.order.items.exclude(status="delivered").exclude(status="cancelled").exists():
            if self.order.payment_method == "COD":
                self.order.is_paid = True
                self.order.save(update_fields=["is_paid"])
