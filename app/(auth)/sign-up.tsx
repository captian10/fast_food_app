import { router } from "expo-router";
import { Text, View, Button } from "react-native";

const SignUp = () => {
  return (
    <View>
      <Text>SignUp</Text>
      <Button title="Sign up" onPress={() => router.push("/sign-up")} />
    </View>
  );
};

export default SignUp;
