import React from "react";
import { Box, Text, useInput } from "ink";
import type { Task } from "@doist/todoist-api-typescript";

interface Props {
  task: Task;
  action: "complete" | "delete";
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmView({ task, action, onConfirm, onCancel }: Props) {
  useInput((input, key) => {
    if (input === "y") {
      onConfirm();
    } else if (input === "n" || key.escape) {
      onCancel();
    }
  });

  const actionLabel = action === "complete" ? "Complete" : "Delete";
  const actionColor = action === "complete" ? "green" : "red";

  return (
    <Box flexDirection="column" padding={1} gap={1}>
      <Box marginBottom={1}>
        <Text bold color={actionColor}>
          {actionLabel} task?
        </Text>
      </Box>

      <Box>
        <Text dimColor>Task: </Text>
        <Text bold>{task.content}</Text>
      </Box>

      <Box marginTop={1} gap={2}>
        <Text color="green" bold>
          y
        </Text>
        <Text dimColor>confirm</Text>
        <Text color="red" bold>
          n
        </Text>
        <Text dimColor>cancel</Text>
      </Box>
    </Box>
  );
}
