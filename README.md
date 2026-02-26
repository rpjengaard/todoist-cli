# todo — Todoist TUI

Interactive terminal client for Todoist. Navigate, create, and complete tasks directly from the terminal.

## Installation

### 1. Install Bun

Requires [Bun](https://bun.sh) as the runtime. If you don't have it, install it with:

```bash
curl -fsSL https://bun.sh/install | bash
```

Reopen the terminal (or run `source ~/.zshrc`) so `bun` is available in PATH.

### 2. Install dependencies

```bash
cd todoist-cli
bun install
```

### 3. Register the `todo` command globally

```bash
bun link
```

`bun link` creates the `todo` command globally via `~/.bun/bin/todo`.

## Setup

Set your Todoist API token as an environment variable:

```bash
export TODOIST_API_TOKEN=your_token_here
```

The token can be found under **Todoist → Settings → Integrations → API token**.

Alternatively, you can store it in a config file:

```json
// ~/.config/todo-cli/config.json
{
  "token": "your_token_here"
}
```

## Configuration

The config file lives at `~/.config/todo-cli/config.json` and supports the following options:

### Text color based on label

With `textColorMappings` you can color task titles in the list based on which labels a task has. Specify one or more labels and a hex color:

```json
{
  "token": "your_token_here",
  "textColorMappings": [
    {
      "label": ["bbvol"],
      "textColor": "#cc0000"
    },
    {
      "label": ["10013da", "8903da"],
      "textColor": "#cc6666"
    }
  ]
}
```

- Each entry matches if the task has **at least one** of the listed labels.
- The **first** matching rule wins (order in the list matters).
- Colors are specified as hex codes, e.g. `"#cc0000"`.

## Usage

```
todo [--filter <filter>] [--sort <sort>]
```

### Examples

```bash
todo                              # All tasks, sorted by due date
todo --filter today               # Only tasks due today
todo --filter "My Project"        # Only tasks in a named project
todo --sort priority              # All tasks, sorted by priority
todo -f today -s priority         # Today's tasks sorted by priority
```

### Flags

| Flag | Short | Description |
|------|-------|-------------|
| `--filter <value>` | `-f` | Filter tasks. Values: `today` or a project name |
| `--sort <value>` | `-s` | Sort order: `date` (default) or `priority` |

## Keyboard shortcuts

### List view

| Key | Action |
|-----|--------|
| `↑` / `↓` | Navigate up/down |
| `Enter` | Open detail view for selected task |
| `a` | Add new task |
| `c` | Complete selected task immediately |
| `u` | Undo last completion (reopens the task) |
| `d` | Toggle `doing` label on selected task |
| `e` | Edit selected task |
| `l` | Open first link in task description in browser |
| `o` | Open task in Todoist app |
| `s` | Sync / refresh from API |
| `q` / `Esc` | Quit |

### Detail view

| Key | Action |
|-----|--------|
| `Esc` | Go back to list |

### Add / Edit task

| Key | Action |
|-----|--------|
| `Enter` | Move to description field (from title) |
| `Tab` | Move to description (from title) / Save (from description) |
| `↑` | Go back to title field (from description) |
| `Esc` | Cancel and go back |

The task is written in a single field with inline syntax. Use `#` and `@` to get a searchable dropdown for projects and labels:

| Key | Action |
|-----|--------|
| `#` | Open project dropdown |
| `@` | Open label dropdown |
| `↑` / `↓` | Navigate dropdown |
| `Enter` | Select highlighted item |
| `Esc` | Close dropdown |

#### Syntax

```
Task title #Project @label p1 tomorrow
```

| Token | Description | Example |
|-------|-------------|---------|
| `#Project` | Assign project (with autocomplete) | `#Work` |
| `@label` | Add label (with autocomplete) | `@email` |
| `p1` – `p4` | Priority (p1 = highest) | `p2` |
| Date word | Due date | see below |

#### Date words

Both Danish and English natural language are supported:

| Danish | English |
|--------|---------|
| `idag` | `today` |
| `imorgen` | `tomorrow` |
| `iovermorgen` | `day after tomorrow` |
| `næste` | `next` |
| `mandag` – `søndag` | `monday` – `sunday` |
| `uge` | `week` |
| `måned` | `month` |

Example: `Buy milk #Shopping @errands p2 tomorrow`

## Display

Tasks are visually marked by state:

- **Overdue** — bold text with 🙈 in front of the title
- **Priority** — color-coded indicator: red (p1), yellow (p2), blue (p3), gray (p4)
- **Doing** — tasks with the `doing` label are grouped at the top, separated from the rest by a divider line (`────────────────────────────────────────`)
