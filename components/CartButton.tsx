import { images } from "@/constants";
import React from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";

const CartButton = () => {
  const totalItems = 10;

  return (
    <TouchableOpacity className="card-btn" onPress={() => {}}>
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
