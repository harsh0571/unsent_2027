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
          justifyContent: "space-between",
          padding: "52px 64px",
          backgroundColor: "#07070A",
          backgroundImage:
            "radial-gradient(circle at 18% 18%, rgba(124, 58, 237, 0.30) 0%, rgba(7, 7, 10, 0) 38%), radial-gradient(circle at 86% 82%, rgba(245, 158, 11, 0.22) 0%, rgba(7, 7, 10, 0) 36%)",
          color: "#FAFAFA",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Top live pill */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 22px",
              borderRadius: "999px",
              backgroundColor: "rgba(255, 255, 255, 0.06)",
              border: "1.5px solid rgba(167, 139, 250, 0.35)",
              fontSize: "17px",
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: "#E9D5FF",
            }}
          >
            <div
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "999px",
                backgroundColor: "#34D399",
                marginRight: "12px",
              }}
            />
            <span>LIVE NYE FEED • LOCKS IN 24 HOURS</span>
          </div>
        </div>

        {/* Main headline + floating preview bubble */}
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: "580px",
              paddingRight: "28px",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: "62px",
                fontWeight: 800,
                lineHeight: 1.06,
                letterSpacing: "-0.03em",
                color: "#FFFFFF",
              }}
            >
              Texts we&apos;re not sending before 2027.
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: "468px",
              padding: "32px 34px",
              borderRadius: "28px",
              backgroundColor: "rgba(255, 255, 255, 0.055)",
              border: "1.5px solid rgba(255, 255, 255, 0.14)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                fontSize: "17px",
                fontWeight: 600,
                color: "#C4B5FD",
                marginBottom: "18px",
              }}
            >
              To: Someone I never texted back
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "30px",
                fontWeight: 500,
                lineHeight: 1.32,
                color: "#F8FAFC",
              }}
            >
              &ldquo;I hope 2027 is kinder to both of us.&rdquo;
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: "24px",
                paddingTop: "16px",
                borderTop: "1px solid rgba(255, 255, 255, 0.1)",
                fontSize: "15px",
                color: "rgba(250, 250, 250, 0.55)",
              }}
            >
              <span>Draft — Not Sent</span>
              <span style={{ color: "#FCD34D" }}>Mumbai • 2m ago</span>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
            paddingTop: "20px",
            borderTop: "1px solid rgba(255, 255, 255, 0.1)",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "22px",
              fontWeight: 800,
              letterSpacing: "0.2em",
              color: "#FFFFFF",
            }}
          >
            UNSENT &apos;27
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "19px",
              fontWeight: 500,
              color: "rgba(250, 250, 250, 0.65)",
            }}
          >
            Anonymous • Zero Login • Tap to Read
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
