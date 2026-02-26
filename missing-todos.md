# Manglende features / teknisk gæld

## Cross-platform support for `o` (åbn i Todoist-app)

`handleOpen` i `src/App.tsx` bruger hardkodet `open`-kommando, som kun virker på macOS.

På andre platforme skal kommandoen være:
- **Windows:** `start`
- **Linux:** `xdg-open`

Løsning: detektér `process.platform` og vælg kommando derefter:

```ts
const opener =
  process.platform === "win32" ? "start" :
  process.platform === "linux" ? "xdg-open" :
  "open";

Bun.spawn([opener, url]);
```
