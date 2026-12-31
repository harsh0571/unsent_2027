import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "32px",
          height: "32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "8px",
          backgroundColor: "#09090B",
          backgroundImage:
            "radial-gradient(circle at 30% 25%, rgba(124, 58, 237, 0.45) 0%, rgba(9, 9, 11, 1) 75%)",
          border: "1.5px solid #7C3AED",
          color: "#FCD34D",
          fontSize: "15px",
          fontWeight: 800,
          letterSpacing: "-0.04em",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        27
      </div>
    ),
    {
      ...size,
    }
  );
}
