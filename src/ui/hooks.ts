// [CHANGE: fullscreen TUI — track terminal size for full-height layout] Related: src/index.tsx, src/views/ListView.tsx, src/views/TaskForm.tsx
import { useState, useEffect } from "react";

export function useTerminalSize(): { columns: number; rows: number } {
  const [size, setSize] = useState({
    columns: process.stdout.columns ?? 80,
    rows: process.stdout.rows ?? 24,
  });

  useEffect(() => {
    function onResize() {
      setSize({
        columns: process.stdout.columns ?? 80,
        rows: process.stdout.rows ?? 24,
      });
    }
    process.stdout.on("resize", onResize);
    return () => {
      process.stdout.off("resize", onResize);
    };
  }, []);

  return size;
}
