"use client"

import { useEffect, useRef } from "react"

export default function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let animId: number
    const particles: {
      x: number
      y: number
      vx: number
      vy: number
      size: number
      opacity: number
      life: number
      maxLife: number
      hue: number
    }[] = []

    const resize = () => {
      canvas.width = canvas.offsetWidth
      canvas.height = canvas.offsetHeight
    }
    resize()
    window.addEventListener("resize", resize)

    const spawn = () => {
      const count = Math.floor(Math.random() * 3) + 1
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: canvas.height + 10,
          vx: (Math.random() - 0.5) * 0.7,
          vy: -(Math.random() * 1.4 + 0.5),
          size: Math.random() * 2.8 + 0.5,
          opacity: Math.random() * 0.55 + 0.15,
          life: 0,
          maxLife: Math.random() * 200 + 120,
          hue: Math.random() * 30 + 5, // 5-35 = orange-red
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
        p.vy -= 0.003
        p.vx += (Math.random() - 0.5) * 0.02
        p.life++

        const progress = p.life / p.maxLife
        const alpha = p.opacity * (1 - progress * progress)

        // glow effect per particle
        ctx.shadowBlur = p.size * 4
        ctx.shadowColor = `hsla(${p.hue}, 95%, 55%, ${alpha * 0.5})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * (1 - progress * 0.3), 0, Math.PI * 2)
        ctx.fillStyle = `hsla(${p.hue}, 95%, 60%, ${alpha})`
        ctx.fill()
        ctx.shadowBlur = 0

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
      style={{ opacity: 0.5 }}
    />
  )
}
