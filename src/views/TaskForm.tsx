// [CHANGE: deploy-watch-style TUI restyle — merged AddView/EditView into one TaskForm with new chrome] Related: src/App.tsx, src/ui/theme.ts, src/views/ListView.tsx
import React, { useState, useMemo, useEffect } from "react";
import { Box, Text, useInput } from "ink";
import type { Task } from "@doist/todoist-api-typescript";
import type { ProjectInfo } from "../hooks/useTasks.js";
import { theme } from "../ui/theme.js";
// [CHANGE: fullscreen TUI — root box sized to terminal, pane flexGrows] Related: src/index.tsx, src/ui/hooks.ts, src/views/ListView.tsx
import { useTerminalSize } from "../ui/hooks.js";

interface Project {
  id: string;
  name: string;
  color: string;
}

interface Label {
  name: string;
  color: string;
}

interface Props {
  task?: Task;
  projectMap?: Record<string, ProjectInfo>;
  projects: Project[];
  labels: Label[];
  onSubmit: (text: string, description?: string) => void;
  onCancel: () => void;
}

type Field = "content" | "description";
type DropdownType = "project" | "label";

interface Dropdown {
  type: DropdownType;
  index: number;
}

function getTriggerQuery(text: string, trigger: "#" | "@"): string | null {
  const match = text.match(new RegExp(`${trigger}(\\S*)$`));
  return match ? match[1] : null;
}

function buildInitialText(task: Task, projectMap: Record<string, ProjectInfo>): string {
  const parts: string[] = [task.content];
  const project = projectMap[task.projectId];
  if (project) parts.push(`#${project.name}`);
  for (const label of task.labels) parts.push(`@${label}`);
  if (task.priority > 1) parts.push(`p${5 - task.priority}`);
  if (task.due?.string) parts.push(task.due.string);
  return parts.join(" ");
}

