import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { getDisplayDomain } from "@/lib/site-url";

export const dynamic = "force-dynamic";

function cleanParam(value: string | null, maxLen: number, fallback: string): string {
  const cleaned = (value ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

function getBodyFontSize(len: number): number {
  if (len <= 60) return 76;
  if (len <= 115) return 64;
  if (len <= 170) return 54;
  return 46;
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const to = cleanParam(sp.get("to"), 40, "Someone I Still Think About");
  const body = cleanParam(
    sp.get("body"),
    220,
    "Some messages are better left in 2026."
  );
  const city = cleanParam(sp.get("city"), 32, "Somewhere Awake");
  const rawLikes = Number.parseInt(sp.get("likes") ?? "0", 10);
  const likes = Number.isFinite(rawLikes) ? Math.max(0, Math.min(rawLikes, 9999999)) : 0;

  const appDomain = getDisplayDomain();
  const fontSize = getBodyFontSize(body.length);

  return new ImageResponse(
    (
      <div
        style={{
          width: "1080px",
          height: "1920px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "96px 84px",
          backgroundColor: "#09090B",
          backgroundImage:
            "radial-gradient(circle at 50% 22%, rgba(99, 102, 241, 0.28) 0%, rgba(168, 85, 247, 0.12) 28%, rgba(9, 9, 11, 0) 62%), radial-gradient(circle at 80% 86%, rgba(244, 63, 94, 0.14) 0%, rgba(9, 9, 11, 0) 46%)",
          color: "#FAFAFA",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Micro-header */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "18px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "24px",
              fontWeight: 700,
              letterSpacing: "0.26em",
              textTransform: "uppercase",
              color: "#A5B4FC",
            }}
          >
            {`TEXT I'M NOT SENDING BEFORE 2027`}
          </div>
          <div
            style={{
              display: "flex",
              width: "96px",
              height: "2px",
              backgroundColor: "rgba(165, 180, 252, 0.35)",
            }}
          />
        </div>

        {/* Center story card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            padding: "88px 72px",
            borderRadius: "48px",
            backgroundColor: "rgba(255, 255, 255, 0.04)",
            border: "2px solid rgba(255, 255, 255, 0.12)",
          }}
        >
          {/* Recipient pill */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              alignSelf: "flex-start",
              padding: "14px 30px",
              borderRadius: "999px",
              backgroundColor: "rgba(99, 102, 241, 0.2)",
              border: "1.5px solid rgba(165, 180, 252, 0.38)",
              fontSize: "28px",
              fontWeight: 600,
              color: "#E0E7FF",
              marginBottom: "52px",
            }}
          >
            {`To: ${to}`}
          </div>

          {/* Message body */}
          <div
            style={{
              display: "flex",
              fontSize: `${fontSize}px`,
              lineHeight: 1.36,
              fontWeight: 500,
              letterSpacing: "-0.02em",
              color: "#FAFAFA",
            }}
          >
            {`\u201C${body}\u201D`}
          </div>

          {/* City stamp + felt count */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: "68px",
              paddingTop: "40px",
              borderTop: "1.5px solid rgba(255, 255, 255, 0.1)",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: "26px",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "rgba(250, 250, 250, 0.56)",
              }}
            >
              {city}
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "28px",
                fontWeight: 600,
                color: "#E0E7FF",
              }}
            >
              {`🫂 ${likes.toLocaleString()} ${likes === 1 ? "person" : "people"} felt this`}
            </div>
          </div>
        </div>

        {/* Bottom watermark */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "0 12px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "26px",
              fontWeight: 700,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "rgba(250, 250, 250, 0.52)",
            }}
          >
            UNSENT 2027
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "24px",
              color: "rgba(250, 250, 250, 0.42)",
            }}
          >
            {appDomain}
          </div>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1920,
      headers: {
        "Cache-Control": "public, max-age=3600, s-maxage=86400",
      },
    }
  );
}
