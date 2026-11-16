import random
from decimal import Decimal
from pathlib import Path

from django.core.files import File
from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand
from django.utils.text import slugify

from apps.products.models import Category, Product

SEED_IMAGE = Path(__file__).resolve().parents[2] / 'seed_data' / 'mock-product.jpg'
SEED_IMAGE_NAME = 'products/mock-product.jpg'

ITEMS = [
    # (name, sku code, min price, max price, description)
    ('Hoodie', 'HOOD', 35, 70, 'Soft brushed-fleece hoodie with a kangaroo pocket and adjustable drawstring hood.'),
    ('Chinos', 'CHIN', 30, 60, 'Slim-fit stretch chinos that work for the office and the weekend.'),
    ('Denim Jacket', 'DJKT', 55, 110, 'Classic trucker-style denim jacket with button-flap chest pockets.'),
    ('Polo Shirt', 'POLO', 20, 45, 'Breathable piqué cotton polo with a ribbed collar.'),
    ('Sweater', 'SWTR', 40, 85, 'Midweight knit crewneck sweater, warm without the bulk.'),
    ('Cargo Shorts', 'CRGO', 22, 40, 'Durable cotton twill shorts with roomy side cargo pockets.'),
    ('Rain Jacket', 'RAIN', 60, 130, 'Lightweight waterproof shell with taped seams and a packable hood.'),
    ('Flannel Shirt', 'FLNL', 28, 55, 'Brushed cotton flannel shirt in a relaxed fit.'),
    ('Joggers', 'JOGR', 25, 50, 'Tapered joggers with an elastic waistband and zip pockets.'),
    ('Beanie', 'BEAN', 10, 25, 'Ribbed knit beanie with a fold-over cuff.'),
]

COLORS = ['Black', 'Navy', 'Olive', 'Grey', 'Sand']


class Command(BaseCommand):
    help = 'Create mock clothing products for local development (safe to re-run).'

    def handle(self, *args, **options):
        rng = random.Random(42)
        category, _ = Category.objects.get_or_create(
            slug='clothing', defaults={'name': 'Clothing'}
        )

        # All mock products share one stored file instead of 50 copies.
        if not default_storage.exists(SEED_IMAGE_NAME):
            with SEED_IMAGE.open('rb') as f:
                default_storage.save(SEED_IMAGE_NAME, File(f))

        created = 0
        images_added = 0
        for item_index, (item, code, low, high, description) in enumerate(ITEMS):
            for color_index, color in enumerate(COLORS):
                number = item_index * len(COLORS) + color_index + 1
                name = f'{color} {item}'
                price = Decimal(rng.randint(low, high)) - Decimal('0.01')
                stock = 0 if number % 10 == 0 else rng.randint(3, 80)

                product, was_created = Product.objects.get_or_create(
                    sku=f'MOCK-{code}-{color[:3].upper()}',
                    defaults={
                        'name': name,
                        'slug': slugify(name),
                        'description': f'{description} Colour: {color.lower()}.',
                        'price': price,
                        'compare_price': (price * Decimal('1.25')).quantize(Decimal('0.01')) if number % 7 == 0 else None,
                        'category': category,
                        'stock': stock,
                    },
                )
                created += was_created

                if not product.image:
                    product.image.name = SEED_IMAGE_NAME
                    product.save(update_fields=['image'])
                    images_added += 1

        self.stdout.write(self.style.SUCCESS(
            f'{created} mock products created in "{category.name}" '
            f'({len(ITEMS) * len(COLORS) - created} already existed), '
            f'image added to {images_added}.'
        ))
