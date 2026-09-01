// [CHANGE: deploy-watch-style TUI restyle — single-screen list with in-place expansion, ▸/inverse selection, section titles, vim keys, footer messages] Related: src/App.tsx, src/ui/theme.ts, src/views/TaskForm.tsx
import React from "react";
import { Box, Text, useInput } from "ink";
import type { Task } from "@doist/todoist-api-typescript";
import type { ProjectInfo } from "../hooks/useTasks.js";
import type { TextColorMapping } from "../config.js";
import {
  theme,
  PRIORITY_COLORS,
  PRIORITY_LABEL,
  PRIORITY_NAMES,
  timeAgo,
} from "../ui/theme.js";
// [CHANGE: fullscreen TUI — root box sized to terminal, pane flexGrows] Related: src/index.tsx, src/ui/hooks.ts, src/views/TaskForm.tsx
import { useTerminalSize } from "../ui/hooks.js";
// [CHANGE: markdown links shown as title + ↗, overdue marked via red due date] Related: src/utils/markdownLink.ts, src/App.tsx, src/ui/theme.ts
import { parseContentLink } from "../utils/markdownLink.js";
import type { FooterMessage } from "../ui/theme.js";

interface Props {
  tasks: Task[];
  labelColorMap: Record<string, string>;
  projectMap: Record<string, ProjectInfo>;
  textColorMappings: TextColorMapping[];
  userName: string;
  loading: boolean;
  error: string | null;
  selectedIndex: number;
  expandedIds: Set<string>;
  message: FooterMessage | null;
  lastRefresh: number | null;
  now: number;
  onSelect: (index: number) => void;
  onToggleExpand: () => void;
  onCollapseAll: () => void;
  onAdd: () => void;
  onComplete: () => void;
  onUndo: (() => void) | undefined;
  onDoing: () => void;
  onLink: () => void;
  onOpen: () => void;
  onEdit: () => void;
  onSync: () => void;
  onQuit: () => void;
}

function getTaskTextColor(
  taskLabels: string[],
  mappings: TextColorMapping[],
  fallback: string
): string {
  for (const mapping of mappings) {
    if (taskLabels.some((l) => mapping.label.includes(l))) {
      return mapping.textColor;
    }
  }
  return fallback;
}

function findDescriptionLink(description?: string): string | null {
  if (!description) return null;
  const match = description.match(/https?:\/\/[^\s)>\]"']*/);
  return match ? match[0] : null;
}

