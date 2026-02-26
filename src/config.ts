import { readFileSync } from "fs";
import { homedir } from "os";
import { join } from "path";

export interface TextColorMapping {
  label: string[];
  textColor: string;
}

const CONFIG_PATH = join(homedir(), ".config", "todo-cli", "config.json");

function readConfigFile(): Record<string, unknown> {
  try {
    const raw = readFileSync(CONFIG_PATH, "utf-8");
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export function loadApiToken(): string {
  if (process.env.TODOIST_API_TOKEN) {
    return process.env.TODOIST_API_TOKEN;
  }

  const config = readConfigFile();
  if (typeof config.token === "string" && config.token) return config.token;

  throw new Error(
    "No API token found. Set TODOIST_API_TOKEN env var or create ~/.config/todo-cli/config.json with { \"token\": \"...\" }"
  );
}

export function loadTextColorMappings(): TextColorMapping[] {
  const config = readConfigFile();
  const raw = config.textColorMappings;
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (m): m is TextColorMapping =>
      m !== null &&
      typeof m === "object" &&
      Array.isArray(m.label) &&
      typeof m.textColor === "string"
  );
}
