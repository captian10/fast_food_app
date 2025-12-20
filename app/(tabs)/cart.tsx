import CartItem from "@/components/CartItem";
import CustomButton from "@/components/CustomButton";
import CustomHeader from "@/components/CustomHeader";
import { useCartStore } from "@/store/cart.store";
import type { PaymentInfoStripeProps } from "@/type";
import cn from "clsx";
import React, { useMemo } from "react";
import { FlatList, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const PaymentInfoStripe = ({
  label,
  value,
  labelStyle,
  valueStyle,
}: PaymentInfoStripeProps) => (
  <View className="flex-between flex-row my-1">
    <Text className={cn("paragraph-medium text-gray-200", labelStyle)}>
      {label}
    </Text>
    <Text className={cn("paragraph-bold text-dark-100", valueStyle)}>
      {value}
    </Text>
  </View>
);

const Cart = () => {
  const { items, getTotalItems, getTotalPrice } = useCartStore();

  const totalItems = getTotalItems();
  const subtotal = getTotalPrice();

  const { deliveryFee, discount, total } = useMemo(() => {
    const deliveryFee = totalItems > 0 ? 5 : 0;
    const discount = totalItems > 0 ? 0.5 : 0;
    return { deliveryFee, discount, total: subtotal + deliveryFee - discount };
  }, [subtotal, totalItems]);

  return (
    <SafeAreaView className="bg-white h-full">
      <FlatList
        data={items}
        renderItem={({ item }) => <CartItem item={item} />}
        keyExtractor={(item) => item.id}
        contentContainerClassName="pb-28 px-5 pt-5"
        ListHeaderComponent={() => <CustomHeader title="Your Cart" />}
        ListEmptyComponent={() => (
          <View className="py-10 items-center">
            <Text className="paragraph-medium text-gray-200">Cart Empty</Text>
          </View>
        )}
        ListFooterComponent={() =>
          totalItems > 0 ? (
            <View className="gap-5">
              <View className="mt-6 border border-gray-200 p-5 rounded-2xl">
                <Text className="h3-bold text-dark-100 mb-5">
                  Payment Summary
                </Text>

                <PaymentInfoStripe
                  label={`Subtotal (${totalItems})`}
                  value={`$${subtotal.toFixed(2)}`}
                />
                <PaymentInfoStripe
                  label="Delivery Fee"
                  value={`$${deliveryFee.toFixed(2)}`}
                />
                <PaymentInfoStripe
                  label="Discount"
                  value={`- $${discount.toFixed(2)}`}
                  valueStyle="!text-success"
                />

                <View className="border-t border-gray-300 my-2" />

                <PaymentInfoStripe
                  label="Total"
                  value={`$${total.toFixed(2)}`}
                  labelStyle="base-bold !text-dark-100"
                  valueStyle="base-bold !text-dark-100 !text-right"
                />
              </View>

              <CustomButton
                title="Order Now"
                disabled={totalItems === 0}
                onPress={() => {
                  // TODO: navigate to checkout / payment
                }}
              />
            </View>
          ) : null
        }
      />
    </SafeAreaView>
  );
};

export default Cart;
