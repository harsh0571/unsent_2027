import "server-only";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import type { CapsuleArchive } from "@/lib/types";

const ARCHIVE_PATH = path.join(process.cwd(), "public", "capsule-2027.json");

let cachedArchive: { mtimeMs: number; data: CapsuleArchive } | null = null;

export async function loadCapsuleArchive(): Promise<CapsuleArchive | null> {
  try {
    const fileStat = await stat(ARCHIVE_PATH);
    if (cachedArchive && cachedArchive.mtimeMs === fileStat.mtimeMs) {
      return cachedArchive.data;
    }
    const raw = await readFile(ARCHIVE_PATH, "utf8");
    const parsed = JSON.parse(raw) as CapsuleArchive;
    if (!parsed || !Array.isArray(parsed.items)) {
      return null;
    }
    cachedArchive = { mtimeMs: fileStat.mtimeMs, data: parsed };
    return parsed;
  } catch {
    return null;
  }
}
