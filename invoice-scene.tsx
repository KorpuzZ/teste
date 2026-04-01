"use client"

import { useEffect, useState } from "react"
import InvoiceScene from "@/components/invoice-scene"

export default function Page() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 200)
    return () => clearTimeout(t)
  }, [])

  return (
    <main
      className="min-h-screen w-full flex items-center justify-center overflow-hidden relative"
      style={{ background: "var(--scene-bg)" }}
    >
      {/* Radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 70% 55% at 50% 50%, oklch(0.63 0.22 32 / 0.10) 0%, transparent 70%)",
        }}
      />

      {/* Subtle dot grid */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(circle, oklch(0.96 0 0 / 0.06) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      <div className="relative z-10 w-full overflow-y-auto py-8">
        <InvoiceScene ready={ready} />
      </div>
    </main>
  )
}
