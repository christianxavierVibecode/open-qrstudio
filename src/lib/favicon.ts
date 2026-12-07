import Dexie, { type Table } from "dexie";

export interface FaviconRecord {
  domain: string;
  url: string;
  dataUrl: string;
  createdAt: number;
}

class FaviconDatabase extends Dexie {
  favicons!: Table<FaviconRecord, string>;

  constructor() {
    super("open-qrstudio-db");
    this.version(1).stores({
      favicons: "domain, createdAt",
    });
  }
}

export const db = new FaviconDatabase();

export function normalizeWebsiteInput(input: string): {
  hostname: string;
  origin: string;
} {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error("Masukkan alamat website terlebih dahulu.");
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new Error("Alamat website tidak valid.");
  }

  if (!parsed.hostname || !parsed.hostname.includes(".")) {
    throw new Error("Masukkan domain website yang valid (contoh: github.com).");
  }

  return {
    hostname: parsed.hostname.toLowerCase(),
    origin: parsed.origin,
  };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Gagal membaca data ikon."));
      }
    };
    reader.onerror = () => reject(new Error("Gagal membaca data ikon."));
    reader.readAsDataURL(blob);
  });
}

async function fetchFaviconAsDataUrl(hostname: string): Promise<string> {
  const res = await fetch(
    `/api/favicon?domain=${encodeURIComponent(hostname)}`
  );
  if (!res.ok) {
    throw new Error(`Favicon untuk ${hostname} tidak dapat diunduh.`);
  }

  const blob = await res.blob();
  if (blob.size === 0 || !blob.type.startsWith("image/")) {
    throw new Error(`Favicon untuk ${hostname} tidak valid.`);
  }

  return blobToDataUrl(blob);
}

const inFlightRequests = new Map<string, Promise<FaviconRecord>>();

export async function getCachedFavicon(
  domain: string
): Promise<FaviconRecord | undefined> {
  return db.favicons.get(domain.toLowerCase());
}

export async function listCachedFavicons(): Promise<FaviconRecord[]> {
  return db.favicons.orderBy("createdAt").reverse().toArray();
}

export async function deleteCachedFavicon(domain: string): Promise<void> {
  await db.favicons.delete(domain.toLowerCase());
}

export async function clearCachedFavicons(): Promise<void> {
  await db.favicons.clear();
}

export async function downloadAndCacheFavicon(
  inputUrl: string
): Promise<FaviconRecord> {
  const { hostname, origin } = normalizeWebsiteInput(inputUrl);

  const cached = await getCachedFavicon(hostname);
  if (cached) {
    return cached;
  }

  const existingRequest = inFlightRequests.get(hostname);
  if (existingRequest) {
    return existingRequest;
  }

  const request = (async () => {
    const dataUrl = await fetchFaviconAsDataUrl(hostname);
    const record: FaviconRecord = {
      domain: hostname,
      url: origin,
      dataUrl,
      createdAt: Date.now(),
    };
    await db.favicons.put(record);
    return record;
  })();

  inFlightRequests.set(hostname, request);
  try {
    return await request;
  } finally {
    inFlightRequests.delete(hostname);
  }
}