function ExpandedDetails({
  task,
  labelColorMap,
  projectMap,
}: {
  task: Task;
  labelColorMap: Record<string, string>;
  projectMap: Record<string, ProjectInfo>;
}) {
  const project = projectMap[task.projectId];
  const hasLink = findDescriptionLink(task.description) !== null;

  return (
    <Box flexDirection="column" marginLeft={4}>
      {task.description ? <Text dimColor>{task.description}</Text> : null}
      <Box gap={1}>
        <Text dimColor>due:</Text>
        <Text dimColor>{task.due?.string ?? task.due?.date ?? "—"}</Text>
        <Text dimColor>·</Text>
        <Text dimColor>{PRIORITY_NAMES[task.priority] ?? "Normal"}</Text>
      </Box>
      <Box gap={1}>
        {project ? <Text color={project.color}>#{project.name}</Text> : null}
        {task.labels.map((label) => (
          <Text key={label} color={labelColorMap[label] ?? "#6acc76"}>
            @{label}
          </Text>
        ))}
      </Box>
      {!hasLink && task.url ? <Text dimColor>{task.url}</Text> : null}
    </Box>
  );
}

export function ListView({
  tasks,
  labelColorMap,
  projectMap,
  textColorMappings,
  userName,
  loading,
  error,
  selectedIndex,
  expandedIds,
  message,
  lastRefresh,
  now,
  onSelect,
  onToggleExpand,
  onCollapseAll,
  onAdd,
  onComplete,
  onUndo,
  onDoing,
  onLink,
  onOpen,
  onEdit,
  onSync,
  onQuit,
}: Props) {
  const { columns, rows } = useTerminalSize();
  useInput((input, key) => {
    if (key.upArrow || input === "k") {
      onSelect(Math.max(0, selectedIndex - 1));
    } else if (key.downArrow || input === "j") {
      onSelect(Math.min(tasks.length - 1, selectedIndex + 1));
    } else if (key.return || input === " ") {
      if (tasks.length > 0) onToggleExpand();
    } else if (input === "a") {
      onAdd();
    } else if (input === "c") {
      if (tasks.length > 0) onComplete();
    } else if (input === "u") {
      onUndo?.();
    } else if (input === "d") {
      if (tasks.length > 0) onDoing();
    } else if (input === "l") {
      if (tasks.length > 0) onLink();
    } else if (input === "o") {
      if (tasks.length > 0) onOpen();
    } else if (input === "e") {
      if (tasks.length > 0) onEdit();
    } else if (input === "s") {
      onSync();
    } else if (key.escape) {
      if (expandedIds.size > 0) onCollapseAll();
      else onQuit();
    } else if (input === "q") {
      onQuit();
    }
  });

  if (loading) {
    return (
      <Box padding={1}>
        <Text color={theme.accent}>Loading tasks...</Text>
      </Box>
    );
  }

  if (error) {
    return (
      <Box padding={1} flexDirection="column">
        <Text color={theme.error}>Error: {error}</Text>
        <Text dimColor>Press q to quit</Text>
      </Box>
    );
  }

  const doingTasks = tasks.filter((t) => t.labels.includes("doing"));
  const hasDoingSection = doingTasks.length > 0;

  const renderRow = (task: Task) => {
    const i = tasks.indexOf(task);
    const isSelected = i === selectedIndex;
    const isExpanded = expandedIds.has(task.id);
    const priorityColor = PRIORITY_COLORS[task.priority] ?? "gray";
    const priorityLabel = PRIORITY_LABEL[task.priority] ?? "   ";
    const dueDate = task.due?.date ?? "—";
    const today = new Date().toLocaleDateString("en-CA");
    const isOverdue = task.due?.date != null && task.due.date < today;
    const project = projectMap[task.projectId];

    const mappedColor = getTaskTextColor(task.labels, textColorMappings, "");
    const textColor = mappedColor || (isSelected ? "white" : "gray");

    return (
      <React.Fragment key={task.id}>
        <Box gap={1}>
          <Text color={isSelected ? theme.accent : "gray"}>
            {isSelected ? "▸" : " "}
          </Text>
          <Text color={priorityColor}>{priorityLabel}</Text>
          <Text
            color={textColor}
            inverse={isSelected}
            bold={isSelected || task.priority === 4 || isOverdue}
            wrap="truncate"
          >
            {parseContentLink(task.content).display}
          </Text>
          {parseContentLink(task.content).url && <Text dimColor>↗</Text>}
          {project && <Text color={project.color}>#{project.name}</Text>}
          {task.labels.map((label) => (
            <Text key={label} color={labelColorMap[label] ?? "#6acc76"}>
              @{label}
            </Text>
          ))}
          {isOverdue ? (
            <Text color="#ff0000" bold>{dueDate} ‼</Text>
          ) : (
            <Text dimColor>{dueDate}</Text>
          )}
        </Box>
        {isExpanded && (
          <ExpandedDetails
            task={task}
            labelColorMap={labelColorMap}
            projectMap={projectMap}
          />
        )}
      </React.Fragment>
    );
  };

  return (
    <Box flexDirection="column" padding={1} width={columns} height={rows}>
      {/* Header */}
      <Box marginBottom={1} justifyContent="space-between">
        <Box gap={1}>
          <Text bold color={theme.accent}>Todoist</Text>
          {userName ? <Text dimColor>({userName})</Text> : null}
          <Text dimColor>— {tasks.length} tasks</Text>
        </Box>
        {lastRefresh !== null ? (
          <Text dimColor>updated {timeAgo(lastRefresh, now)}</Text>
        ) : null}
      </Box>

      {/* Task pane */}
      <Box
        flexDirection="column"
        borderStyle="round"
        borderColor={theme.border}
        paddingX={1}
        flexGrow={1}
      >
        {tasks.length === 0 ? (
          <Text dimColor>No tasks found. Press a to add one.</Text>
        ) : hasDoingSection ? (
          <>
            <Text bold color={theme.section}>DOING</Text>
            {tasks.filter((t) => t.labels.includes("doing")).map(renderRow)}
            <Box marginTop={1} flexDirection="column">
              <Text bold color={theme.section}>TASKS</Text>
              {tasks.filter((t) => !t.labels.includes("doing")).map(renderRow)}
            </Box>
          </>
        ) : (
          tasks.map(renderRow)
        )}
      </Box>

      {/* Footer: transient message or help */}
      <Box marginTop={1} paddingX={1}>
        {message ? (
          <Text color={message.color}>{message.text}</Text>
        ) : (
          <Text dimColor>
            j/k navigate  ⏎/space expand  a add  e edit  c complete{onUndo ? "  u undo" : ""}  d doing  l link  o open  s sync  q quit
          </Text>
        )}
      </Box>
    </Box>
  );
}
