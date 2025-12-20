import type { ImageSourcePropType } from "react-native";
import type { Models } from "react-native-appwrite";

/* ----------------------------- Appwrite Models ---------------------------- */

// ✅ Auth user returned from account.get()
export type AuthUser = Models.User<Models.Preferences>;

// ✅ Profile document stored in your Database "users" collection
export interface ProfileUser extends Models.Document {
  name: string;
  email: string;
  avatar: string;
}

/* --------------------------------- Menu --------------------------------- */

export interface MenuItem extends Models.Document {
  name: string;
  price: number;
  image_url: string;
  description: string;
  calories: number;
  protein: number;
  rating: number;

  // optional fields depending on your schema
  type?: string;

  // relation / reference fields you use in queries
  categories?: string; // category document id (or array if your schema is array)
}

export interface Category extends Models.Document {
  name: string;
  description: string;
}

/* ----------------------------- Customizations ----------------------------- */

export interface Customization extends Models.Document {
  name: string;
  price: number;
  type: string; // topping | side | size | crust | ...
}

/* ---------------------------------- Cart --------------------------------- */

export interface CartCustomization {
  id: string;
  name: string;
  price: number;
  type: string;
}

export interface CartItem {
  id: string; // menu item id
  name: string;
  price: number;
  image_url: string;
  quantity: number;
  customizations?: CartCustomization[];
}

export interface CartItemType {
  id: string; // menu item id
  name: string;
  price: number;
  image_url: string;
  quantity: number;
  customizations?: CartCustomization[];
}

export interface CartStore {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">) => void;
  removeItem: (id: string, customizations?: CartCustomization[]) => void;
  increaseQty: (id: string, customizations?: CartCustomization[]) => void;
  decreaseQty: (id: string, customizations?: CartCustomization[]) => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getTotalPrice: () => number;
}

/* ---------------------------------- UI ---------------------------------- */

export interface TabBarIconProps {
  focused: boolean;
  icon: ImageSourcePropType;
  title: string;
}

export interface PaymentInfoStripeProps {
  label: string;
  value: string;
  labelStyle?: string;
  valueStyle?: string;
}

export interface CustomButtonProps {
  onPress?: () => void;
  title?: string;
  style?: string;
  leftIcon?: React.ReactNode;
  textStyle?: string;
  isLoading?: boolean;
  disabled?: boolean;
}

export interface CustomHeaderProps {
  title?: string;
}

export interface CustomInputProps {
  placeholder?: string;
  value?: string;
  onChangeText?: (text: string) => void;
  label: string;
  secureTextEntry?: boolean;
  keyboardType?: "default" | "email-address" | "numeric" | "phone-pad";
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  autoCorrect?: boolean;
}

export interface ProfileFieldProps {
  label: string;
  value: string;
  icon: ImageSourcePropType;
}

/* ----------------------------- API / Auth Params -------------------------- */

export interface CreateUserParams {
  email: string;
  password: string;
  name: string;
}

export interface SignInParams {
  email: string;
  password: string;
}

/**
 * ✅ Make these optional so useLocalSearchParams works (may return undefined)
 */
export interface GetMenuParams {
  [key: string]: unknown;
  category?: string;
  query?: string;
  limit?: number;
  offset?: number;
}
