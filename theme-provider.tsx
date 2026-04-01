"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import Image from "next/image"

// ─── Spring physics hook ──────────────────────────────────────────────────────
function useSpring(target: number, tension = 180, friction = 22) {
  const [value, setValue] = useState(target)
  const velRef = useRef(0)
  const valRef = useRef(target)
  const rafRef = useRef<number | null>(null)
  const prevTarget = useRef(target)

  useEffect(() => {
    if (target === prevTarget.current) return
    prevTarget.current = target

    const tick = () => {
      const force = (target - valRef.current) * (tension / 1000)
      velRef.current = (velRef.current + force) * (1 - friction / 1000)
      valRef.current += velRef.current
      setValue(valRef.current)
      if (Math.abs(target - valRef.current) > 0.01 || Math.abs(velRef.current) > 0.01) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        valRef.current = target
        setValue(target)
      }
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [target, tension, friction])

  return value
}

// ─── Slot-machine digit roller ────────────────────────────────────────────────
function DigitRoller({ digit, delay = 0 }: { digit: string; delay?: number }) {
  const [active, setActive] = useState(false)
  const [displayed, setDisplayed] = useState("0")

  useEffect(() => {
    setActive(false)
    setDisplayed("0")
    const t = setTimeout(() => {
      setActive(true)
      setDisplayed(digit)
    }, delay + 80)
    return () => clearTimeout(t)
  }, [digit, delay])

  if (digit === "," || digit === "." || digit === " " || digit === "€") {
    return <span className="tabular-nums">{digit}</span>
  }

  return (
    <span
      className="inline-block overflow-hidden tabular-nums"
      style={{ height: "1.2em", lineHeight: "1.2em", verticalAlign: "bottom" }}
    >
      <span
        style={{
          display: "block",
          transform: active ? "translateY(0)" : "translateY(100%)",
          transition: active
            ? `transform 0.55s cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`
            : "none",
        }}
      >
        {displayed}
      </span>
    </span>
  )
}

function SlotNumber({ value, start }: { value: string; start: boolean }) {
  if (!start) return <span className="tabular-nums opacity-0">—</span>
  return (
    <span className="tabular-nums">
      {value.split("").map((ch, i) => (
        <DigitRoller key={`${ch}-${i}-${value}`} digit={ch} delay={i * 45} />
      ))}
    </span>
  )
}

// ─── Typewriter hook ──────────────────────────────────────────────────────────
function useTypewriter(text: string, speed: number, start: boolean) {
  const [displayed, setDisplayed] = useState("")
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!start) return
    setDisplayed("")
    setDone(false)
    let i = 0
    const interval = setInterval(() => {
      i++
      setDisplayed(text.slice(0, i))
      if (i >= text.length) {
        clearInterval(interval)
        setDone(true)
      }
    }, speed)
    return () => clearInterval(interval)
  }, [text, speed, start])

  return { displayed, done }
}

// ─── Particle canvas ──────────────────────────────────────────────────────────
function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let animId: number
    const particles: {
      x: number; y: number; vx: number; vy: number
      size: number; opacity: number; life: number; maxLife: number; hue: number
    }[] = []

    const resize = () => {
      canvas.width = canvas.offsetWidth
      canvas.height = canvas.offsetHeight
    }
    resize()
    window.addEventListener("resize", resize)

    const spawn = () => {
      const count = Math.floor(Math.random() * 2) + 1
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: canvas.height + 10,
          vx: (Math.random() - 0.5) * 0.6,
          vy: -(Math.random() * 1.2 + 0.4),
          size: Math.random() * 2.5 + 0.5,
          opacity: Math.random() * 0.5 + 0.2,
          life: 0,
          maxLife: Math.random() * 180 + 100,
          hue: Math.random() * 30 + 5,
        })
      }
    }

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      spawn()
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.x += p.vx
        p.y += p.vy
        p.vy -= 0.004
        p.life++
        const progress = p.life / p.maxLife
        const alpha = p.opacity * (1 - progress)
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * (1 - progress * 0.5), 0, Math.PI * 2)
        ctx.fillStyle = `hsla(${p.hue}, 95%, 55%, ${alpha})`
        ctx.fill()
        if (p.life >= p.maxLife) particles.splice(i, 1)
      }
      animId = requestAnimationFrame(draw)
    }
    draw()
    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener("resize", resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ opacity: 0.55 }}
    />
  )
}

