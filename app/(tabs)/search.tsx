import CartButton from "@/components/CartButton";
import Filter from "@/components/Filter";
import MenuCard from "@/components/MenuCard";
import SearchBar from "@/components/SearchBar";
import { getCategories, getMenu } from "@/lib/appwrite";
import useAppwrite from "@/lib/useAppwrite";
import type { Category, GetMenuParams, MenuItem } from "@/type";
import cn from "clsx";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const PAGE_SIZE = 20;

const Search = () => {
  const { category, query } = useLocalSearchParams<{
    query?: string;
    category?: string;
  }>();

  // ✅ categories from DB (instead of hardcoded CATEGORIES)
  const { data: categories } = useAppwrite<Category[]>({
    fn: getCategories,
  });

  // ✅ pagination state
  const [page, setPage] = useState(1);

  // ✅ params now include limit based on page
  const params = useMemo<GetMenuParams>(
    () => ({
      category: category || undefined,
      query: query || undefined,
      limit: PAGE_SIZE * page, // show more as page increases
    }),
    [category, query, page]
  );

  const { data, refetch, loading } = useAppwrite<MenuItem[], GetMenuParams>({
    fn: getMenu,
    params,
  });

  // when category/query changes, reset page then refetch
  useEffect(() => {
    setPage(1);
    refetch({
      category: category || undefined,
      query: query || undefined,
      limit: PAGE_SIZE,
    });
  }, [category, query, refetch]);

  const menuData = data ?? [];

  return (
    <SafeAreaView className="bg-white h-full">
      <FlatList
        data={menuData}
        keyExtractor={(item) => item.$id}
        numColumns={2}
        columnWrapperClassName="gap-7"
        contentContainerClassName="gap-7 px-5 pb-32"
        renderItem={({ item, index }) => {
          const isLeftColumn = index % 2 === 0;

          return (
            <View
              className={cn(
                "flex-1 max-w-[48%]",
                !isLeftColumn ? "mt-10" : "mt-0"
              )}
            >
              <MenuCard item={item} />
            </View>
          );
        }}
        ListHeaderComponent={
          <View className="my-5 gap-5">
            <View className="flex-between flex-row w-full">
              <View className="flex-start">
                <Text className="small-bold uppercase text-primary">Search</Text>
                <View className="flex-start flex-row gap-x-1 mt-0.5">
                  <Text className="paragraph-semibold text-dark-100">
                    Find your favorite food
                  </Text>
                </View>
              </View>
              <CartButton />
            </View>

            <SearchBar />

            {/* ✅ use DB categories (fallback to empty array) */}
            <Filter categories={categories ?? []} />
          </View>
        }
        ListEmptyComponent={() => {
          if (loading) {
            return (
              <View className="py-10 items-center">
                <ActivityIndicator />
                <Text className="mt-3 text-dark-100">Loading...</Text>
              </View>
            );
          }
          return (
            <View className="py-10 items-center">
              <Text className="text-dark-100">No Results</Text>
            </View>
          );
        }}
        onRefresh={() => {
          setPage(1);
          refetch({
            category: category || undefined,
            query: query || undefined,
            limit: PAGE_SIZE,
          });
        }}
        refreshing={loading}
        onEndReached={() => {
          // ✅ load more (simple version)
          if (!loading && menuData.length >= PAGE_SIZE * page) {
            setPage((p) => p + 1);
          }
        }}
        onEndReachedThreshold={0.5}
      />
    </SafeAreaView>
  );
};

export default Search;
