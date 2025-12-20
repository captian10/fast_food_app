// lib/appwrite.ts
import "react-native-url-polyfill/auto";

import type {
  Category,
  CreateUserParams,
  GetMenuParams,
  MenuItem,
  SignInParams,
} from "@/type";
import {
  Account,
  Avatars,
  Client,
  Databases,
  ID,
  Query,
  Storage,
  type Models,
} from "react-native-appwrite";

/* =========================
   Env (STATIC access only)
========================= */
const endpoint = process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT;
const projectId = process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID;
const projectName = process.env.EXPO_PUBLIC_APPWRITE_PROJECT_NAME ?? "App";

/* =========================
   Validation
========================= */
if (!endpoint || !endpoint.startsWith("http")) {
  throw new Error(
    "Missing/invalid EXPO_PUBLIC_APPWRITE_ENDPOINT (must start with http/https and include /v1)."
  );
}
if (!endpoint.includes("/v1")) {
  console.warn("⚠️ Appwrite endpoint should include /v1. Current:", endpoint);
}
if (!projectId) {
  throw new Error("Missing EXPO_PUBLIC_APPWRITE_PROJECT_ID.");
}

/* =========================
   Config
========================= */
export const appwriteConfig = {
  endpoint,
  platform: "com.anonymous.MyApp", // ⚠️ must match your Android package name
  projectId,
  projectName,

  databaseId: "6942ac21000b8a5868c1",
  bucketId: "69457406000bb324a1ac",

  // Collection IDs (not display names unless you set IDs to these exact strings)
  usersTableId: "users",
  categoriesTableId: "categories",
  menuTableId: "menu",
  customizationsTableId: "customizations",
  menuCustomizationsTableId: "menu_customizations",
} as const;

/* =========================
   Client + Services
========================= */
export const client = new Client()
  .setEndpoint(appwriteConfig.endpoint)
  .setProject(appwriteConfig.projectId)
  .setPlatform(appwriteConfig.platform);

export const account = new Account(client);
export const databases = new Databases(client);
export const storage = new Storage(client);
const avatars = new Avatars(client);

/* =========================
   Error Helpers
========================= */
const normalizeError = (e: unknown) => {
  const msg = String((e as any)?.message ?? e ?? "");
  const lower = msg.toLowerCase();
  return { msg, lower };
};

const humanizeAuthError = (lower: string, original: string) => {
  if (lower.includes("rate limit")) return "Too many attempts. Try again later.";
  if (lower.includes("invalid credentials"))
    return "Incorrect email or password.";
  if (lower.includes("user_not_found")) return "No account found for this email.";
  if (lower.includes("password"))
    return "Password is invalid. Please try again.";
  if (lower.includes("network request failed")) {
    return "Network error: check Appwrite endpoint, device connectivity, and HTTP/HTTPS settings.";
  }
  return original;
};

/* =========================
   Auth
========================= */
export const signUp = async ({ name, email, password }: CreateUserParams) => {
  try {
    return await account.create(ID.unique(), email, password, name);
  } catch (e: unknown) {
    const { msg, lower } = normalizeError(e);
    throw new Error(humanizeAuthError(lower, msg));
  }
};

export const signIn = async ({ email, password }: SignInParams) => {
  try {
    // If a session is active, delete it first
    try {
      await account.get();
      await account.deleteSession("current");
    } catch {
      // no active session
    }

    const session = await account.createEmailPasswordSession(email, password);
    const me = await account.get();
    const userId = me.$id;

    // Ensure profile doc exists (docId = userId)
    let profileExists = true;
    try {
      await databases.getDocument(
        appwriteConfig.databaseId,
        appwriteConfig.usersTableId,
        userId
      );
    } catch {
      profileExists = false;
    }

    if (!profileExists) {
      const avatarUrl = String(avatars.getInitialsURL(me.name ?? "User"));

      try {
        await databases.createDocument(
          appwriteConfig.databaseId,
          appwriteConfig.usersTableId,
          userId,
          {
            email: me.email,
            name: me.name,
            avatar: avatarUrl,
          } as any
        );
      } catch (createErr: unknown) {
        const { msg, lower } = normalizeError(createErr);
        if (!lower.includes("already exists")) {
          throw new Error(humanizeAuthError(lower, msg));
        }
      }
    }

    return { session, user: me };
  } catch (e: unknown) {
    const { msg, lower } = normalizeError(e);
    throw new Error(humanizeAuthError(lower, msg));
  }
};

export const getCurrentUser = async () => {
  try {
    return await account.get();
  } catch {
    return null;
  }
};

/* =========================
   Data Queries (typed)
========================= */
export const getMenu = async (params?: GetMenuParams): Promise<MenuItem[]> => {
  try {
    const queries: string[] = [];

    if (params?.query) queries.push(Query.search("name", params.query));
    if (params?.category) queries.push(Query.equal("categories", params.category));
    if (params?.limit) queries.push(Query.limit(params.limit));
    if ((params as any)?.offset) queries.push(Query.offset((params as any).offset));

    const menus: Models.DocumentList<Models.Document> = await databases.listDocuments(
      appwriteConfig.databaseId,
      appwriteConfig.menuTableId,
      queries
    );

    return menus.documents as unknown as MenuItem[];
  } catch (e: unknown) {
    const { msg } = normalizeError(e);
    throw new Error(msg);
  }
};

export const getCategories = async (_?: unknown): Promise<Category[]> => {
  try {
    const categories: Models.DocumentList<Models.Document> =
      await databases.listDocuments(
        appwriteConfig.databaseId,
        appwriteConfig.categoriesTableId,
        [Query.limit(100)]
      );

    return categories.documents as unknown as Category[];
  } catch (e: unknown) {
    const { msg } = normalizeError(e);
    throw new Error(msg);
  }
};

/* =========================
   Sign out
========================= */
export const signOut = async () => {
  try {
    return await account.deleteSession("current");
  } catch (e: unknown) {
    const { msg, lower } = normalizeError(e);
    throw new Error(humanizeAuthError(lower, msg));
  }
};
