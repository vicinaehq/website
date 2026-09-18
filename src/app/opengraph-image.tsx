import { ImageResponse } from "next/og";
import { siteConfig } from "@/data/landing";
import {
  OG_SIZE,
  VicinaeMark,
  loadOgFonts,
  ogBackground,
  ogColors,
} from "@/lib/og";

export const alt = `${siteConfig.name} - ${siteConfig.tagline}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const fonts = await loadOgFonts();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          ...ogBackground,
          fontFamily: "Outfit",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 64 }}>
          <VicinaeMark size={220} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                fontSize: 112,
                fontWeight: 600,
                letterSpacing: -3,
                lineHeight: 1,
                color: ogColors.text,
              }}
            >
              {siteConfig.name}
            </div>
            <div
              style={{
                marginTop: 18,
                fontSize: 40,
                fontWeight: 400,
                color: ogColors.sand,
              }}
            >
              {siteConfig.tagline}
            </div>
            <div
              style={{
                marginTop: 28,
                fontSize: 26,
                fontWeight: 400,
                color: ogColors.muted,
                letterSpacing: 1,
              }}
            >
              Linux · macOS · Windows
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
