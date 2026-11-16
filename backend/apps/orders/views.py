from django.db import transaction
from django.db.models import F
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from .models import Order
from .serializers import CheckoutError, OrderSerializer, CreateOrderSerializer
from apps.products.models import Product

CANCELLABLE_STATUSES = ('pending', 'processing')


def orders_for(user):
    return Order.objects.filter(user=user).select_related('shipping_address').prefetch_related(
        'items__product__category', 'items__product__images'
    )


class OrderListView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return orders_for(self.request.user)

class CreateOrderView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request):
        serializer = CreateOrderSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        try:
            order = serializer.save()
        except CheckoutError as error:
            return Response({'detail': str(error)}, status=status.HTTP_400_BAD_REQUEST)
        order = orders_for(request.user).get(pk=order.pk)
        return Response(OrderSerializer(order, context={'request': request}).data, status=status.HTTP_201_CREATED)

class OrderDetailView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return orders_for(self.request.user)

class CancelOrderView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request, pk):
        with transaction.atomic():
            order = get_object_or_404(Order.objects.select_for_update(), pk=pk, user=request.user)
            if order.status not in CANCELLABLE_STATUSES:
                return Response({'error': 'Order cannot be cancelled'}, status=status.HTTP_400_BAD_REQUEST)

            for item in order.items.all():
                Product.objects.filter(pk=item.product_id).update(stock=F('stock') + item.quantity)
            order.status = 'cancelled'
            order.save(update_fields=['status', 'updated_at'])

        return Response({'message': 'Order cancelled successfully'})
