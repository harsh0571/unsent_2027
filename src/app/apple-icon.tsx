import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "180px",
          height: "180px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "38px",
          backgroundColor: "#09090B",
          backgroundImage:
            "radial-gradient(circle at 28% 22%, rgba(124, 58, 237, 0.5) 0%, rgba(9, 9, 11, 0) 62%), radial-gradient(circle at 78% 82%, rgba(245, 158, 11, 0.25) 0%, rgba(9, 9, 11, 0) 55%)",
          border: "4px solid #7C3AED",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: "76px",
            fontWeight: 800,
            letterSpacing: "-0.05em",
            lineHeight: 1,
            color: "#FFFFFF",
          }}
        >
          27
        </div>
        <div
          style={{
            display: "flex",
            fontSize: "14px",
            fontWeight: 700,
            letterSpacing: "0.22em",
            color: "#FCD34D",
            marginTop: "6px",
          }}
        >
          UNSENT
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
