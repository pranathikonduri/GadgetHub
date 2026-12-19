from django.conf import settings
from django.db import models

class Product(models.Model):
    CATEGORY_CHOICES = (
        ("Mobiles", "Mobiles"), ("Laptops", "Laptops"), ("Audio", "Audio"),
        ("Cameras", "Cameras"), ("Smart Home", "Smart Home"),
    )
    title = models.CharField(max_length=200)
    brand = models.CharField(max_length=100)
    model_code = models.CharField(max_length=50)
    category = models.CharField(max_length=30, choices=CATEGORY_CHOICES)
    price = models.DecimalField(max_digits=12, decimal_places=2)
    imageUrl = models.URLField(max_length=500)
    specs = models.TextField(blank=True)
    warranty = models.CharField(max_length=200, blank=True)
    rating = models.DecimalField(max_digits=3, decimal_places=1, default=4.0)
    total_reviews = models.PositiveIntegerField(default=0)
    availability = models.CharField(max_length=20, default="In Stock")
    is_refurbished = models.BooleanField(default=False)
    description = models.TextField(blank=True)
    seller = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="products")

    def __str__(self):
        return self.title