export function TaskForm({ task, projectMap, projects, labels, onSubmit, onCancel }: Props) {
  const { columns, rows } = useTerminalSize();
  const isEdit = task != null;
  const [field, setField] = useState<Field>("content");
  const [text, setText] = useState(() =>
    task && projectMap ? buildInitialText(task, projectMap) : ""
  );
  const [description, setDescription] = useState(task?.description ?? "");
  const [dropdown, setDropdown] = useState<Dropdown | null>(null);
  const [, setTick] = useState(0);
  useEffect(() => { setTick(1); }, []);

  const hashQuery = field === "content" ? getTriggerQuery(text, "#") : null;
  const atQuery = field === "content" ? getTriggerQuery(text, "@") : null;

  const activeType: DropdownType | null =
    hashQuery !== null ? "project" :
    atQuery !== null ? "label" :
    null;

  const filteredProjects = useMemo(() => {
    if (hashQuery === null) return [];
    const q = hashQuery.toLowerCase();
    return projects.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 8);
  }, [hashQuery, projects]);

  const filteredLabels = useMemo(() => {
    if (atQuery === null) return [];
    const q = atQuery.toLowerCase();
    return labels.filter((l) => l.name.toLowerCase().includes(q)).slice(0, 8);
  }, [atQuery, labels]);

  const isOpen = activeType !== null;
  const currentList = activeType === "project" ? filteredProjects : filteredLabels;
  const dropdownIndex = dropdown?.type === activeType ? dropdown.index : 0;
  const safeIndex = Math.min(dropdownIndex, Math.max(0, currentList.length - 1));

  function selectCurrent() {
    if (activeType === "project") {
      const project = filteredProjects[safeIndex];
      if (project) setText((prev) => prev.replace(/#\S*$/, `#${project.name} `));
    } else if (activeType === "label") {
      const label = filteredLabels[safeIndex];
      if (label) setText((prev) => prev.replace(/@\S*$/, `@${label.name} `));
    }
    setDropdown(null);
  }

  function closeDropdown() {
    if (activeType === "project") setText((prev) => prev.replace(/#\S*$/, ""));
    else if (activeType === "label") setText((prev) => prev.replace(/@\S*$/, ""));
    setDropdown(null);
  }

  useInput((input, key) => {
    // Dropdown navigation (only on content field)
    if (isOpen && currentList.length > 0) {
      if (key.upArrow) {
        setDropdown({ type: activeType!, index: Math.max(0, safeIndex - 1) });
        return;
      }
      if (key.downArrow) {
        setDropdown({ type: activeType!, index: Math.min(currentList.length - 1, safeIndex + 1) });
        return;
      }
      if (key.return) { selectCurrent(); return; }
      if (key.escape) { closeDropdown(); return; }
    } else if (key.escape) {
      onCancel();
      return;
    } else if (key.return) {
      if (field === "content") {
        if (text.trim().length > 0) setField("description");
        return;
      }
      // description: Enter = newline
      setDescription((prev) => prev + "\n");
      return;
    } else if (key.tab) {
      if (field === "content" && text.trim().length > 0) {
        setField("description");
      } else if (field === "description") {
        onSubmit(text.trim(), description.trim() || undefined);
      }
      return;
    } else if (key.upArrow && field === "description") {
      setField("content");
      return;
    }

    if (key.backspace || key.delete) {
      if (field === "content") { setText((prev) => prev.slice(0, -1)); setDropdown(null); }
      else setDescription((prev) => prev.slice(0, -1));
      return;
    }

    if (input && input.length === 1 && !key.ctrl && !key.meta) {
      if (field === "content") { setText((prev) => prev + input); setDropdown(null); }
      else setDescription((prev) => prev + input);
    }
  });

  return (
    <Box flexDirection="column" padding={1} width={columns} height={rows}>
      <Box marginBottom={1} gap={1}>
        <Text bold color={isEdit ? theme.warning : theme.accent}>
          {isEdit ? "Edit Task" : "Add Task"}
        </Text>
        <Text dimColor>— Esc to cancel</Text>
      </Box>

      <Box
        flexDirection="column"
        borderStyle="round"
        borderColor={theme.border}
        paddingX={1}
        gap={1}
        flexGrow={1}
      >
        {/* Content field */}
        <Box gap={1}>
          <Text color={field === "content" ? theme.accent : "gray"} bold>
            {field === "content" ? "▸" : " "}
          </Text>
          <Text color={field === "content" ? "white" : "gray"}>
            {text}
            {field === "content" ? <Text color={theme.accent}>█</Text> : <Text> </Text>}
          </Text>
        </Box>

        {/* Dropdown */}
        {isOpen && (
          <Box flexDirection="column" marginLeft={2}>
            {currentList.length === 0 ? (
              <Text dimColor>No matches</Text>
            ) : activeType === "project" ? (
              filteredProjects.map((project, i) => (
                <Box key={project.id} gap={1}>
                  <Text color={i === safeIndex ? theme.accent : "gray"}>
                    {i === safeIndex ? "▸" : " "}
                  </Text>
                  <Text color={project.color} inverse={i === safeIndex} bold={i === safeIndex}>
                    #{project.name}
                  </Text>
                </Box>
              ))
            ) : (
              filteredLabels.map((label, i) => (
                <Box key={label.name} gap={1}>
                  <Text color={i === safeIndex ? theme.accent : "gray"}>
                    {i === safeIndex ? "▸" : " "}
                  </Text>
                  <Text color={label.color} inverse={i === safeIndex} bold={i === safeIndex}>
                    @{label.name}
                  </Text>
                </Box>
              ))
            )}
          </Box>
        )}

        {/* Description field */}
        {!isOpen && (
          <Box gap={1}>
            <Text color={field === "description" ? theme.accent : "gray"} bold>
              {field === "description" ? "▸" : " "}
            </Text>
            <Text color={field === "description" ? "white" : "gray"}>
              {description}
              {field === "description" ? <Text color={theme.accent}>█</Text> : <Text> </Text>}
            </Text>
          </Box>
        )}
      </Box>

      <Box marginTop={1} paddingX={1}>
        <Text dimColor>
          {isOpen
            ? "↑↓ navigate  Enter select  Esc close dropdown"
            : field === "content"
            ? "Enter/Tab → beskrivelse  Esc cancel"
            : "Enter linjeskift  Tab gem  ↑ tilbage  Esc cancel"}
        </Text>
      </Box>
    </Box>
  );
}
