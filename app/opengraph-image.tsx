import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "SchoolPortal — Unified Multi-School Management Platform";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #182317 0%, #161c1b 60%, #0d1110 100%)",
          padding: "64px 72px",
          color: "#ffffff",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Top Row: School Icon Badge + Name */}
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "64px",
              height: "64px",
              borderRadius: "16px",
              background: "linear-gradient(135deg, #214A1E 0%, #90B96D 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "34px",
              fontWeight: 900,
            }}
          >
            S
          </div>
          <div style={{ fontSize: "30px", fontWeight: 800, letterSpacing: "-0.02em" }}>
            SchoolPortal
          </div>
        </div>

        {/* Center Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "920px" }}>
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              padding: "8px 18px",
              borderRadius: "999px",
              background: "#214A1E",
              fontSize: "18px",
              fontWeight: 700,
            }}
          >
            Unified Multi-School Management Platform
          </div>
          <div
            style={{
              fontSize: "64px",
              fontWeight: 900,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            Smart School, Deeper &amp; More Organized.
          </div>
          <div style={{ fontSize: "24px", color: "rgba(255,255,255,0.72)", lineHeight: 1.4 }}>
            Verified institution directory, online admissions, attendance, examinations, fee
            management, and guardian access under one secure platform.
          </div>
        </div>

        {/* Footer Bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.14)",
            paddingTop: "24px",
            fontSize: "18px",
            color: "rgba(255,255,255,0.58)",
          }}
        >
          <div>Isolated Accounts • Zero Student PII Publicly • Verified Directory</div>
          <div style={{ color: "#90B96D", fontWeight: 700 }}>Asia/Dhaka • BDT</div>
        </div>
      </div>
    ),
    size
  );
}
