import { readFile } from "node:fs/promises";
import path from "node:path";

export const OG_SIZE = { width: 1200, height: 630 };

export const ogColors = {
  ink: "#0f1014",
  panel: "#15161b",
  line: "rgba(232,213,184,0.10)",
  text: "#f5f5f4",
  muted: "#78716c",
  sand: "#c9a76e",
};

export const ogBackground = {
  backgroundColor: ogColors.ink,
  backgroundImage:
    "radial-gradient(ellipse at 50% 45%, rgba(184,160,124,0.14) 0%, rgba(184,160,124,0.04) 40%, rgba(15,16,20,0) 70%)",
};

function loadFont(file: string) {
  return readFile(path.join(process.cwd(), "src/app/fonts", file));
}

export async function loadOgFonts() {
  const [regular, semiBold] = await Promise.all([
    loadFont("Outfit-Regular.woff"),
    loadFont("Outfit-SemiBold.woff"),
  ]);
  return [
    { name: "Outfit", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Outfit", data: semiBold, weight: 600 as const, style: "normal" as const },
  ];
}

export async function fetchImageAsDataUri(
  url: string | null | undefined,
): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const type = res.headers.get("content-type")?.split(";")[0] ?? "";
    const isSvg = type.includes("svg") || url.endsWith(".svg");
    const mime = isSvg
      ? "image/svg+xml"
      : type.startsWith("image/")
        ? type
        : "image/png";
    // Satori can't decode GIF, which GitHub serves for some avatars.
    if (!["image/png", "image/jpeg", "image/svg+xml"].includes(mime)) {
      return null;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:${mime};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

// public/vicinae.svg as a path, since Satori doesn't support masks.
// Crescent = circle(100,100,65) minus circle(150,100,60); they meet at x=131.25, y=100±56.99.
export function VicinaeMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200">
      <circle cx="100" cy="100" r="80" fill="#ffffff" stroke="#000000" strokeWidth="4" />
      <path
        d="M131.25 43.01 A65 65 0 1 0 131.25 156.99 A60 60 0 0 1 131.25 43.01 Z"
        fill={ogColors.ink}
      />
    </svg>
  );
}
