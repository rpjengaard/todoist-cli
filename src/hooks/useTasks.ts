import { useState, useEffect, useCallback } from "react";
import { TodoistApi } from "@doist/todoist-api-typescript";
import type { Task } from "@doist/todoist-api-typescript";
import { getColorByKey } from "@doist/todoist-api-typescript/dist/utils/colors.js";
import { loadApiToken } from "../config.js";

let api: TodoistApi | null = null;

function getApi(): TodoistApi {
  if (!api) {
    const token = loadApiToken();
    api = new TodoistApi(token);
  }
  return api;
}

export function getApiInstance(): TodoistApi {
  return getApi();
}

async function fetchAllPages(
  fetch: (cursor: string | null) => Promise<{ results: Task[]; nextCursor: string | null }>
): Promise<Task[]> {
  const all: Task[] = [];
  let cursor: string | null = null;
  do {
    const { results, nextCursor } = await fetch(cursor);
    all.push(...results);
    cursor = nextCursor;
  } while (cursor !== null);
  return all;
}

function sortByDueDate(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const aDate = a.due?.date ?? null;
    const bDate = b.due?.date ?? null;
    if (aDate === null && bDate === null) return 0;
    if (aDate === null) return 1;
    if (bDate === null) return -1;
    return aDate.localeCompare(bDate);
  });
}

function sortByPriority(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => b.priority - a.priority);
}

export type ProjectInfo = { name: string; color: string };

async function fetchUserName(): Promise<string> {
  const token = loadApiToken();
  const res = await fetch("https://api.todoist.com/api/v1/user", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return "";
  const data = await res.json() as { full_name?: string; email?: string };
  return data.full_name ?? data.email ?? "";
}

export function useTasks(filter?: string, sort: "date" | "priority" = "date") {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [labelColorMap, setLabelColorMap] = useState<Record<string, string>>({});
  const [projectMap, setProjectMap] = useState<Record<string, ProjectInfo>>({});
  const [userName, setUserName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const client = getApi();

      const [{ results: labels }, { results: projects }, name] = await Promise.all([
        client.getLabels(),
        client.getProjects(),
        fetchUserName(),
      ]);

      setUserName(name);

      const colorMap: Record<string, string> = {};
      for (const label of labels) {
        colorMap[label.name] = getColorByKey(label.color).hexValue;
      }
      setLabelColorMap(colorMap);

      const projMap: Record<string, ProjectInfo> = {};
      for (const project of projects) {
        projMap[project.id] = {
          name: project.name,
          color: getColorByKey(project.color).hexValue,
        };
      }
      setProjectMap(projMap);

      let fetched: Task[];

      if (!filter || filter === "all") {
        fetched = await fetchAllPages((cursor) => client.getTasks({ cursor }));
      } else if (filter === "today") {
        fetched = await fetchAllPages((cursor) =>
          client.getTasksByFilter({ query: "today | overdue", cursor })
        );
      } else {
        const project = projects.find(
          (p) => p.name.toLowerCase() === filter.toLowerCase()
        );
        if (!project) {
          setError(`No project found matching "${filter}"`);
          setTasks([]);
          setLoading(false);
          return;
        }
        fetched = await fetchAllPages((cursor) =>
          client.getTasks({ projectId: project.id, cursor })
        );
      }

      const sorted = sort === "priority" ? sortByPriority(fetched) : sortByDueDate(fetched);
      const doing = sorted.filter((t) => t.labels.includes("doing"));
      const others = sorted.filter((t) => !t.labels.includes("doing"));
      setTasks([...doing, ...others]);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [filter, sort]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  return { tasks, labelColorMap, projectMap, userName, loading, error, refresh: fetchTasks };
}
