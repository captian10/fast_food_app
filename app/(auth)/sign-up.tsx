import CustomButton from "@/components/CustomButton";
import CustomInput from "@/components/CustomInput";
import { signUp } from "@/lib/appwrite";
import { Link, router } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Text, View } from "react-native";

const SignUp = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const submit = async () => {
    if (isSubmitting || cooldown > 0) return;

    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const password = form.password;

    if (!name || !email || !password) {
      Alert.alert("Error", "Please enter your name, email, and password");
      return;
    }

    setIsSubmitting(true);
    try {
      await signUp({ name, email, password });

      Alert.alert("Success", "Account created. Please sign in.");
      router.replace("/sign-in");
    } catch (error: any) {
      const message = String(error?.message ?? "");

      if (message.toLowerCase().includes("rate limit")) {
        setCooldown(60);
        Alert.alert("Rate limit", "Too many attempts. Try again in 60 seconds.");
        return;
      }

      if (
        message.toLowerCase().includes("already exists") ||
        message.toLowerCase().includes("user_already_exists") ||
        message.toLowerCase().includes("email already")
      ) {
        Alert.alert("Account exists", "This email is already registered. Sign in instead.");
        router.replace("/sign-in");
        return;
      }

      Alert.alert("Error", message || "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View className="gap-10 bg-white rounded-lg p-5 mt-5">
      <CustomInput
        placeholder="Enter your full name"
        value={form.name}
        onChangeText={(text) => setForm((prev) => ({ ...prev, name: text }))}
        label="Full Name"
      />

      <CustomInput
        placeholder="Enter your email"
        value={form.email}
        onChangeText={(text) => setForm((prev) => ({ ...prev, email: text }))}
        label="Email"
        keyboardType="email-address"
      />

      <CustomInput
        placeholder="Enter your password"
        value={form.password}
        onChangeText={(text) =>
          setForm((prev) => ({ ...prev, password: text }))
        }
        label="Password"
        secureTextEntry
      />

      <CustomButton
        title={cooldown > 0 ? `Try again in ${cooldown}s` : "Sign Up"}
        isLoading={isSubmitting}
        disabled={isSubmitting || cooldown > 0}
        onPress={submit}
      />

      <View className="flex justify-center flex-row gap-2">
        <Text className="base-regular text-gray-100">
          Already have an account?
        </Text>
        <Link href="/sign-in" className="base-bold text-primary">
          Sign In
        </Link>
      </View>
    </View>
  );
};

export default SignUp;
