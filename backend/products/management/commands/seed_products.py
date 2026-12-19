
import os
from datetime import timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone

from products.models import Product
from orders.models import Order, OrderItem


DEMO_IMAGE_URLS = {
    "Mobiles": [
        "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=500&h=500&fit=crop",
        "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=500&h=500&fit=crop",
        "https://images.unsplash.com/photo-1512499617640-c74ae3a79d37?w=500&h=500&fit=crop",
    ],
    "Laptops": [
        "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=500&h=500&fit=crop",
        "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500&h=500&fit=crop",
        "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=500&h=500&fit=crop",
    ],
    "Audio": [
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&h=500&fit=crop",
        "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=500&h=500&fit=crop",
        "https://images.unsplash.com/photo-1484704849700-f032a568e944?w=500&h=500&fit=crop",
    ],
    "Cameras": [
        "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=500&h=500&fit=crop",
        "https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=500&h=500&fit=crop",
        "https://images.unsplash.com/photo-1502982720700-bfff97f2ecac?w=500&h=500&fit=crop",
    ],
}


def demo_image_url(category, index):
    images = DEMO_IMAGE_URLS[category]
    return images[index % len(images)]


class Command(BaseCommand):
    help = "Seed GadgetHub demo accounts, products, and optional orders"

    def add_arguments(self, parser):
        parser.add_argument("--with-orders", action="store_true")

    def handle(self, *args, **options):
        User = get_user_model()

        priya, priya_created = User.objects.get_or_create(
            username="Priya",
            defaults={
                "email": "priya@gadgethub.com",
                "user_type": "seller",
            },
        )
        priya.user_type = "seller"
        if priya_created:
            password = os.environ.get("DEMO_SELLER_PASSWORD")
            if password:
                priya.set_password(password)
            else:
                priya.set_unusable_password()
        priya.save()

        arjun, arjun_created = User.objects.get_or_create(
            username="Arjun",
            defaults={
                "email": "arjun@gadgethub.com",
                "user_type": "customer",
            },
        )
        arjun.user_type = "customer"
        if arjun_created:
            password = os.environ.get("DEMO_CUSTOMER_PASSWORD")
            if password:
                arjun.set_password(password)
            else:
                arjun.set_unusable_password()
        arjun.save()

        category_indexes = {}

        placeholders = Product.objects.filter(
            imageUrl__startswith="https://picsum.photos/seed/gadget",
            category__in=DEMO_IMAGE_URLS.keys(),
        ).order_by("pk")

        for product in placeholders:
            index = category_indexes.get(product.category, 0)
            product.imageUrl = demo_image_url(product.category, index)
            product.save(update_fields=["imageUrl"])
            category_indexes[product.category] = index + 1

        if Product.objects.count() == 0:
            categories = [
                ("Mobiles", "Mobiles", 15),
                ("Laptops", "Laptops", 14),
                ("Audio", "Audio", 13),
                ("Cameras", "Cameras", 12),
            ]

            brands = {
                "Mobiles": ["Apple", "Samsung", "OnePlus"],
                "Laptops": ["Dell", "HP", "Lenovo"],
                "Audio": ["Sony", "JBL", "Boat"],
                "Cameras": ["Canon", "Sony", "Nikon"],
            }

            item_id = 1

            for category, label, count in categories:
                for index in range(count):
                    brand = brands[label][index % len(brands[label])]
                    refurbished = item_id in (9, 11, 18, 20, 42, 50)

                    Product.objects.create(
                        title=f"{brand} {category[:-1]} {index + 1}",
                        brand=brand,
                        model_code=f"{brand[:2].upper()}-{item_id:03}",
                        category=label,
                        price=Decimal(str(4999 + item_id * 137)),
                        imageUrl=demo_image_url(label, index),
                        specs=(
                            f"{category} feature {index + 1}\n"
                            "High performance\n"
                            "1 year service"
                        ),
                        warranty="1 Year Brand Warranty",
                        rating=Decimal(str(3.5 + (item_id % 15) / 10)),
                        total_reviews=20 + item_id * 3,
                        availability=(
                            "Out of Stock" if item_id == 54 else "In Stock"
                        ),
                        is_refurbished=refurbished,
                        description=(
                            f"A reliable {brand} {category.lower()} "
                            "for everyday use."
                        ),
                        seller=priya,
                    )

                    item_id += 1

        if options["with_orders"] and not Order.objects.filter(user=arjun).exists():
            products = list(Product.objects.filter(seller=priya)[:6])

            if len(products) < 6:
                self.stdout.write(
                    self.style.WARNING(
                        "Not enough products to create demo orders."
                    )
                )
            else:
                for index in range(6):
                    created = timezone.now() - timedelta(days=index)

                    order = Order.objects.create(
                        user=arjun,
                        payment_method="COD",
                        delivery_type="STANDARD",
                        full_name="Arjun Kumar",
                        phone="9876543210",
                        address="12 Park Street",
                        city="Hyderabad",
                        state="Telangana",
                        pincode="500001",
                        total=products[index].price,
                        created_at=created,
                    )

                    OrderItem.objects.create(
                        order=order,
                        product=products[index],
                        seller=priya,
                        title=products[index].title,
                        brand=products[index].brand,
                        model_code=products[index].model_code,
                        imageUrl=products[index].imageUrl,
                        price=products[index].price,
                        quantity=1,
                        status=(
                            "delivered" if index % 2 == 0 else "placed"
                        ),
                    )

        self.stdout.write(
            self.style.SUCCESS("GadgetHub data seeded successfully")
        )
