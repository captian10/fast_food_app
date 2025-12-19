// lib/appwrite.ts
import type { CreateUserParams, SignInParams } from "@/type";
import { Account, Avatars, Client, Databases, ID } from "react-native-appwrite";

export const appwriteConfig = {
  endpoint: process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT!,
  platform: "com.anonymous.MyApp",
  projectId: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID!,
  projectName: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_NAME!,
  databaseId: "6942ac21000b8a5868c1",
  usersTableId: "users",
};

export const client = new Client()
  .setEndpoint(appwriteConfig.endpoint)
  .setProject(appwriteConfig.projectId)
  .setPlatform(appwriteConfig.platform);

export const account = new Account(client);
export const databases = new Databases(client);
const avatars = new Avatars(client);

const normalizeError = (e: any) => {
  const msg = String(e?.message ?? e ?? "");
  const lower = msg.toLowerCase();
  return { msg, lower };
};

/**
 * Creates an Auth user ONLY.
 * After successful signup, navigate user to Sign-In screen.
 */
export const signUp = async ({ name, email, password }: CreateUserParams) => {
  try {
    // Correct order: (userId, email, password, name)
    return await account.create(ID.unique(), email, password, name);
  } catch (e: any) {
    const { msg, lower } = normalizeError(e);
    if (lower.includes("rate limit")) {
      throw new Error("Too many attempts. Please try again later.");
    }
    throw new Error(msg);
  }
};

/**
 * Signs in and ensures the user's profile exists in the users table.
 * Creates profile document if missing (one-time).
 *
 * Fixes: "document already exists" by:
 * - trying getDocument first
 * - if getDocument fails (permissions etc.), tries createDocument
 * - if createDocument says "already exists", ignore it
 */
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

    // Ensure profile exists
    try {
      await databases.getDocument(
        appwriteConfig.databaseId,
        appwriteConfig.usersTableId,
        userId
      );
    } catch {
      const avatarUrl = avatars.getInitialsURL(me.name ?? "User");

      try {
        await databases.createDocument(
          appwriteConfig.databaseId,
          appwriteConfig.usersTableId,
          userId, // docId = userId
          {
            // ⚠️ don't add fields that aren't in your table schema
            email: me.email,
            name: me.name,
            avatar: avatarUrl,
          }
        );
      } catch (createErr: any) {
        const { lower } = normalizeError(createErr);

        // If it already exists, that's fine (likely read permission issue)
        if (lower.includes("already exists")) {
          // do nothing
        } else {
          throw createErr;
        }
      }
    }

    return { session, user: me };
  } catch (e: any) {
    const { msg, lower } = normalizeError(e);
    if (lower.includes("rate limit")) {
      throw new Error("Too many attempts. Please try again later.");
    }
    throw new Error(msg);
  }
};

/**
 * Gets current logged-in user
 */
export const getCurrentUser = async () => {
  try {
    return await account.get();
  } catch {
    return null;
  }
};

/**
 * Sign out current session
 */
export const signOut = async () => {
  try {
    return await account.deleteSession("current");
  } catch (e: any) {
    const { msg } = normalizeError(e);
    throw new Error(msg);
  }
};
