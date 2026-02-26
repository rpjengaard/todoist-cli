import type { ProjectInfo } from "../hooks/useTasks.js";

export interface ParsedTask {
  content: string;
  projectId?: string;
  labels: string[];
  priority?: 1 | 2 | 3 | 4;
  dueString?: string;
}

const DA_TO_EN: [RegExp, string][] = [
  [/\bidag\b/gi,        "today"],
  [/\bimorgen\b/gi,     "tomorrow"],
  [/\biovermorgen\b/gi, "day after tomorrow"],
  [/\bnæste\b/gi,       "next"],
  [/\bmandag\b/gi,      "monday"],
  [/\btirsdag\b/gi,     "tuesday"],
  [/\bonsdag\b/gi,      "wednesday"],
  [/\btorsdag\b/gi,     "thursday"],
  [/\bfredag\b/gi,      "friday"],
  [/\blørdag\b/gi,      "saturday"],
  [/\bsøndag\b/gi,      "sunday"],
  [/\buge\b/gi,         "week"],
  [/\bmåned\b/gi,       "month"],
];

function normalizeDateLanguage(text: string): string {
  let result = text;
  for (const [pattern, replacement] of DA_TO_EN) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

// Words that look like due dates — passed verbatim to Todoist's date parser via dueString
const DUE_PATTERNS = [
  /\btoday\b/i,
  /\btomorrow\b/i,
  /\byesterday\b/i,
  /\bnext\s+\w+/i,
  /\bthis\s+\w+/i,
  /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
  /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+\d{1,2}(\s+\d{4})?\b/i,
  /\b\d{1,2}[\/\-.]\d{1,2}([\/\-.]\d{2,4})?\b/,
];

export function parseTaskInput(
  text: string,
  projectMap: Record<string, ProjectInfo>,
  labelColorMap: Record<string, string>
): ParsedTask {
  let remaining = text;

  // Extract #ProjectName — match the longest project name that fits
  let projectId: string | undefined;
  const projectEntries = Object.entries(projectMap).sort(
    (a, b) => b[1].name.length - a[1].name.length // longest first to avoid partial matches
  );
  for (const [id, info] of projectEntries) {
    const escaped = info.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`#${escaped}(?=\\s|$)`, "i");
    if (re.test(remaining)) {
      projectId = id;
      remaining = remaining.replace(re, "").trim();
      break;
    }
  }

  // Extract @labels
  const labels: string[] = [];
  const knownLabels = Object.keys(labelColorMap);
  // Sort longest first to avoid partial matches
  const sortedLabels = [...knownLabels].sort((a, b) => b.length - a.length);
  for (const label of sortedLabels) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`@${escaped}(?=\\s|$)`, "i");
    if (re.test(remaining)) {
      labels.push(label);
      remaining = remaining.replace(re, "").trim();
    }
  }

  // Extract priority p1-p4 — match exact token split by whitespace
  let priority: 1 | 2 | 3 | 4 | undefined;
  const words = remaining.split(/\s+/);
  const priorityWord = words.find((w) => /^p[1-4]$/i.test(w));
  if (priorityWord) {
    priority = (5 - parseInt(priorityWord[1]!)) as 1 | 2 | 3 | 4; // p1→4, p2→3, p3→2, p4→1
    remaining = words.filter((w) => w !== priorityWord).join(" ").trim();
  }

  // Translate Danish date words to English before matching
  remaining = normalizeDateLanguage(remaining);

  // Extract due date string
  let dueString: string | undefined;
  for (const pattern of DUE_PATTERNS) {
    const match = remaining.match(pattern);
    if (match) {
      dueString = match[0];
      remaining = remaining.replace(match[0], "").trim();
      break;
    }
  }

  // Clean up extra whitespace
  const content = remaining.replace(/\s+/g, " ").trim();

  return { content, projectId, labels, priority, dueString };
}