// ─── Confetti cannon canvas ───────────────────────────────────────────────────
function ConfettiCanvas({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const firedRef = useRef(false)

  useEffect(() => {
    if (!active || firedRef.current) return
    firedRef.current = true
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const COLORS = ["#ff4500","#ff8c00","#ffd700","#ff1493","#00bfff","#7fff00","#ff6347","#fff"]
    const pieces: {
      x: number; y: number; vx: number; vy: number
      size: number; color: string; rotation: number; rotV: number; life: number
    }[] = []

    // Spawn burst from center
    for (let i = 0; i < 220; i++) {
      const angle = (Math.random() * Math.PI * 2)
      const speed = Math.random() * 18 + 6
      pieces.push({
        x: canvas.width / 2,
        y: canvas.height / 2,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 12,
        size: Math.random() * 10 + 5,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: Math.random() * 360,
        rotV: (Math.random() - 0.5) * 12,
        life: 1,
      })
    }

    let animId: number
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      let alive = false
      for (const p of pieces) {
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.55 // gravity
        p.vx *= 0.98
        p.rotation += p.rotV
        p.life -= 0.012
        if (p.life <= 0) continue
        alive = true
        ctx.save()
        ctx.globalAlpha = Math.max(0, p.life)
        ctx.translate(p.x, p.y)
        ctx.rotate((p.rotation * Math.PI) / 180)
        ctx.fillStyle = p.color
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
        ctx.restore()
      }
      if (alive) animId = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(animId)
  }, [active])

  if (!active) return null
  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 9999 }}
    />
  )
}

// ─── Gift explosion overlay ───────────────────────────────────────────────────
function GiftExplosion({ active }: { active: boolean }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!active) return
    const t = setTimeout(() => setOpen(true), 400)
    return () => clearTimeout(t)
  }, [active])

  if (!active) return null
  return (
    <div
      className="fixed inset-0 flex items-center justify-center pointer-events-none"
      style={{ zIndex: 200 }}
    >
      <div
        style={{
          fontSize: "clamp(80px, 15vw, 150px)",
          transform: active ? (open ? "scale(1.4) rotate(20deg)" : "scale(0.2) rotate(-30deg)") : "scale(0)",
          opacity: active ? 1 : 0,
          transition: "transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.4s ease",
          filter: "drop-shadow(0 0 40px rgba(255,100,0,0.8))",
          userSelect: "none",
        }}
      >
        {open ? "🎁" : "📦"}
      </div>
    </div>
  )
}

// ─── Scanline sweep component ─────────────────────────────────────────────────
function ScanlineSweep({ active }: { active: boolean }) {
  return (
    <div
      className="absolute inset-0 pointer-events-none overflow-hidden rounded-[1.25rem]"
      style={{ zIndex: 10 }}
    >
      <div
        style={{
          position: "absolute",
          left: 0, right: 0,
          height: "3px",
          background: "linear-gradient(90deg, transparent 0%, oklch(0.63 0.22 32 / 0.9) 30%, oklch(0.9 0.12 40 / 1) 50%, oklch(0.63 0.22 32 / 0.9) 70%, transparent 100%)",
          boxShadow: "0 0 24px 8px oklch(0.63 0.22 32 / 0.5)",
          top: active ? "110%" : "-4px",
          transition: active ? "top 1.1s cubic-bezier(0.4, 0, 0.2, 1)" : "none",
        }}
      />
    </div>
  )
}

