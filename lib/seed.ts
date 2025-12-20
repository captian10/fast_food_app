// lib/seed.ts
import * as FileSystem from "expo-file-system/legacy";
import { ID, Query, type Models } from "react-native-appwrite";
import { appwriteConfig, databases, storage } from "./appwrite";
import dummyData from "./data";

/* =========================
   Types (dummyData shape)
========================= */
interface Category {
  name: string;
  description: string;
}

interface Customization {
  name: string;
  price: number;
  type: "topping" | "side" | "size" | "crust" | string;
}

interface MenuItem {
  name: string;
  description: string;
  image_url: string;
  price: number;
  rating: number;
  calories: number;
  protein: number;
  category_name: string;
  customizations: string[];
}

interface DummyData {
  categories: Category[];
  customizations: Customization[];
  menu: MenuItem[];
}

const data = dummyData as DummyData;

/* =========================
   Tunables (important)
========================= */
const LIMIT = 100;
const DELETE_CONCURRENCY = 3; // ✅ keep low to avoid rate limit
const UPLOAD_CONCURRENCY = 2; // ✅ keep low to avoid rate limit
const MAX_RETRIES = 6;

/* =========================
   Helpers
========================= */
const normalizeError = (e: unknown) => {
  const msg = String((e as any)?.message ?? e ?? "");
  const lower = msg.toLowerCase();
  return { msg, lower };
};

const isRateLimit = (e: unknown) => {
  const { lower } = normalizeError(e);
  return lower.includes("rate limit");
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function withRetry<T>(fn: () => Promise<T>, label: string): Promise<T> {
  let attempt = 0;

  while (true) {
    try {
      return await fn();
    } catch (e: unknown) {
      attempt += 1;

      if (!isRateLimit(e) || attempt > MAX_RETRIES) {
        throw e;
      }

      // exponential backoff + jitter
      const backoff = Math.min(15000, 600 * 2 ** attempt) + Math.floor(Math.random() * 400);
      console.log(`⏳ Rate-limited at "${label}". Retry ${attempt}/${MAX_RETRIES} in ${backoff}ms...`);
      await sleep(backoff);
    }
  }
}

const must = <T,>(v: T | undefined | null, message: string): T => {
  if (v === undefined || v === null) throw new Error(message);
  return v;
};

const guessMime = (filename: string): string => {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".heic")) return "image/heic";
  return "image/jpeg";
};

/**
 * Run tasks with limited concurrency (no Promise.all stampede)
 */
async function runPool<T>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<void>
) {
  let i = 0;
  const runners = new Array(Math.min(concurrency, items.length)).fill(0).map(async () => {
    while (i < items.length) {
      const idx = i++;
      await worker(items[idx], idx);
    }
  });
  await Promise.all(runners);
}

async function safeDeleteDocument(collectionId: string, docId: string) {
  await withRetry(
    async () => {
      try {
        await databases.deleteDocument(appwriteConfig.databaseId, collectionId, docId);
      } catch (e: unknown) {
        const { lower } = normalizeError(e);
        if (lower.includes("could not be found") || lower.includes("not found")) return;
        throw e;
      }
    },
    `deleteDocument:${collectionId}:${docId}`
  );
}

async function safeDeleteFile(fileId: string) {
  await withRetry(
    async () => {
      try {
        await storage.deleteFile(appwriteConfig.bucketId, fileId);
      } catch (e: unknown) {
        const { lower } = normalizeError(e);
        if (lower.includes("could not be found") || lower.includes("not found")) return;
        throw e;
      }
    },
    `deleteFile:${fileId}`
  );
}

/**
 * Page through documents using Query.limit + Query.offset
 * Delete with low concurrency + retry.
 */
async function clearAll(collectionId: string): Promise<void> {
  let offset = 0;

  while (true) {
    const list = await withRetry(
      () =>
        databases.listDocuments(appwriteConfig.databaseId, collectionId, [
          Query.limit(LIMIT),
          Query.offset(offset),
        ]),
      `listDocuments:${collectionId}:${offset}`
    );

    if (!list.documents.length) break;

    await runPool(
      list.documents as Models.Document[],
      DELETE_CONCURRENCY,
      async (doc) => safeDeleteDocument(collectionId, doc.$id)
    );

    offset += list.documents.length;
    if (list.documents.length < LIMIT) break;
  }
}

/**
 * Page through files using Query.limit + Query.offset
 * Delete with low concurrency + retry.
 */
