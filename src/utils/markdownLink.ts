// [CHANGE: strip markdown links from task content, expose url for `l` key] Related: src/views/ListView.tsx, src/App.tsx, src/ui/theme.ts

const MD_LINK = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/;

export function parseContentLink(content: string): { display: string; url: string | null } {
  const match = content.match(MD_LINK);
  if (!match) return { display: content, url: null };
  return {
    display: content.replace(new RegExp(MD_LINK, "g"), "$1"),
    url: match[2]!,
  };
}
