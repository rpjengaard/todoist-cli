import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { homedir } from "os";
import { join, dirname } from "path";
import type { Task } from "@doist/todoist-api-typescript";

type ProjectInfo = { name: string; color: string };

export interface CacheEntry {
  tasks: Task[];
  labelColorMap: Record<string, string>;
  projectMap: Record<string, ProjectInfo>;
  userName: string;
}

const CACHE_PATH = join(homedir(), ".config", "todo-cli", "cache.json");

export function readCache(key: string): CacheEntry | null {
  try {
    const store = JSON.parse(readFileSync(CACHE_PATH, "utf-8")) as Record<string, CacheEntry>;
    return store[key] ?? null;
  } catch {
    return null;
  }
}

export function writeCache(key: string, entry: CacheEntry): void {
  try {
    let store: Record<string, CacheEntry> = {};
    try {
      store = JSON.parse(readFileSync(CACHE_PATH, "utf-8")) as Record<string, CacheEntry>;
    } catch {
      // start fresh
    }
    store[key] = entry;
    mkdirSync(dirname(CACHE_PATH), { recursive: true });
    writeFileSync(CACHE_PATH, JSON.stringify(store));
  } catch {
    // silently ignore write failures
  }
}
