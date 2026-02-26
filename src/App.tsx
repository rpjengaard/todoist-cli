import React, { useState } from "react";
import { useApp } from "ink";
import type { Task } from "@doist/todoist-api-typescript";
import { useTasks, getApiInstance } from "./hooks/useTasks.js";
import type { ProjectInfo } from "./hooks/useTasks.js";
import { parseTaskInput } from "./utils/parseTaskInput.js";
import { loadTextColorMappings } from "./config.js";
import type { TextColorMapping } from "./config.js";
import { ListView } from "./views/ListView.js";
import { DetailView } from "./views/DetailView.js";
import { ConfirmView } from "./views/ConfirmView.js";
import { AddView } from "./views/AddView.js";
import { EditView } from "./views/EditView.js";

type View = "list" | "detail" | "confirm" | "add" | "edit";
type PendingAction = "complete" | "delete";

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
  const [pendingAction, setPendingAction] = useState<PendingAction>("complete");

  const safeIndex = Math.min(selectedIndex, Math.max(0, tasks.length - 1));

  function handleEnter() {
    const task = tasks[safeIndex];
    if (!task) return;
    setSelectedTask(task);
    setView("detail");
  }

  function handleComplete() {
    const task = tasks[safeIndex];
    if (!task) return;
    setSelectedTask(task);
    setPendingAction("complete");
    setView("confirm");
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
      // Silently ignore
    }
    await refresh();
  }

  async function handleConfirm() {
    if (!selectedTask) return;
    const api = getApiInstance();
    try {
      if (pendingAction === "complete") {
        await api.closeTask(selectedTask.id);
      } else {
        await api.deleteTask(selectedTask.id);
      }
    } catch {
      // Silently ignore API errors for now; list will refresh
    }
    setView("list");
    setSelectedIndex((prev) => Math.max(0, prev - 1));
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
    } catch {
      // Silently ignore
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

  function handleLink() {
    const task = tasks[safeIndex];
    if (!task?.description) return;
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
    } catch {
      // Silently ignore
    }
    setView("list");
    await refresh();
  }

  if (view === "detail" && selectedTask) {
    return <DetailView task={selectedTask} labelColorMap={labelColorMap} projectMap={projectMap} onBack={() => setView("list")} />;
  }

  if (view === "confirm" && selectedTask) {
    return (
      <ConfirmView
        task={selectedTask}
        action={pendingAction}
        onConfirm={handleConfirm}
        onCancel={() => setView("list")}
      />
    );
  }

  if (view === "edit" && selectedTask) {
    const projects = Object.entries(projectMap).map(([id, info]) => ({ id, name: info.name, color: info.color }));
    const labels = Object.entries(labelColorMap).map(([name, color]) => ({ name, color }));
    return (
      <EditView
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
      <AddView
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
      onSelect={setSelectedIndex}
      onEnter={handleEnter}
      onAdd={() => setView("add")}
      onComplete={handleComplete}
      onDoing={handleDoing}
      onOpen={handleOpen}
      onEdit={handleEdit}
      onSync={refresh}
      onQuit={() => exit()}
    />
  );
}
