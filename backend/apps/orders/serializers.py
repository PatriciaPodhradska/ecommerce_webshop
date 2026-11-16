import uuid
from django.db import transaction
from rest_framework import serializers
from .models import Order, OrderItem
from apps.accounts.models import Address
from apps.accounts.serializers import AddressSerializer
from apps.cart.models import CartItem
from apps.cart.pricing import item_issue, price_breakdown
from apps.products.models import Product
from apps.products.serializers import ProductSerializer

ISSUE_MESSAGES = {
    'unavailable': 'is no longer available',
    'out_of_stock': 'is out of stock',
}


class CheckoutError(Exception):
    pass


class OrderItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    subtotal = serializers.ReadOnlyField()
    
    class Meta:
        model = OrderItem
        fields = ('id', 'product', 'quantity', 'price', 'subtotal')

class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    shipping_address = AddressSerializer(read_only=True)
    
    class Meta:
        model = Order
        fields = ('id', 'order_number', 'status', 'subtotal', 'shipping_cost', 
                 'tax', 'total', 'shipping_address', 'notes', 'items', 'created_at')

class CreateOrderSerializer(serializers.Serializer):
    address_id = serializers.IntegerField()
    notes = serializers.CharField(required=False, allow_blank=True, max_length=1000)
    
    def validate_address_id(self, value):
        try:
            return Address.objects.get(id=value, user=self.context['request'].user, address_type='shipping')
        except Address.DoesNotExist:
            raise serializers.ValidationError("Shipping address not found")
    
    def save(self, **kwargs):
        user = self.context['request'].user
        address = self.validated_data['address_id']
        notes = self.validated_data.get('notes', '')

        with transaction.atomic():
            items = list(CartItem.objects.filter(cart__user=user).order_by('id'))
            if not items:
                raise CheckoutError('Your cart is empty.')

            # Lock the products so two checkouts can't both buy the last item.
            products = Product.objects.select_for_update().in_bulk([item.product_id for item in items])
            problems = []
            for item in items:
                product = products[item.product_id]
                issue = item_issue(product, item.quantity)
                if issue == 'insufficient_stock':
                    problems.append(f'{product.name} has only {product.stock} left')
                elif issue:
                    problems.append(f'{product.name} {ISSUE_MESSAGES[issue]}')
            if problems:
                raise CheckoutError(f"Your cart changed: {'; '.join(problems)}. Please review your cart.")

            totals = price_breakdown(sum(products[item.product_id].price * item.quantity for item in items))
            order = Order.objects.create(
                user=user,
                order_number=uuid.uuid4().hex[:10].upper(),
                subtotal=totals['subtotal'],
                shipping_cost=totals['shipping_cost'],
                tax=totals['tax'],
                total=totals['total'],
                shipping_address=address,
                notes=notes,
            )
            OrderItem.objects.bulk_create([
                OrderItem(
                    order=order,
                    product=products[item.product_id],
                    quantity=item.quantity,
                    price=products[item.product_id].price,
                )
                for item in items
            ])
            for item in items:
                product = products[item.product_id]
                product.stock -= item.quantity
                product.save(update_fields=['stock'])
            CartItem.objects.filter(id__in=[item.id for item in items]).delete()

        return order
