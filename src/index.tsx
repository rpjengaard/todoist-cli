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

render(<App filter={filter} sort={sort} />);
