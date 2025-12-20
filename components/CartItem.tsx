import { images } from "@/constants";
import { appwriteConfig } from "@/lib/appwrite";
import { useCartStore } from "@/store/cart.store";
import type { CartItem as CartItemType } from "@/type";
import React, { useMemo } from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";

const normalizeAppwriteImageUrl = (raw: string) => {
  if (!raw) return "";

  let url = raw.trim();

  // fix common typo
  url = url.replace("/vv1/", "/v1/");

  // remove ANY existing project param (handles ?project= and &project= and even repeated)
  url = url.replace(/[?&]project=[^&?]+/g, "");

  // clean up leftovers like "??" or "?&" or trailing "?"
  url = url.replace(/\?{2,}/g, "?");
  url = url.replace(/\?&/g, "?");
  url = url.replace(/[?&]$/g, "");

  // append ONE correct project param
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}project=${appwriteConfig.projectId}`;
};

const CartItem = ({ item }: { item: CartItemType }) => {
  const { increaseQty, decreaseQty, removeItem } = useCartStore();

  const customizations = item.customizations ?? [];

  const imageUrl = useMemo(
    () => normalizeAppwriteImageUrl(item.image_url ?? ""),
    [item.image_url]
  );

  return (
    <View className="cart-item">
      <View className="flex flex-row items-center gap-x-3">
        <View className="cart-item__image">
          <Image
            source={{ uri: imageUrl }}
            className="size-4/5 rounded-lg"
            resizeMode="cover"
            onError={(e) => {
              console.log("❌ Cart image failed:", item.image_url);
              console.log("➡️ fixed uri:", imageUrl);
              console.log("error:", e.nativeEvent?.error);
            }}
          />
        </View>

        <View>
          <Text className="base-bold text-dark-100">{item.name}</Text>
          <Text className="paragraph-bold text-primary mt-1">
            ${item.price}
          </Text>

          <View className="flex flex-row items-center gap-x-4 mt-2">
            <TouchableOpacity
              onPress={() => decreaseQty(item.id, customizations)}
              className="cart-item__actions"
              activeOpacity={0.85}
            >
              <Image
                source={images.minus}
                className="size-1/2"
                resizeMode="contain"
                tintColor="#FF9C01"
              />
            </TouchableOpacity>

            <Text className="base-bold text-dark-100">{item.quantity}</Text>

            <TouchableOpacity
              onPress={() => increaseQty(item.id, customizations)}
              className="cart-item__actions"
              activeOpacity={0.85}
            >
              <Image
                source={images.plus}
                className="size-1/2"
                resizeMode="contain"
                tintColor="#FF9C01"
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <TouchableOpacity
        onPress={() => removeItem(item.id, customizations)}
        className="flex-center"
        activeOpacity={0.85}
      >
        <Image
          source={images.trash}
          className="size-5"
          resizeMode="contain"
          tintColor="#5D5F6D"
        />
      </TouchableOpacity>
    </View>
  );
};

export default CartItem;