// ─── Animated SVG signature ───────────────────────────────────────────────────
function AnimatedSignature({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 200 50" className="w-32 h-8" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
      style={{ color: "var(--primary)", opacity: active ? 1 : 0, transition: "opacity 0.4s ease" }}
    >
      <path d="M10 40 C10 20 20 10 35 18 C50 26 45 38 38 35 C30 32 28 22 38 18 C48 14 58 28 55 35"
        strokeDasharray="120" strokeDashoffset={active ? "0" : "120"}
        style={{ transition: active ? "stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1) 0.2s" : "none" }} />
      <path d="M58 35 L72 18 M65 26 L78 26 M82 18 L82 38 C82 38 82 42 86 40"
        strokeDasharray="80" strokeDashoffset={active ? "0" : "80"}
        style={{ transition: active ? "stroke-dashoffset 0.9s cubic-bezier(0.4,0,0.2,1) 0.9s" : "none" }} />
      <path d="M92 28 C92 22 98 18 104 22 C110 26 108 38 100 38 C94 38 92 32 96 28"
        strokeDasharray="60" strokeDashoffset={active ? "0" : "60"}
        style={{ transition: active ? "stroke-dashoffset 0.8s cubic-bezier(0.4,0,0.2,1) 1.5s" : "none" }} />
      <path d="M116 18 L116 38 M112 28 C112 28 120 20 126 28 C132 36 124 40 116 35"
        strokeDasharray="70" strokeDashoffset={active ? "0" : "70"}
        style={{ transition: active ? "stroke-dashoffset 0.8s cubic-bezier(0.4,0,0.2,1) 2s" : "none" }} />
      <path d="M134 18 C140 28 148 22 152 18 M134 38 C140 28 148 34 152 38"
        strokeDasharray="60" strokeDashoffset={active ? "0" : "60"}
        style={{ transition: active ? "stroke-dashoffset 0.8s cubic-bezier(0.4,0,0.2,1) 2.5s" : "none" }} />
      <path d="M8 46 Q90 42 180 46" strokeDasharray="200" strokeDashoffset={active ? "0" : "200"}
        strokeWidth="1" style={{ opacity: 0.4, transition: active ? "stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1) 3s" : "none" }} />
    </svg>
  )
}

// ─── 3D tilt card wrapper ─────────────────────────────────────────────────────
function TiltCard({ children, visible }: { children: React.ReactNode; visible: boolean }) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [tiltX, setTiltX] = useState(0)
  const [tiltY, setTiltY] = useState(0)
  const [glowX, setGlowX] = useState(50)
  const [glowY, setGlowY] = useState(50)
  const rafRef = useRef<number | null>(null)
  const targetX = useRef(0)
  const targetY = useRef(0)
  const currentX = useRef(0)
  const currentY = useRef(0)
  const springX = useSpring(tiltX, 120, 18)
  const springY = useSpring(tiltY, 120, 18)

  const handleMouseMove = useCallback((e: MouseEvent) => {
    const card = cardRef.current
    if (!card) return
    const rect = card.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const dx = (e.clientX - cx) / (rect.width / 2)
    const dy = (e.clientY - cy) / (rect.height / 2)
    targetX.current = dy * 8
    targetY.current = -dx * 8
    setGlowX(((e.clientX - rect.left) / rect.width) * 100)
    setGlowY(((e.clientY - rect.top) / rect.height) * 100)
    if (!rafRef.current) {
      const animate = () => {
        currentX.current += (targetX.current - currentX.current) * 0.12
        currentY.current += (targetY.current - currentY.current) * 0.12
        setTiltX(currentX.current)
        setTiltY(currentY.current)
        if (Math.abs(targetX.current - currentX.current) > 0.05) {
          rafRef.current = requestAnimationFrame(animate)
        } else { rafRef.current = null }
      }
      rafRef.current = requestAnimationFrame(animate)
    }
  }, [])

  const handleMouseLeave = useCallback(() => {
    targetX.current = 0; targetY.current = 0
    setGlowX(50); setGlowY(50)
    const animate = () => {
      currentX.current += (0 - currentX.current) * 0.1
      currentY.current += (0 - currentY.current) * 0.1
      setTiltX(currentX.current); setTiltY(currentY.current)
      if (Math.abs(currentX.current) > 0.05 || Math.abs(currentY.current) > 0.05) {
        rafRef.current = requestAnimationFrame(animate)
      } else {
        currentX.current = 0; currentY.current = 0
        setTiltX(0); setTiltY(0); rafRef.current = null
      }
    }
    rafRef.current = requestAnimationFrame(animate)
  }, [])

  useEffect(() => {
    const card = cardRef.current
    if (!card || !visible) return
    card.addEventListener("mousemove", handleMouseMove)
    card.addEventListener("mouseleave", handleMouseLeave)
    return () => {
      card.removeEventListener("mousemove", handleMouseMove)
      card.removeEventListener("mouseleave", handleMouseLeave)
    }
  }, [visible, handleMouseMove, handleMouseLeave])

  return (
    <div
      ref={cardRef}
      style={{
        transform: `perspective(1000px) rotateX(${springX}deg) rotateY(${springY}deg)`,
        transformStyle: "preserve-3d",
        transition: "box-shadow 0.3s ease",
        boxShadow: `0 40px 120px oklch(0.63 0.22 32 / 0.30), 0 8px 40px oklch(0 0 0 / 0.7), 0 0 0 1px oklch(0.63 0.22 32 / 0.15) inset`,
        borderRadius: "1.25rem",
        background: "var(--card)",
        position: "relative",
        willChange: "transform",
      }}
    >
      <div className="absolute inset-0 pointer-events-none rounded-[1.25rem] overflow-hidden" style={{ zIndex: 20 }}>
        <div style={{
          position: "absolute", width: "60%", height: "60%", borderRadius: "50%",
          background: `radial-gradient(circle, oklch(1 0 0 / 0.06) 0%, transparent 70%)`,
          left: `${glowX - 30}%`, top: `${glowY - 30}%`,
          transition: "left 0.05s, top 0.05s", pointerEvents: "none",
        }} />
      </div>
      {children}
    </div>
  )
}

