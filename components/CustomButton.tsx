import type { CustomButtonProps } from "@/type";
import cn from "clsx";
import React from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";

const CustomButton = ({
  onPress,
  title = "Click Me",
  style,
  textStyle,
  leftIcon,
  isLoading = false,
  disabled = false, // ✅ add
}: CustomButtonProps) => {
  const isDisabled = disabled || isLoading;

  return (
    <TouchableOpacity
      className={cn("custom-btn", style, isDisabled && "opacity-60")}
      onPress={isDisabled ? undefined : onPress} // ✅ prevent press
      disabled={isDisabled} // ✅ block press
      activeOpacity={0.7}
    >
      {leftIcon}

      <View className="flex-center flex-row">
        {isLoading ? (
          <ActivityIndicator size="small" color="#FFF" />
        ) : (
          <Text className={cn("text-white-100 paragraph-semibold", textStyle)}>
            {title}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

export default CustomButton;
