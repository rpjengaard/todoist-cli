// [CHANGE: deploy-watch-style TUI restyle — shared theme/status module] Related: src/App.tsx, src/views/ListView.tsx, src/views/TaskForm.tsx

export const theme = {
  accent: "cyan",
  border: "cyan",
  section: "magenta",
  inactive: "gray",
  success: "green",
  error: "red",
  warning: "yellow",
} as const;

// [CHANGE: true-red hex — terminal "red" renders pink in user's theme] Related: src/views/ListView.tsx, src/App.tsx, src/utils/markdownLink.ts
export const PRIORITY_COLORS: Record<number, string> = {
  4: "#ff0000",
  3: "#ff8c00",
  2: "blue",
  1: "gray",
};

export const PRIORITY_LABEL: Record<number, string> = {
  4: "■",
  3: "■",
  2: "■",
  1: " ",
};

export const PRIORITY_NAMES: Record<number, string> = {
  4: "Priority 1 (urgent)",
  3: "Priority 2 (high)",
  2: "Priority 3 (medium)",
  1: "Priority 4 (normal)",
};

export interface FooterMessage {
  text: string;
  color: string;
}

export function timeAgo(timestamp: number, now: number): string {
  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  // minute granularity — a 1s tick would repaint the fullscreen frame every second (visible flicker)
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}