// ─── Stagger reveal hook ──────────────────────────────────────────────────────
function useStaggerReveal(active: boolean, count: number, baseDelay = 0, step = 100) {
  const [visibles, setVisibles] = useState<boolean[]>(Array(count).fill(false))

  useEffect(() => {
    if (!active) {
      setVisibles(Array(count).fill(false))
      return
    }
    const timers = Array.from({ length: count }, (_, i) =>
      setTimeout(() => {
        setVisibles((prev) => { const next = [...prev]; next[i] = true; return next })
      }, baseDelay + i * step)
    )
    return () => timers.forEach(clearTimeout)
  }, [active, count, baseDelay, step])

  return visibles
}

// ─── Countdown button ─────────────────────────────────────────────────────────
function DiscountCountdown({ onComplete }: { onComplete: () => void }) {
  const [seconds, setSeconds] = useState(5)
  const [started, setStarted] = useState(false)
  const [loading, setLoading] = useState(false)
  const doneRef = useRef(false)

  const handleClick = () => {
    if (started || loading) return
    setStarted(true)
  }

  useEffect(() => {
    if (!started) return
    if (seconds <= 0) {
      if (!doneRef.current) {
        doneRef.current = true
        setLoading(true)
        setTimeout(() => onComplete(), 600)
      }
      return
    }
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [started, seconds, onComplete])

  const progress = started ? ((5 - seconds) / 5) * 100 : 0

  return (
    <div className="mt-8 flex flex-col items-center gap-4">
      {/* Pulsing attention badge */}
      {!started && (
        <div
          className="text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full"
          style={{
            background: "oklch(0.63 0.22 32 / 0.15)",
            color: "oklch(0.85 0.15 32)",
            border: "1px solid oklch(0.63 0.22 32 / 0.3)",
            animation: "pulse-badge 1.8s ease-in-out infinite",
          }}
        >
          Oferta por tempo limitado
        </div>
      )}

      <button
        onClick={handleClick}
        disabled={started}
        className="relative flex items-center gap-3 px-8 py-4 rounded-2xl font-bold text-lg overflow-hidden transition-all duration-200"
        style={{
          background: started
            ? "oklch(0.5 0.15 32)"
            : "linear-gradient(135deg, oklch(0.70 0.22 32) 0%, oklch(0.55 0.22 25) 100%)",
          color: "white",
          boxShadow: started
            ? "none"
            : "0 8px 32px oklch(0.63 0.22 32 / 0.5), 0 2px 8px oklch(0 0 0 / 0.4)",
          transform: started ? "scale(0.98)" : "scale(1)",
          border: "none",
          cursor: started ? "default" : "pointer",
          minWidth: "260px",
          fontFamily: "var(--font-heading)",
          animation: started ? "none" : "wiggle 2s ease-in-out infinite",
        }}
      >
        {/* Progress fill */}
        {started && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: "oklch(0.63 0.22 32)",
              width: `${progress}%`,
              transition: "width 0.95s linear",
              borderRadius: "inherit",
            }}
          />
        )}

        <span className="relative flex items-center gap-3" style={{ zIndex: 1 }}>
          {loading ? (
            <>
              <svg className="animate-spin" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10" strokeOpacity="0.25" /><path d="M12 2 A10 10 0 0 1 22 12" /></svg>
              A aplicar desconto...
            </>
          ) : started ? (
            <>
              <span style={{ fontSize: "1.5rem", lineHeight: 1 }}>⏳</span>
              Desconto em {seconds}s...
            </>
          ) : (
            <>
              <span style={{ fontSize: "1.5rem", lineHeight: 1 }}>🔥</span>
              CLICA AQUI PARA DESCONTO
            </>
          )}
        </span>
      </button>

      {started && !loading && (
        <div className="w-64 h-2 rounded-full overflow-hidden" style={{ background: "oklch(0.2 0 0)" }}>
          <div
            className="h-full rounded-full"
            style={{
              width: `${progress}%`,
              background: "linear-gradient(90deg, oklch(0.63 0.22 32), oklch(0.75 0.18 40))",
              transition: "width 0.95s linear",
              boxShadow: "0 0 8px oklch(0.63 0.22 32 / 0.8)",
            }}
          />
        </div>
      )}
    </div>
  )
}

