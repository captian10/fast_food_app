import { images } from "@/constants";
import { useCartStore } from "@/store/cart.store";
import { router } from "expo-router";
import React from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";

const CartButton = () => {
  const totalItems = useCartStore((s) => s.getTotalItems());

  return (
    <TouchableOpacity
      className="card-btn"
      onPress={() => router.push("/(tabs)/cart")}
      activeOpacity={0.85}
    >
      <Image source={images.bag} className="size-8" resizeMode="contain" />

      {totalItems > 0 && (
        <View className="cart-badge">
          <Text className="small-bold text-white">{totalItems}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

export default CartButton;
