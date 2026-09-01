#!/usr/bin/env bun
import React from "react";
import { render } from "ink";
import mri from "mri";
import { App } from "./App.js";

const argv = mri(process.argv.slice(2), {
  string: ["filter", "sort"],
  alias: { f: "filter", s: "sort" },
});

const filter = argv.filter as string | undefined;
const sort = (argv.sort as string | undefined) === "priority" ? "priority" : "date";

// [CHANGE: fullscreen TUI — alternate screen buffer like deploy-watch] Related: src/ui/hooks.ts, src/views/ListView.tsx, src/views/TaskForm.tsx
process.stdout.write("\x1b[?1049h"); // enter alt screen
const instance = render(<App filter={filter} sort={sort} />);
instance.waitUntilExit().then(() => {
  process.stdout.write("\x1b[?1049l"); // leave alt screen
});