// ─── Prank modal ──────────────────────────────────────────────────────────────
function PrankModal({ visible, onConfirm }: { visible: boolean; onConfirm: () => void }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (!visible) return
    const t = setTimeout(() => setShow(true), 100)
    return () => clearTimeout(t)
  }, [visible])

  return (
    <div
      className="fixed inset-0 flex items-center justify-center"
      style={{
        zIndex: 500,
        background: "oklch(0 0 0 / 0.75)",
        backdropFilter: "blur(8px)",
        opacity: show ? 1 : 0,
        transition: "opacity 0.4s ease",
        pointerEvents: visible ? "auto" : "none",
      }}
    >
      <div
        style={{
          background: "var(--card)",
          borderRadius: "1.5rem",
          padding: "2.5rem",
          maxWidth: "420px",
          width: "90%",
          textAlign: "center",
          boxShadow: "0 40px 80px oklch(0 0 0 / 0.6), 0 0 0 1px oklch(0.63 0.22 32 / 0.2)",
          transform: show ? "scale(1) translateY(0)" : "scale(0.85) translateY(30px)",
          transition: "transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)",
        }}
      >
        <div style={{ fontSize: "4rem", lineHeight: 1, marginBottom: "1rem" }}>😂</div>
        <h2
          className="text-2xl font-bold mb-3"
          style={{ color: "var(--primary)", fontFamily: "var(--font-heading)" }}
        >
          Haha, enganei-te!
        </h2>
        <p className="text-base mb-6 leading-relaxed" style={{ color: "var(--card-foreground)" }}>
          Isto era uma <strong>prank do Dia das Mentiras</strong>. 🎉<br />
          Aqui tens a fatura verdadeira!
        </p>
        <button
          onClick={onConfirm}
          className="px-8 py-3 rounded-xl font-bold text-base transition-all duration-200 hover:scale-105 active:scale-95"
          style={{
            background: "var(--primary)",
            color: "white",
            border: "none",
            cursor: "pointer",
            fontFamily: "var(--font-heading)",
            boxShadow: "0 4px 20px oklch(0.63 0.22 32 / 0.5)",
          }}
        >
          OK, ver fatura real
        </button>
      </div>
    </div>
  )
}

// ─── Invoice data ─────────────────────────────────────────────────────────────
const FAKE_ITEMS = [
  { product: "Desenvolvimento Web", qty: 4, unitPrice: 2000, total: 8000 },
  { product: "Design de Interface", qty: 2, unitPrice: 3000, total: 6000 },
]
const REAL_ITEMS = [
  { product: "Desenvolvimento Web", qty: 1, unitPrice: 200, total: 200 },
]

