import { ImageResponse } from "next/og";
import {
  OG_SIZE,
  VicinaeMark,
  fetchImageAsDataUri,
  loadOgFonts,
  ogBackground,
  ogColors,
} from "@/lib/og";

export const alt = "Vicinae extension";
export const size = OG_SIZE;
export const contentType = "image/png";

interface StoreExtension {
  name: string;
  title: string;
  description: string;
  author: { handle: string; name: string; avatarUrl: string };
  icons: { light: string | null; dark: string | null };
  categories: { id: string; name: string }[];
  downloadCount: number;
}

async function getExtension(
  author: string,
  name: string,
): Promise<StoreExtension | null> {
  const res = await fetch("https://api.vicinae.com/v1/store/list", {
    next: { revalidate: 300 },
  });
  const data = await res.json();
  return (
    data.extensions?.find(
      (ext: StoreExtension) =>
        ext.author.handle === author && ext.name === name,
    ) ?? null
  );
}

function truncate(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ") > max * 0.6 ? cut.lastIndexOf(" ") : max).trimEnd()}…`;
}

function formatCount(n: number) {
  return new Intl.NumberFormat("en-US", {
    notation: n >= 10_000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(n);
}

type Props = { params: Promise<{ author: string; name: string }> };

export default async function ExtensionOpenGraphImage({ params }: Props) {
  const { author, name } = await params;
  const [fonts, ext] = await Promise.all([
    loadOgFonts(),
    getExtension(author, name),
  ]);

  const [icon, avatar] = await Promise.all([
    fetchImageAsDataUri(ext?.icons.dark ?? ext?.icons.light),
    fetchImageAsDataUri(ext?.author.avatarUrl),
  ]);

  const title = ext?.title ?? "Extension not found";
  const description = ext
    ? truncate(ext.description, 150)
    : "This extension is no longer listed in the Vicinae store.";
  const categories = ext?.categories.map((c) => c.name).join(" · ") ?? "";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px 56px",
          ...ogBackground,
          fontFamily: "Outfit",
          color: ogColors.text,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 48, flex: 1 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 200,
              height: 200,
              flexShrink: 0,
              borderRadius: 40,
              backgroundColor: ogColors.panel,
              border: `2px solid ${ogColors.line}`,
            }}
          >
            {icon ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={icon} width={128} height={128} alt="" style={{ borderRadius: 24 }} />
            ) : (
              <VicinaeMark size={112} />
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
            {categories ? (
              <div
                style={{
                  fontSize: 24,
                  fontWeight: 400,
                  color: ogColors.sand,
                  letterSpacing: 2,
                  textTransform: "uppercase",
                  marginBottom: 12,
                }}
              >
                {categories}
              </div>
            ) : null}
            <div
              style={{
                fontSize: title.length > 24 ? 60 : 76,
                fontWeight: 600,
                letterSpacing: -2,
                lineHeight: 1.05,
              }}
            >
              {title}
            </div>
            <div
              style={{
                marginTop: 20,
                fontSize: 32,
                fontWeight: 400,
                lineHeight: 1.3,
                color: "#a8a29e",
              }}
            >
              {description}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: 32,
            borderTop: `2px solid ${ogColors.line}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28 }}>
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatar}
                width={48}
                height={48}
                alt=""
                style={{ borderRadius: 24 }}
              />
            ) : null}
            <span style={{ color: ogColors.text }}>{ext?.author.name ?? ""}</span>
            {ext ? (
              <span style={{ color: ogColors.muted }}>@{ext.author.handle}</span>
            ) : null}
            {ext && ext.downloadCount > 0 ? (
              <span style={{ color: ogColors.muted }}>
                · {formatCount(ext.downloadCount)} downloads
              </span>
            ) : null}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 28 }}>
            <VicinaeMark size={44} />
            <span style={{ color: ogColors.text, fontWeight: 600 }}>Vicinae</span>
            <span style={{ color: ogColors.muted }}>extension</span>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
