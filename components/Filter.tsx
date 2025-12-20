import type { Category } from "@/type";
import cn from "clsx";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Text, TouchableOpacity, View } from "react-native";

type FilterItem = Category | { $id: "all"; name: "All" };

const Filter = ({ categories }: { categories: Category[] }) => {
  const params = useLocalSearchParams<{ category?: string; query?: string }>();

  // ✅ use correct param name: "category" (not "Category")
  const [active, setActive] = useState<string>(params.category ?? "all");

  const filterData: FilterItem[] = useMemo(
    () => [{ $id: "all", name: "All" }, ...(categories ?? [])],
    [categories]
  );

  const handlePress = (id: string) => {
    setActive(id);

    // keep existing query, update category
    router.setParams({
      query: params.query ?? "",
      category: id === "all" ? "" : id,
    });
  };

  return (
    <View>
      <FlatList
        data={filterData}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.$id}
        contentContainerStyle={{ gap: 10 }}
        renderItem={({ item }) => {
          const isActive =
            active === item.$id || (active === "" && item.$id === "all");

          return (
            <TouchableOpacity
              onPress={() => handlePress(item.$id)}
              className={cn(
                "px-4 py-2 rounded-full border",
                isActive
                  ? "bg-primary border-primary"
                  : "bg-white border-gray-200"
              )}
              activeOpacity={0.85}
            >
              <Text className={cn(isActive ? "text-white" : "text-dark-100")}>
                {item.name}
              </Text>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
};

export default Filter;
