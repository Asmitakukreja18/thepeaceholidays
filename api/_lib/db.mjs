import fs from "node:fs/promises";
import path from "node:path";
import { MongoClient } from "mongodb";

const DATA_DIR = path.join(process.cwd(), "data");
const ALLOWED_STORES = new Set(["company", "destinations", "packages", "visas", "videos", "banners"]);

let cachedClientPromise = null;

async function getDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;
  if (!cachedClientPromise) {
    const client = new MongoClient(uri, { maxPoolSize: 5 });
    cachedClientPromise = client.connect();
  }
  const client = await cachedClientPromise;
  return client.db(process.env.MONGODB_DB || "thepeaceholidays");
}

async function readSeedFile(name, fallback = []) {
  try {
    const raw = await fs.readFile(path.join(DATA_DIR, `${name}.json`), "utf8");
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function isDatabaseConfigured() {
  return Boolean(process.env.MONGODB_URI);
}

export async function getStore(storeName) {
  if (!ALLOWED_STORES.has(storeName)) {
    throw new Error("Invalid store name.");
  }
  const db = await getDb();
  if (!db) {
    return readSeedFile(storeName, []);
  }
  const col = db.collection("tph_stores");
  const doc = await col.findOne({ _id: storeName });
  if (doc && doc.payload !== undefined) {
    return doc.payload;
  }
  // Auto-seed MongoDB collection from verified data/*.json on first access
  const seed = await readSeedFile(storeName, []);
  await col.updateOne(
    { _id: storeName },
    { $set: { payload: seed, updatedAt: new Date().toISOString() } },
    { upsert: true }
  );
  return seed;
}

export async function saveStore(storeName, payload) {
  if (!ALLOWED_STORES.has(storeName)) {
    throw new Error("Invalid store name.");
  }
  const db = await getDb();
  if (!db) {
    if (process.env.VERCEL === "1") {
      throw new Error("MONGODB_URI is not configured in Vercel Environment Variables.");
    }
    await fs.writeFile(path.join(DATA_DIR, `${storeName}.json`), JSON.stringify(payload, null, 2) + "\n", "utf8");
    return payload;
  }
  const col = db.collection("tph_stores");
  await col.updateOne(
    { _id: storeName },
    { $set: { payload, updatedAt: new Date().toISOString() } },
    { upsert: true }
  );
  return payload;
}

export async function listEnquiries() {
  const db = await getDb();
  if (!db) {
    return readSeedFile("enquiries", []);
  }
  return db.collection("tph_enquiries").find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
}

export async function insertEnquiry(record) {
  const db = await getDb();
  if (!db) {
    if (process.env.VERCEL === "1") {
      throw new Error("MONGODB_URI must be configured in Vercel Environment Variables to persist enquiries.");
    }
    const items = await readSeedFile("enquiries", []);
    items.unshift(record);
    await fs.writeFile(path.join(DATA_DIR, "enquiries.json"), JSON.stringify(items, null, 2) + "\n", "utf8");
    return record;
  }
  await db.collection("tph_enquiries").insertOne({ ...record });
  return record;
}

export async function updateEnquiryStatus(id, status) {
  const db = await getDb();
  if (!db) {
    if (process.env.VERCEL === "1") throw new Error("MONGODB_URI not configured.");
    const items = await readSeedFile("enquiries", []);
    const idx = items.findIndex((i) => i.id === id);
    if (idx === -1) return null;
    items[idx].status = status;
    items[idx].updatedAt = new Date().toISOString();
    await fs.writeFile(path.join(DATA_DIR, "enquiries.json"), JSON.stringify(items, null, 2) + "\n", "utf8");
    return items[idx];
  }
  const res = await db.collection("tph_enquiries").findOneAndUpdate(
    { id },
    { $set: { status, updatedAt: new Date().toISOString() } },
    { returnDocument: "after", projection: { _id: 0 } }
  );
  return res || null;
}

export async function deleteEnquiry(id) {
  const db = await getDb();
  if (!db) {
    if (process.env.VERCEL === "1") throw new Error("MONGODB_URI not configured.");
    const items = await readSeedFile("enquiries", []);
    const next = items.filter((i) => i.id !== id);
    await fs.writeFile(path.join(DATA_DIR, "enquiries.json"), JSON.stringify(next, null, 2) + "\n", "utf8");
    return true;
  }
  await db.collection("tph_enquiries").deleteOne({ id });
  return true;
}

export async function listReviews(includeAll = false) {
  const db = await getDb();
  if (!db) {
    const items = await readSeedFile("reviews", []);
    return includeAll ? items : items.filter((r) => r.status === "published");
  }
  const col = db.collection("tph_reviews");
  const count = await col.countDocuments();
  if (count === 0) {
    const seed = await readSeedFile("reviews", []);
    if (seed.length) await col.insertMany(seed.map((s) => ({ ...s })));
  }
  const filter = includeAll ? {} : { status: "published" };
  return col.find(filter, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray();
}

export async function insertReview(record) {
  const db = await getDb();
  if (!db) {
    if (process.env.VERCEL === "1") throw new Error("MONGODB_URI not configured.");
    const items = await readSeedFile("reviews", []);
    items.unshift(record);
    await fs.writeFile(path.join(DATA_DIR, "reviews.json"), JSON.stringify(items, null, 2) + "\n", "utf8");
    return record;
  }
  await db.collection("tph_reviews").insertOne({ ...record });
  return record;
}

export async function updateReview(id, patch) {
  const db = await getDb();
  if (!db) {
    if (process.env.VERCEL === "1") throw new Error("MONGODB_URI not configured.");
    const items = await readSeedFile("reviews", []);
    const idx = items.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    items[idx] = { ...items[idx], ...patch, updatedAt: new Date().toISOString() };
    await fs.writeFile(path.join(DATA_DIR, "reviews.json"), JSON.stringify(items, null, 2) + "\n", "utf8");
    return items[idx];
  }
  const res = await db.collection("tph_reviews").findOneAndUpdate(
    { id },
    { $set: { ...patch, updatedAt: new Date().toISOString() } },
    { returnDocument: "after", projection: { _id: 0 } }
  );
  return res || null;
}

export async function deleteReview(id) {
  const db = await getDb();
  if (!db) {
    if (process.env.VERCEL === "1") throw new Error("MONGODB_URI not configured.");
    const items = await readSeedFile("reviews", []);
    const next = items.filter((r) => r.id !== id);
    await fs.writeFile(path.join(DATA_DIR, "reviews.json"), JSON.stringify(next, null, 2) + "\n", "utf8");
    return true;
  }
  await db.collection("tph_reviews").deleteOne({ id });
  return true;
}
