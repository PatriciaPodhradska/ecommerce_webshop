from django.db import transaction
from rest_framework import status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from .models import Cart, CartItem
from apps.products.models import Product
from .serializers import (
    AddToCartSerializer,
    GuestCartSerializer,
    UpdateCartItemSerializer,
    cart_response,
    get_user_cart,
)


def user_cart_response(request, status_code=status.HTTP_200_OK):
    cart = get_user_cart(request.user)
    return Response(cart_response(cart.items.all(), cart, {'request': request}), status=status_code)


class CartView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        return user_cart_response(request)

class AddToCartView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request):
        serializer = AddToCartSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product = serializer.validated_data['product_id']
        quantity = serializer.validated_data['quantity']

        cart, _ = Cart.objects.get_or_create(user=request.user)
        in_cart = CartItem.objects.filter(cart=cart, product=product).values_list('quantity', flat=True).first() or 0
        if in_cart + quantity > product.stock:
            available = max(product.stock - in_cart, 0)
            if product.stock == 0:
                detail = 'This item is out of stock.'
            elif available == 0:
                detail = 'You already have all available stock of this item in your cart.'
            else:
                detail = f'Only {available} more of this item can be added to your cart.'
            return Response({'detail': detail}, status=status.HTTP_400_BAD_REQUEST)

        cart_item, created = CartItem.objects.get_or_create(
            cart=cart,
            product=product,
            defaults={'quantity': quantity}
        )
        if not created:
            cart_item.quantity += quantity
            cart_item.save()

        return user_cart_response(request)

class UpdateCartItemView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def put(self, request, item_id):
        cart_item = get_object_or_404(CartItem, id=item_id, cart__user=request.user)
        serializer = UpdateCartItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        quantity = serializer.validated_data['quantity']
        product = cart_item.product

        if quantity == 0:
            cart_item.delete()
        elif not product.is_active:
            # Allow reducing or removing, but not increasing a discontinued item.
            if quantity > cart_item.quantity:
                return Response(
                    {'detail': 'This item is no longer available.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            cart_item.quantity = quantity
            cart_item.save()
        elif quantity > product.stock:
            detail = 'This item is out of stock.' if product.stock == 0 else f'Only {product.stock} of this item are available.'
            return Response({'detail': detail}, status=status.HTTP_400_BAD_REQUEST)
        else:
            cart_item.quantity = quantity
            cart_item.save()

        return user_cart_response(request)

class RemoveFromCartView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def delete(self, request, item_id):
        cart_item = get_object_or_404(CartItem, id=item_id, cart__user=request.user)
        cart_item.delete()
        return user_cart_response(request)

class ClearCartView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def delete(self, request):
        CartItem.objects.filter(cart__user=request.user).delete()
        return user_cart_response(request)

class GuestCartPreviewView(APIView):
    """Prices a cart kept in the browser, for visitors who aren't logged in."""
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = GuestCartSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(cart_response(serializer.unsaved_items(), context={'request': request}))

class MergeGuestCartView(APIView):
    """Moves a guest cart into the user's cart after login, capped at available stock."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = GuestCartSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart, _ = Cart.objects.get_or_create(user=request.user)

        with transaction.atomic():
            for guest_item in serializer.unsaved_items():
                product = guest_item.product
                if not product.is_active or product.stock == 0:
                    continue
                cart_item, _ = CartItem.objects.select_for_update().get_or_create(
                    cart=cart, product=product, defaults={'quantity': 0}
                )
                cart_item.quantity = min(cart_item.quantity + guest_item.quantity, product.stock)
                cart_item.save()

        return user_cart_response(request)
