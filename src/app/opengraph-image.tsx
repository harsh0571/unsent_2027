import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Unsent 2027 — Texts We're Not Sending Before Midnight";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#09090B",
          borderTop: "6px solid #8B5CF6",
          color: "#FFFFFF",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Center-safe 560px focal column for WhatsApp 1:1 crop */}
        <div
          style={{
            width: "560px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
          }}
        >
          {/* Top pill */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "10px 22px",
              borderRadius: "999px",
              backgroundColor: "#18181B",
              border: "1px solid #27272A",
              fontSize: "20px",
              fontWeight: 700,
              letterSpacing: "0.08em",
              color: "#E4E4E7",
              marginBottom: "34px",
            }}
          >
            <div
              style={{
                display: "flex",
                width: "12px",
                height: "12px",
                borderRadius: "999px",
                backgroundColor: "#22C55E",
                marginRight: "12px",
              }}
            />
            <span>LIVE NYE • LOCKS IN 24H</span>
          </div>

          {/* Bold centered headline */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "52px",
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: "-0.01em",
              color: "#FFFFFF",
              marginBottom: "38px",
            }}
          >
            <div style={{ display: "flex", whiteSpace: "nowrap" }}>{`Texts we're not`}</div>
            <div style={{ display: "flex", whiteSpace: "nowrap" }}>{`sending before 2027.`}</div>
          </div>

          {/* Compact centered quote box */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              maxWidth: "520px",
              padding: "18px 22px",
              backgroundColor: "#111115",
              border: "1px solid #27272A",
              borderLeft: "4px solid #F59E0B",
              borderRadius: "10px",
              fontSize: "26px",
              fontWeight: 500,
              lineHeight: 1.32,
              color: "#E4E4E7",
              marginBottom: "40px",
            }}
          >
            {`"I hope 2027 is kinder to both of us."`}
          </div>

          {/* Centered footer line */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "22px",
              fontWeight: 600,
              color: "#A1A1AA",
            }}
          >
            {`UNSENT '27  •  Anonymous  •  Zero Login`}
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
