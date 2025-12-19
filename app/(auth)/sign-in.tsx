import CustomButton from "@/components/CustomButton";
import CustomInput from "@/components/CustomInput";
import { signIn } from "@/lib/appwrite";
import { Link, router } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

const SignIn = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({ email: "", password: "" });

  const submit = async () => {
    if (isSubmitting) return;

    const email = form.email.trim().toLowerCase();
    const password = form.password;

    if (!email || !password) {
      Alert.alert("Error", "Please enter email and password");
      return;
    }

    setIsSubmitting(true);
    try {
      await signIn({ email, password });

      Alert.alert("Success", "Signed in successfully");
      router.replace("/");
    } catch (error: any) {
      const message = String(error?.message ?? "");

      // Rate limit
      if (message.toLowerCase().includes("rate limit")) {
        Alert.alert("Rate limit", "Too many attempts. Please try again later.");
        return;
      }

      // Session already active (should be handled in appwrite.ts, but just in case)
      if (message.toLowerCase().includes("session is active")) {
        Alert.alert("Already signed in", "You are already signed in.");
        router.replace("/");
        return;
      }

      // Database permissions / profile creation issues
      if (
        message.toLowerCase().includes("not authorized") ||
        message.toLowerCase().includes("unauthorized") ||
        message.toLowerCase().includes("permission")
      ) {
        Alert.alert(
          "Permission issue",
          "Signed in, but creating your profile in the database is not allowed. Please check your users table permissions (Create/Read)."
        );
        // لو عايز تدخل المستخدم للـ Home حتى لو الـ profile ما اتعملش:
        // router.replace("/");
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
        title="Sign In"
        isLoading={isSubmitting}
        disabled={isSubmitting}
        onPress={submit}
      />

      <View className="flex justify-center flex-row gap-2">
        <Text className="base-regular text-gray-100">
          Don&apos;t have an account?
        </Text>
        <Link href="/sign-up" className="base-bold text-primary">
          Sign Up
        </Link>
      </View>
    </View>
  );
};

export default SignIn;
