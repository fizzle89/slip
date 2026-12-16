"use client";

import "@openuidev/react-ui/styles/index.css";
import { Renderer } from "@openuidev/react-lang";
import { library, ThemeProvider } from "@openuidev/intelligent-ui-library";
import { GOLDENS } from "@/lib/goldens";
import { lightTheme } from "@/lib/theme";

export default function Preview() {
  return (
    <ThemeProvider mode="light" lightTheme={lightTheme}>
      <div style={{ background: "#f6f6f4", minHeight: "100vh", padding: 24, fontFamily: "ui-sans-serif, system-ui" }}>
        {GOLDENS.map((g) => (
          <div key={g.id} style={{ maxWidth: 720, margin: "0 auto 40px", background: "#fff", borderRadius: 16, padding: 20, boxShadow: "0 1px 2px rgba(0,0,0,.06)" }}>
            <div style={{ fontSize: 11, letterSpacing: ".08em", textTransform: "uppercase", color: "#8a8a85", marginBottom: 14 }}>{g.label}</div>
            <Renderer response={g.lang} library={library} isStreaming={false} />
          </div>
        ))}
      </div>
    </ThemeProvider>
  );
}