async function clearStorage(): Promise<void> {
  let offset = 0;

  while (true) {
    const list: Models.FileList = await withRetry(
      () =>
        storage.listFiles(appwriteConfig.bucketId, [
          Query.limit(LIMIT),
          Query.offset(offset),
        ]),
      `listFiles:${offset}`
    );

    if (!list.files.length) break;

    await runPool(
      list.files as Models.File[],
      DELETE_CONCURRENCY,
      async (file) => safeDeleteFile(file.$id)
    );

    offset += list.files.length;
    if (list.files.length < LIMIT) break;
  }
}

async function uploadImageToStorage(imageUrl: string): Promise<string> {
  const cleanName = imageUrl.split("/").pop()?.split("?")[0] || `file-${Date.now()}.jpg`;
  const localPath = `${FileSystem.cacheDirectory}${cleanName}`;

  const download = await FileSystem.downloadAsync(imageUrl, localPath);

  const info = await FileSystem.getInfoAsync(download.uri);
  const size = typeof (info as any).size === "number" ? (info as any).size : 0;

  const fileObj = {
    uri: download.uri,
    name: cleanName,
    type: guessMime(cleanName),
    size,
  };

  const file: Models.File = await withRetry(
    () => storage.createFile(appwriteConfig.bucketId, ID.unique(), fileObj as any),
    `createFile:${cleanName}`
  );

  return String(storage.getFileViewURL(appwriteConfig.bucketId, file.$id));
}

/* =========================
   Seed
========================= */
async function seed(): Promise<void> {
  try {
    console.log("\n➡️ 1) Clearing collections + storage...");

    // Clear junction first
    await clearAll(appwriteConfig.menuCustomizationsTableId);
    await clearAll(appwriteConfig.menuTableId);
    await clearAll(appwriteConfig.customizationsTableId);
    await clearAll(appwriteConfig.categoriesTableId);

    // If you still hit rate limits, comment this out temporarily:
    await clearStorage();

    console.log("➡️ 2) Creating categories...");
    const categoryMap: Record<string, string> = {};
    for (const cat of data.categories) {
      const doc = await withRetry(
        () =>
          databases.createDocument(
            appwriteConfig.databaseId,
            appwriteConfig.categoriesTableId,
            ID.unique(),
            cat as any
          ),
        `createCategory:${cat.name}`
      );
      categoryMap[cat.name] = doc.$id;
    }

    console.log("➡️ 3) Creating customizations...");
    const customizationMap: Record<string, string> = {};
    for (const cus of data.customizations) {
      const doc = await withRetry(
        () =>
          databases.createDocument(
            appwriteConfig.databaseId,
            appwriteConfig.customizationsTableId,
            ID.unique(),
            { name: cus.name, price: cus.price, type: cus.type } as any
          ),
        `createCustomization:${cus.name}`
      );
      customizationMap[cus.name] = doc.$id;
    }

    console.log("➡️ 4) Creating menu items + relations...");

    // Upload + create items with limited concurrency
    await runPool(data.menu, UPLOAD_CONCURRENCY, async (item) => {
      const categoryId = must(
        categoryMap[item.category_name],
        `Category not found: "${item.category_name}" for item "${item.name}".`
      );

      console.log("🖼️  Downloading:", item.image_url);
      const uploadedImageUrl = await uploadImageToStorage(item.image_url);

      const menuDoc = await withRetry(
        () =>
          databases.createDocument(
            appwriteConfig.databaseId,
            appwriteConfig.menuTableId,
            ID.unique(),
            {
              name: item.name,
              description: item.description,
              image_url: uploadedImageUrl,
              price: item.price,
              rating: item.rating,
              calories: item.calories,
              protein: item.protein,
              categories: categoryId,
            } as any
          ),
        `createMenu:${item.name}`
      );

      for (const cusName of item.customizations) {
        const customizationId = must(
          customizationMap[cusName],
          `Customization not found: "${cusName}" for item "${item.name}".`
        );

        await withRetry(
          () =>
            databases.createDocument(
              appwriteConfig.databaseId,
              appwriteConfig.menuCustomizationsTableId,
              ID.unique(),
              { menu: menuDoc.$id, customizations: customizationId } as any
            ),
          `createMenuCustomization:${item.name}:${cusName}`
        );
      }
    });

    console.log("\n✅ Seeding complete.");
  } catch (e: unknown) {
    const { msg } = normalizeError(e);
    console.log("\n❌ Failed to seed the database:", msg);
    console.log(e);
    throw e;
  }
}

export default seed;
