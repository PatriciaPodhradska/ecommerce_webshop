from django.db.models import Prefetch
from rest_framework import serializers
from .models import Cart, CartItem
from .pricing import item_issue, price_breakdown
from apps.products.models import Product
from apps.products.serializers import ProductSerializer

MAX_GUEST_ITEMS = 100


class CartItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    subtotal = serializers.ReadOnlyField()
    issue = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = ('id', 'product', 'quantity', 'subtotal', 'issue', 'created_at')

    def get_issue(self, obj):
        return item_issue(obj.product, obj.quantity)


def cart_items_prefetch():
    return Prefetch(
        'items',
        queryset=CartItem.objects.select_related('product__category')
        .prefetch_related('product__images')
        .order_by('id'),
    )


def get_user_cart(user):
    cart, _ = Cart.objects.get_or_create(user=user)
    return Cart.objects.prefetch_related(cart_items_prefetch()).get(pk=cart.pk)


def cart_response(items, cart=None, context=None):
    """Cart payload shared by the saved cart and the guest-cart preview."""
    items = list(items)
    item_data = CartItemSerializer(items, many=True, context=context).data
    totals = price_breakdown(sum((item.subtotal for item in items), 0))
    return {
        'id': cart.id if cart else 0,
        'items': item_data,
        'total_items': sum(item.quantity for item in items),
        **{key: str(value) for key, value in totals.items()},
        'can_checkout': bool(items) and not any(entry['issue'] for entry in item_data),
        'created_at': cart.created_at if cart else None,
        'updated_at': cart.updated_at if cart else None,
    }


class UpdateCartItemSerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=0)


class AddToCartSerializer(serializers.Serializer):
    product_id = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1, default=1)

    def validate_product_id(self, value):
        try:
            return Product.objects.get(id=value, is_active=True)
        except Product.DoesNotExist:
            raise serializers.ValidationError("Product not found")


class GuestCartLineSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, max_value=1000)


class GuestCartSerializer(serializers.Serializer):
    items = GuestCartLineSerializer(many=True, max_length=MAX_GUEST_ITEMS)

    def unsaved_items(self):
        """Build unsaved CartItems so guest carts reuse the normal cart payload."""
        quantities = {}
        for line in self.validated_data['items']:
            quantities[line['product_id']] = quantities.get(line['product_id'], 0) + line['quantity']
        products = Product.objects.filter(id__in=quantities).select_related('category').prefetch_related('images')
        by_id = {product.id: product for product in products}
        # Guest lines use the product id as their id, since they aren't saved rows.
        return [
            CartItem(id=product_id, product=by_id[product_id], quantity=quantity)
            for product_id, quantity in quantities.items()
            if product_id in by_id
        ]
