import { images } from "@/constants";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import { Image, TextInput, TouchableOpacity, View } from "react-native";
import { useDebouncedCallback } from "use-debounce";

const Searchbar = () => {
  const params = useLocalSearchParams<{ query?: string; category?: string }>();
  const [query, setQuery] = useState(params.query ?? "");

  // ✅ debounce router param updates (prevents rate limit / too many requests)
  const debounceSearch = useDebouncedCallback(
    (text: string, category?: string) => {
      router.setParams({
        query: text.trim() ? text : "",
        category: category ?? "",
      });
    },
    500
  );

  // keep state synced with route params (back button / filter changes)
  useEffect(() => {
    setQuery(params.query ?? "");
  }, [params.query]);

  const handleSearch = (text: string) => {
    setQuery(text);

    // if empty -> clear immediately (no debounce)
    if (!text) {
      debounceSearch.cancel();
      router.setParams({
        query: "",
        category: params.category ?? "",
      });
      return;
    }

    // otherwise debounce
    debounceSearch(text, params.category);
  };

  const handleSubmit = () => {
    const q = query.trim();

    // apply immediately on submit
    debounceSearch.cancel();
    router.setParams({
      query: q ? q : "",
      category: params.category ?? "",
    });
  };

  return (
    <View className="searchbar">
      <TextInput
        className="flex-1 p-5"
        placeholder="Click here to search"
        value={query}
        onChangeText={handleSearch}
        onSubmitEditing={handleSubmit}
        placeholderTextColor="#A0A0A0"
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <TouchableOpacity className="pr-5" onPress={handleSubmit}>
        <Image
          source={images.search}
          className="size-6"
          resizeMode="contain"
          tintColor="#5D5F6D"
        />
      </TouchableOpacity>
    </View>
  );
};

export default Searchbar;
