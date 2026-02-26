import React from "react";
import { Box, Text, useInput } from "ink";
import type { Task } from "@doist/todoist-api-typescript";
import type { ProjectInfo } from "../hooks/useTasks.js";

const PRIORITY_NAMES: Record<number, string> = {
  4: "Priority 1 (urgent)",
  3: "Priority 2 (high)",
  2: "Priority 3 (medium)",
  1: "Priority 4 (normal)",
};

interface Props {
  task: Task;
  labelColorMap: Record<string, string>;
  projectMap: Record<string, ProjectInfo>;
  onBack: () => void;
}

export function DetailView({ task, labelColorMap, projectMap, onBack }: Props) {
  useInput((_input, key) => {
    if (key.escape) onBack();
  });

  const createdAt = new Date(task.createdAt).toLocaleDateString();
  const project = projectMap[task.projectId];

  return (
    <Box flexDirection="column" padding={1} gap={1}>
      <Box marginBottom={1}>
        <Text bold color="cyan">
          Task Detail
        </Text>
        <Text dimColor> — Esc to go back</Text>
      </Box>

      <Box flexDirection="column" gap={0}>
        <Box gap={2}>
          <Text dimColor bold>Content:</Text>
          <Text bold>{task.content}</Text>
        </Box>

        {task.description && (
          <Box gap={2}>
            <Text dimColor bold>Description:</Text>
            <Text>{task.description}</Text>
          </Box>
        )}

        <Box gap={2}>
          <Text dimColor bold>Due:</Text>
          <Text>{task.due?.string ?? task.due?.date ?? "—"}</Text>
        </Box>

        <Box gap={2}>
          <Text dimColor bold>Priority:</Text>
          <Text>{PRIORITY_NAMES[task.priority] ?? "Normal"}</Text>
        </Box>

        {project && (
          <Box gap={2}>
            <Text dimColor bold>Project:</Text>
            <Text color={project.color}>#{project.name}</Text>
          </Box>
        )}

        {task.labels && task.labels.length > 0 && (
          <Box gap={2}>
            <Text dimColor bold>Labels:</Text>
            <Box gap={1}>
              {task.labels.map((label) => (
                <Text key={label} color={labelColorMap[label] ?? "#6acc76"}>
                  @{label}
                </Text>
              ))}
            </Box>
          </Box>
        )}

        <Box gap={2}>
          <Text dimColor bold>Created:</Text>
          <Text>{createdAt}</Text>
        </Box>

        <Box gap={2}>
          <Text dimColor bold>ID:</Text>
          <Text dimColor>{task.id}</Text>
        </Box>

        {task.url && (
          <Box gap={2}>
            <Text dimColor bold>URL:</Text>
            <Text dimColor>{task.url}</Text>
          </Box>
        )}
      </Box>

      <Box marginTop={1} borderStyle="single" borderColor="gray" paddingX={1}>
        <Text dimColor>Esc go back</Text>
      </Box>
    </Box>
  );
}