function formatPT(n: number) {
  return n.toLocaleString("pt-PT", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €"
}

// ─── Invoice card content ─────────────────────────────────────────────────────
function InvoiceCard({
  items,
  phase,
  isFake,
  scanActive,
  slotStart,
  sigActive,
}: {
  items: typeof FAKE_ITEMS
  phase: number
  isFake: boolean
  scanActive: boolean
  slotStart: boolean
  sigActive: boolean
}) {
  const subtotal = items.reduce((s, i) => s + i.total, 0)
  const iva = 0
  const total = subtotal

  const { displayed: invoiceNum, done: numDone } = useTypewriter("FT-2026-017", 60, phase >= 3)
  const rowVisibles = useStaggerReveal(phase >= 3, items.length, 400, 160)

  return (
    <>
      <ScanlineSweep active={scanActive} />

      <div className="p-8 md:p-10 relative" style={{ zIndex: 1 }}>
        {/* HEADER */}
        <div
          className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6 mb-8"
          style={{
            opacity: phase >= 3 ? 1 : 0,
            transform: phase >= 3 ? "translateY(0)" : "translateY(20px)",
            transition: "opacity 0.6s ease 0ms, transform 0.6s cubic-bezier(0.22,1,0.36,1) 0ms",
          }}
        >
          <div className="flex flex-col gap-2">
            <Image
              src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/cubix-logo-wVNfx6z49iRbkeIMuTRVTnXNa9LEZu.png"
              alt="Cubix" width={130} height={52}
              className="object-contain" style={{ objectPosition: "left center" }}
            />
            <div className="mt-1 space-y-0.5">
              <p className="text-sm font-semibold" style={{ color: "var(--card-foreground)", fontFamily: "var(--font-heading)" }}>Cubix One</p>
              <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>NIF: 270541497</p>
              <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>965 576 916</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span
              className="text-[10px] font-bold uppercase tracking-[0.2em] px-3 py-1 rounded-full"
              style={{
                background: isFake ? "oklch(0.96 0.04 32)" : "var(--accent)",
                color: "var(--primary)",
                fontFamily: "var(--font-heading)",
              }}
            >
              Fatura
            </span>
            <div
              className="text-2xl font-bold flex items-center gap-1"
              style={{ color: "var(--primary)", fontFamily: "var(--font-heading)", minHeight: "2rem" }}
            >
              {invoiceNum}
              {!numDone && phase >= 3 && (
                <span style={{
                  display: "inline-block", width: "2px", height: "1.1em",
                  background: "var(--primary)", verticalAlign: "middle",
                  animation: "blink 0.7s step-end infinite",
                }} />
              )}
            </div>
          </div>
        </div>

        {/* DIVIDER */}
        <div style={{
          height: "1px",
          background: isFake
            ? "linear-gradient(90deg, oklch(0.63 0.22 32) 0%, oklch(0.85 0.15 32) 50%, transparent 100%)"
            : "linear-gradient(90deg, var(--primary) 0%, transparent 60%)",
          opacity: phase >= 3 ? 1 : 0,
          transform: phase >= 3 ? "scaleX(1)" : "scaleX(0)",
          transformOrigin: "left",
          transition: "opacity 0.6s ease 100ms, transform 0.8s cubic-bezier(0.22,1,0.36,1) 100ms",
          marginBottom: "2rem",
        }} />

        {/* CLIENT + DATES */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-8"
          style={{
            opacity: phase >= 3 ? 1 : 0,
            transform: phase >= 3 ? "translateY(0)" : "translateY(16px)",
            transition: "opacity 0.6s ease 150ms, transform 0.6s cubic-bezier(0.22,1,0.36,1) 150ms",
          }}
        >
          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] mb-2" style={{ color: "var(--primary)" }}>Faturado a</p>
            <p className="text-base font-semibold" style={{ color: "var(--card-foreground)", fontFamily: "var(--font-heading)" }}>Bruno Vicente</p>
            <p className="text-sm" style={{ color: "var(--muted-foreground)" }}>NIF: 218967268</p>
            <p className="text-sm" style={{ color: "var(--muted-foreground)" }}>938 356 688</p>
          </div>
          <div className="space-y-2 sm:text-right">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] mb-2" style={{ color: "var(--primary)" }}>Detalhes</p>
            <InfoRow label="Emissão" value="01/04/2026" />
            <InfoRow label="Vencimento" value="01/04/2026" />
            <InfoRow label="Estado">
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{ background: "oklch(0.85 0.1 140)", color: "oklch(0.3 0.1 140)" }}>
                Pendente
              </span>
            </InfoRow>
          </div>
        </div>

        {/* LINE ITEMS TABLE */}
        <div
          className="rounded-xl overflow-hidden mb-8"
          style={{
            border: "1px solid var(--border)",
            opacity: phase >= 3 ? 1 : 0,
            transition: "opacity 0.5s ease 250ms",
          }}
        >
          <div
            className="grid grid-cols-12 px-4 py-3 text-[10px] font-bold uppercase tracking-[0.16em]"
            style={{
              background: isFake ? "oklch(0.96 0.04 32)" : "var(--accent)",
              color: "var(--primary)", fontFamily: "var(--font-heading)",
            }}
          >
            <span className="col-span-5">Serviço</span>
            <span className="col-span-3 text-right">Qtd.</span>
            <span className="col-span-2 text-right">Unit.</span>
            <span className="col-span-2 text-right">Total</span>
          </div>

          {items.map((item, i) => (
            <div
              key={i}
              className="grid grid-cols-12 px-4 py-3.5 items-start text-sm"
              style={{
                borderTop: "1px solid var(--border)",
                opacity: rowVisibles[i] ? 1 : 0,
                transform: rowVisibles[i] ? "translateX(0)" : "translateX(-24px)",
                transition: "opacity 0.5s ease, transform 0.5s cubic-bezier(0.22,1,0.36,1)",
                background: i % 2 === 1 ? "oklch(0.98 0 0)" : "transparent",
              }}
            >
              <div className="col-span-5">
                <p className="font-medium" style={{ color: "var(--card-foreground)" }}>{item.product}</p>
              </div>
              <span className="col-span-3 text-right" style={{ color: "var(--muted-foreground)" }}>{item.qty}</span>
              <span className="col-span-2 text-right" style={{ color: "var(--muted-foreground)" }}>{item.unitPrice} €</span>
              <span className="col-span-2 text-right font-semibold" style={{ color: "var(--card-foreground)" }}>
                {formatPT(item.total)}
              </span>
            </div>
          ))}
        </div>

        {/* TOTALS */}
        <div
          className="flex flex-col items-end gap-3 mb-8"
          style={{
            opacity: slotStart ? 1 : 0,
            transform: slotStart ? "translateY(0)" : "translateY(10px)",
            transition: "opacity 0.5s ease, transform 0.5s cubic-bezier(0.22,1,0.36,1)",
          }}
        >
          <div className="w-full max-w-xs space-y-2">
            <div className="flex justify-between text-sm px-1">
              <span style={{ color: "var(--muted-foreground)" }}>Subtotal</span>
              <SlotNumber value={formatPT(subtotal)} start={slotStart} />
            </div>
            <div className="flex justify-between text-sm px-1">
              <span style={{ color: "var(--muted-foreground)" }}>IVA (0%)</span>
              <SlotNumber value={formatPT(iva)} start={slotStart} />
            </div>
            <div className="h-px w-full" style={{ background: "var(--border)" }} />
            <div
              className="flex justify-between items-center px-4 py-3 rounded-xl"
              style={{ background: isFake ? "oklch(0.55 0.22 25)" : "var(--primary)" }}
            >
              <span className="font-bold text-base" style={{ color: "white", fontFamily: "var(--font-heading)" }}>Total</span>
              <span className="font-bold text-xl" style={{ color: "white", fontFamily: "var(--font-heading)" }}>
                <SlotNumber value={formatPT(total)} start={slotStart} />
              </span>
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div
          className="pt-6 flex items-center justify-between"
          style={{
            borderTop: "1px solid var(--border)",
            opacity: sigActive ? 1 : 0,
            transition: "opacity 0.6s ease",
          }}
        >
          <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>
            Obrigado pela sua confiança — Cubix One © 2026
          </p>
          <AnimatedSignature active={sigActive} />
        </div>
      </div>
    </>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function InvoiceScene({ ready }: { ready: boolean }) {
  // prank state machine
  // "normal"   → show real invoice + discount button
  // "countdown"→ button clicked, countdown running
  // "exploding"→ confetti + gift + scanline re-sweep
  // "fake"     → show doubled invoice for 3s
  // "reveal"   → show prank modal
  // "real"     → show real invoice (qty 1 × 200€)
  const [prank, setPrank] = useState<"normal" | "countdown" | "exploding" | "fake" | "reveal" | "real">("normal")
  const [phase, setPhase] = useState(0)
  const [fakeScan, setFakeScan] = useState(false)
  const [fakeSlot, setFakeSlot] = useState(false)
  const [realScan, setRealScan] = useState(false)
  const [realSlot, setRealSlot] = useState(false)
  const [realPhase, setRealPhase] = useState(0)

  // Initial invoice reveal sequence
  useEffect(() => {
    if (!ready) return
    const t1 = setTimeout(() => setPhase(1), 80)
    const t2 = setTimeout(() => setPhase(2), 600)
    const t3 = setTimeout(() => setPhase(3), 1200)
    const t4 = setTimeout(() => setPhase(4), 2000)
    const t5 = setTimeout(() => setPhase(5), 3200)
    return () => { [t1, t2, t3, t4, t5].forEach(clearTimeout) }
  }, [ready])

  // When countdown fires → trigger explosion sequence
  const handleCountdownComplete = useCallback(() => {
    setPrank("exploding")
    // After gift animation → show fake invoice with scan
    setTimeout(() => {
      setPrank("fake")
      setFakeScan(false)
      setTimeout(() => setFakeScan(true), 100)
      setTimeout(() => setFakeSlot(true), 1400)
    }, 1800)
    // After 3s on fake → show prank modal
    setTimeout(() => setPrank("reveal"), 1800 + 3000)
  }, [])

  // When user clicks OK on prank modal → show real invoice
  const handlePrankConfirm = useCallback(() => {
    setPrank("real")
    setRealPhase(1)
    setTimeout(() => setRealScan(true), 500)
    setTimeout(() => setRealPhase(3), 700)
    setTimeout(() => setRealSlot(true), 1600)
  }, [])

  const isFakeVisible = prank === "fake" || prank === "reveal"
  const isRealVisible = prank === "real"
  const isNormalVisible = prank === "normal" || prank === "countdown" || prank === "exploding"

  const currentItems = isRealVisible ? REAL_ITEMS : isFakeVisible ? FAKE_ITEMS : FAKE_ITEMS
  const displayItems = isRealVisible ? REAL_ITEMS : FAKE_ITEMS

  // Which scan/slot to use
  const activeScan = isRealVisible ? realScan : isFakeVisible ? fakeScan : phase >= 2
  const activeSlot = isRealVisible ? realSlot : isFakeVisible ? fakeSlot : phase >= 4
  const activeSig = isRealVisible ? realSlot : phase >= 5
  const activePhase = isRealVisible ? realPhase : phase
  const isFake = isFakeVisible

  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-12" style={{ perspective: "1400px" }}>
      {/* Confetti */}
      <ConfettiCanvas active={prank === "exploding" || prank === "fake" || prank === "reveal"} />

      {/* Gift explosion */}
      <GiftExplosion active={prank === "exploding"} />

      {/* Prank modal */}
      <PrankModal visible={prank === "reveal"} onConfirm={handlePrankConfirm} />

      {/* ── Card container ── */}
      <div
        style={{
          transform: phase >= 1
            ? "translateY(0px) scale(1) rotateX(0deg)"
            : "translateY(-80px) scale(0.88) rotateX(12deg)",
          opacity: phase >= 1 ? 1 : 0,
          transition: phase >= 1
            ? "transform 0.9s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.5s ease"
            : "none",
          willChange: "transform, opacity",
        }}
      >
        <TiltCard visible={phase >= 1}>
          <InvoiceCard
            items={isRealVisible ? REAL_ITEMS : isFakeVisible ? FAKE_ITEMS : FAKE_ITEMS}
            phase={activePhase}
            isFake={isFake}
            scanActive={activeScan}
            slotStart={activeSlot}
            sigActive={activeSig}
          />
        </TiltCard>
      </div>

      {/* ── Discount countdown button (normal phase) ── */}
      {isNormalVisible && phase >= 5 && (
        <DiscountCountdown onComplete={handleCountdownComplete} />
      )}

      {/* ── Print button (real invoice only) ── */}
      {isRealVisible && realSlot && (
        <div className="mt-8 flex justify-center" style={{ animation: "fadeUp 0.6s ease forwards" }}>
          <button
            className="flex items-center gap-2 text-sm px-5 py-2.5 rounded-full font-medium transition-all duration-200 hover:scale-105 active:scale-95"
            style={{
              background: "oklch(0.96 0 0 / 0.07)",
              color: "oklch(0.85 0 0)",
              border: "1px solid oklch(0.96 0 0 / 0.12)",
              backdropFilter: "blur(8px)",
            }}
            onClick={() => window.print()}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 6 2 18 2 18 9" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect width="12" height="8" x="6" y="14" />
            </svg>
            Imprimir / Guardar PDF
          </button>
        </div>
      )}

      <style>{`
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
        @keyframes wiggle {
          0%, 100% { transform: scale(1) rotate(0deg); }
          20% { transform: scale(1.04) rotate(-1.5deg); }
          40% { transform: scale(1.04) rotate(1.5deg); }
          60% { transform: scale(1.02) rotate(-1deg); }
          80% { transform: scale(1.02) rotate(0.5deg); }
        }
        @keyframes pulse-badge {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.7; transform: scale(1.05); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}

function InfoRow({ label, value, children }: { label: string; value?: string; children?: React.ReactNode }) {
  return (
    <div className="flex sm:justify-end gap-2 text-sm items-center">
      <span style={{ color: "var(--muted-foreground)" }}>{label}:</span>
      {children ?? <span className="font-medium" style={{ color: "var(--card-foreground)" }}>{value}</span>}
    </div>
  )
}
