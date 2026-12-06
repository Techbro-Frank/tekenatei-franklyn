import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { profile } from "@/lib/content/profile";

/** The preview card shown when the site is shared (LinkedIn, WhatsApp, X, Slack…). */
export const alt = `${profile.name}, The Digital Leader`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const NAVY = "#0a1424";
const GOLD = "#c9a44c";
const TEXT = "#e9edf3";
const MUTED = "#9aa8bc";

export default async function OpengraphImage() {
  const portrait = await readFile(join(process.cwd(), "public/images/portrait/og.jpg"));
  const portraitSrc = `data:image/jpeg;base64,${portrait.toString("base64")}`;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: NAVY, color: TEXT }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 64px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                width: 64,
                height: 64,
                border: `2px solid ${GOLD}`,
                borderRadius: 10,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: GOLD,
                fontSize: 28,
                fontWeight: 700,
              }}
            >
              TF
            </div>
            <div style={{ display: "flex", color: GOLD, fontSize: 22, letterSpacing: 6, fontWeight: 600 }}>THE DIGITAL LEADER</div>
          </div>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 700, marginTop: 36, lineHeight: 1.05 }}>{profile.name}</div>
          <div style={{ display: "flex", fontSize: 30, color: MUTED, marginTop: 20, lineHeight: 1.35, maxWidth: 640 }}>
            {profile.tagline}
          </div>
          <div style={{ display: "flex", marginTop: 40, color: GOLD, fontSize: 24, letterSpacing: 1 }}>
            Lead Product Manager · Business Developer · Software Engineer
          </div>
        </div>
        <div style={{ display: "flex", width: 420, height: "100%", position: "relative" }}>
          <img src={portraitSrc} alt="" width={420} height={630} style={{ objectFit: "cover", width: 420, height: 630 }} />
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 140, display: "flex", backgroundImage: `linear-gradient(90deg, ${NAVY}, transparent)` }} />
        </div>
      </div>
    ),
    size
  );
}
