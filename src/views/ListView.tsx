import React from "react";
import { Box, Text, useInput } from "ink";
import type { Task } from "@doist/todoist-api-typescript";
import type { ProjectInfo } from "../hooks/useTasks.js";
import type { TextColorMapping } from "../config.js";

const PRIORITY_COLORS: Record<number, string> = {
  4: "red",
  3: "yellow",
  2: "blue",
  1: "gray",
};

const PRIORITY_LABEL: Record<number, string> = {
  4: "!!!",
  3: "!! ",
  2: "!  ",
  1: "   ",
};

interface Props {
  tasks: Task[];
  labelColorMap: Record<string, string>;
  projectMap: Record<string, ProjectInfo>;
  textColorMappings: TextColorMapping[];
  userName: string;
  loading: boolean;
  error: string | null;
  selectedIndex: number;
  onSelect: (index: number) => void;
  onEnter: () => void;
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

export function ListView({
  tasks,
  labelColorMap,
  projectMap,
  textColorMappings,
  userName,
  loading,
  error,
  selectedIndex,
  onSelect,
  onEnter,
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
  useInput((input, key) => {
    if (key.upArrow) {
      onSelect(Math.max(0, selectedIndex - 1));
    } else if (key.downArrow) {
      onSelect(Math.min(tasks.length - 1, selectedIndex + 1));
    } else if (key.return) {
      if (tasks.length > 0) onEnter();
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
    } else if (input === "q" || key.escape) {
      onQuit();
    }
  });

  if (loading) {
    return (
      <Box padding={1}>
        <Text color="cyan">Loading tasks...</Text>
      </Box>
    );
  }

  if (error) {
    return (
      <Box padding={1} flexDirection="column">
        <Text color="red">Error: {error}</Text>
        <Text dimColor>Press q to quit</Text>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" padding={1}>
      <Box marginBottom={1} gap={1}>
        <Text bold color="cyan">Todoist</Text>
        {userName ? <Text dimColor>({userName})</Text> : null}
        <Text dimColor>— {tasks.length} tasks</Text>
      </Box>

      {tasks.length === 0 ? (
        <Box marginBottom={1}>
          <Text dimColor>No tasks found. Press a to add one.</Text>
        </Box>
      ) : (
        tasks.map((task, i) => {
          const isLastDoing =
            task.labels.includes("doing") &&
            (i === tasks.length - 1 || !tasks[i + 1]!.labels.includes("doing"));
          const isSelected = i === selectedIndex;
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
                <Text color={isSelected ? "cyan" : "gray"}>{isSelected ? ">" : " "}</Text>
                <Text color={priorityColor}>{priorityLabel}</Text>
                <Text
                  color={textColor}
                  bold={isSelected || task.priority === 4 || isOverdue}
                  wrap="truncate"
                >
                  {isOverdue ? "🙈 " : ""}{task.content}
                </Text>
                {project && (
                  <Text color={project.color}>#{project.name}</Text>
                )}
                {task.labels.map((label) => (
                  <Text key={label} color={labelColorMap[label] ?? "#6acc76"}>
                    @{label}
                  </Text>
                ))}
                <Text dimColor>{dueDate}</Text>
              </Box>
              {isLastDoing && (
                <Text dimColor>{"─".repeat(40)}</Text>
              )}
            </React.Fragment>
          );
        })
      )}

      <Box marginTop={1} borderStyle="single" borderColor="gray" paddingX={1}>
        <Text dimColor>
          ↑↓ navigate  Enter detail  a add  e edit  c complete{onUndo ? "  u undo" : ""}  d doing  l link  o open  s sync  q quit
        </Text>
      </Box>
    </Box>
  );
}
