// [CHANGE: deploy-watch-style TUI restyle — single-screen model (DetailView removed, in-place expansion), footer messages surface API errors, clock for "updated X ago"] Related: src/views/ListView.tsx, src/views/TaskForm.tsx, src/ui/theme.ts
import React, { useState, useEffect, useRef } from "react";
import { useApp } from "ink";
import type { Task } from "@doist/todoist-api-typescript";
import { useTasks, getApiInstance } from "./hooks/useTasks.js";
import { parseTaskInput } from "./utils/parseTaskInput.js";
import { parseContentLink } from "./utils/markdownLink.js";
import { loadTextColorMappings } from "./config.js";
import type { TextColorMapping } from "./config.js";
import { ListView } from "./views/ListView.js";
import { TaskForm } from "./views/TaskForm.js";
import { theme } from "./ui/theme.js";
import type { FooterMessage } from "./ui/theme.js";

type View = "list" | "add" | "edit";

interface Props {
  filter?: string;
  sort?: "date" | "priority";
}

const textColorMappings: TextColorMapping[] = loadTextColorMappings();

export function App({ filter, sort = "date" }: Props) {
  const { exit } = useApp();
  const { tasks, labelColorMap, projectMap, userName, loading, error, refresh } = useTasks(filter, sort);
  const [view, setView] = useState<View>("list");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [lastClosedId, setLastClosedId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState<FooterMessage | null>(null);
  const [lastRefresh, setLastRefresh] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const messageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 30s clock tick keeps "updated X ago" fresh (minute granularity; faster ticks flicker the fullscreen repaint)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  // Stamp refresh time whenever data lands
  useEffect(() => {
    if (!loading && !error) setLastRefresh(Date.now());
  }, [tasks, loading, error]);

  function showMessage(text: string, color: string, durationMs = 4000) {
    if (messageTimer.current) clearTimeout(messageTimer.current);
    setMessage({ text, color });
    messageTimer.current = setTimeout(() => setMessage(null), durationMs);
  }

  const safeIndex = Math.min(selectedIndex, Math.max(0, tasks.length - 1));

  function handleToggleExpand() {
    const task = tasks[safeIndex];
    if (!task) return;
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(task.id)) next.delete(task.id);
      else next.add(task.id);
      return next;
    });
  }

  async function handleComplete() {
    const task = tasks[safeIndex];
    if (!task) return;
    const api = getApiInstance();
    try {
      await api.closeTask(task.id);
      setLastClosedId(task.id);
      showMessage("Task completed — u to undo", theme.success);
    } catch {
      showMessage("Failed to complete task", theme.error);
    }
    setSelectedIndex((prev) => Math.max(0, prev - 1));
    await refresh();
  }

  async function handleUndo() {
    if (!lastClosedId) return;
    const api = getApiInstance();
    try {
      await api.reopenTask(lastClosedId);
      showMessage("Task reopened", theme.success);
    } catch {
      showMessage("Failed to reopen task", theme.error);
    }
    setLastClosedId(null);
    await refresh();
  }

  async function handleDoing() {
    const task = tasks[safeIndex];
    if (!task) return;
    const api = getApiInstance();
    try {
      const hasDoing = task.labels.includes("doing");
      const newLabels = hasDoing
        ? task.labels.filter((l) => l !== "doing")
        : [...task.labels, "doing"];
      await api.updateTask(task.id, { labels: newLabels });
    } catch {
      showMessage("Failed to update task", theme.error);
    }
    await refresh();
  }

  function handleEdit() {
    const task = tasks[safeIndex];
    if (!task) return;
    setSelectedTask(task);
    setView("edit");
  }

  async function handleEditSubmit(text: string, description?: string) {
    if (!selectedTask) return;
    const api = getApiInstance();
    try {
      const parsed = parseTaskInput(text, projectMap, labelColorMap);
      await api.updateTask(selectedTask.id, {
        content: parsed.content,
        description,
        labels: parsed.labels.length > 0 ? parsed.labels : undefined,
        priority: parsed.priority,
        dueString: parsed.dueString,
      });
      if (parsed.projectId && parsed.projectId !== selectedTask.projectId) {
        await api.moveTasks([selectedTask.id], { projectId: parsed.projectId });
      }
      showMessage("Task updated", theme.success);
    } catch {
      showMessage("Failed to update task", theme.error);
    }
    setView("list");
    await refresh();
  }

  function handleOpen() {
    const task = tasks[safeIndex];
    if (!task) return;
    const url = `todoist://task?id=${task.id}`;
    Bun.spawn(["open", url]);
  }

  // [CHANGE: l opens markdown link in task content first, then falls back to description] Related: src/utils/markdownLink.ts, src/views/ListView.tsx
  function handleLink() {
    const task = tasks[safeIndex];
    if (!task) return;
    const contentLink = parseContentLink(task.content).url;
    if (contentLink) {
      Bun.spawn(["open", contentLink]);
      return;
    }
    if (!task.description) return;
    const match = task.description.match(/https?:\/\/[^\s)>\]"']*/);
    if (!match) return;
    Bun.spawn(["open", match[0]]);
  }

  async function handleAddSubmit(text: string, description?: string) {
    const api = getApiInstance();
    try {
      const parsed = parseTaskInput(text, projectMap, labelColorMap);
      await api.addTask({
        content: parsed.content,
        description,
        projectId: parsed.projectId,
        labels: parsed.labels.length > 0 ? parsed.labels : undefined,
        priority: parsed.priority,
        dueString: parsed.dueString ?? "today",
      });
      showMessage("Task added", theme.success);
    } catch {
      showMessage("Failed to add task", theme.error);
    }
    setView("list");
    await refresh();
  }

  if (view === "edit" && selectedTask) {
    const projects = Object.entries(projectMap).map(([id, info]) => ({ id, name: info.name, color: info.color }));
    const labels = Object.entries(labelColorMap).map(([name, color]) => ({ name, color }));
    return (
      <TaskForm
        task={selectedTask}
        projectMap={projectMap}
        projects={projects}
        labels={labels}
        onSubmit={handleEditSubmit}
        onCancel={() => setView("list")}
      />
    );
  }

  if (view === "add") {
    const projects = Object.entries(projectMap).map(([id, info]) => ({
      id,
      name: info.name,
      color: info.color,
    }));
    const labels = Object.entries(labelColorMap).map(([name, color]) => ({ name, color }));
    return (
      <TaskForm
        onSubmit={handleAddSubmit}
        onCancel={() => setView("list")}
        projects={projects}
        labels={labels}
      />
    );
  }

  return (
    <ListView
      tasks={tasks}
      labelColorMap={labelColorMap}
      projectMap={projectMap}
      textColorMappings={textColorMappings}
      userName={userName}
      loading={loading}
      error={error}
      selectedIndex={safeIndex}
      expandedIds={expandedIds}
      message={message}
      lastRefresh={lastRefresh}
      now={now}
      onSelect={setSelectedIndex}
      onToggleExpand={handleToggleExpand}
      onCollapseAll={() => setExpandedIds(new Set())}
      onAdd={() => setView("add")}
      onComplete={handleComplete}
      onUndo={lastClosedId ? handleUndo : undefined}
      onDoing={handleDoing}
      onLink={handleLink}
      onOpen={handleOpen}
      onEdit={handleEdit}
      onSync={refresh}
      onQuit={() => exit()}
    />
  );
}
