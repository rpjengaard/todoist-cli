import { useState, useEffect, useCallback, useRef } from "react";
import { TodoistApi } from "@doist/todoist-api-typescript";
import type { Task } from "@doist/todoist-api-typescript";
import { getColorByKey } from "@doist/todoist-api-typescript/dist/utils/colors.js";
import { loadApiToken } from "../config.js";
import { readCache, writeCache } from "../cache.js";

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

function applyGroupingAndSort(tasks: Task[], sort: "date" | "priority"): Task[] {
  const sorted = sort === "priority" ? sortByPriority(tasks) : sortByDueDate(tasks);
  const doing = sorted.filter((t) => t.labels.includes("doing"));
  const others = sorted.filter((t) => !t.labels.includes("doing"));
  return [...doing, ...others];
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
  const cacheKey = `${filter ?? "all"}_${sort}`;
  const cached = readCache(cacheKey);

  const [tasks, setTasks] = useState<Task[]>(cached?.tasks ?? []);
  const [labelColorMap, setLabelColorMap] = useState<Record<string, string>>(cached?.labelColorMap ?? {});
  const [projectMap, setProjectMap] = useState<Record<string, ProjectInfo>>(cached?.projectMap ?? {});
  const [userName, setUserName] = useState(cached?.userName ?? "");
  const [loading, setLoading] = useState(cached === null);
  const [error, setError] = useState<string | null>(null);

  // Once we have data (from cache or fetch), we never show the loading spinner again
  const hasData = useRef(cached !== null);

  const fetchTasks = useCallback(async () => {
    setError(null);
    if (!hasData.current) setLoading(true);

    try {
      const client = getApi();

      const [{ results: labels }, { results: projects }, name] = await Promise.all([
        client.getLabels(),
        client.getProjects(),
        fetchUserName(),
      ]);

      const colorMap: Record<string, string> = {};
      for (const label of labels) {
        colorMap[label.name] = getColorByKey(label.color).hexValue;
      }

      const projMap: Record<string, ProjectInfo> = {};
      for (const project of projects) {
        projMap[project.id] = {
          name: project.name,
          color: getColorByKey(project.color).hexValue,
        };
      }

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
          setLoading(false);
          return;
        }
        fetched = await fetchAllPages((cursor) =>
          client.getTasks({ projectId: project.id, cursor })
        );
      }

      const grouped = applyGroupingAndSort(fetched, sort);

      setUserName(name);
      setLabelColorMap(colorMap);
      setProjectMap(projMap);
      setTasks(grouped);

      writeCache(cacheKey, { tasks: grouped, labelColorMap: colorMap, projectMap: projMap, userName: name });

      hasData.current = true;
    } catch (err) {
      if (!hasData.current) {
        setError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      setLoading(false);
    }
  }, [filter, sort]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  return { tasks, labelColorMap, projectMap, userName, loading, error, refresh: fetchTasks };
}
