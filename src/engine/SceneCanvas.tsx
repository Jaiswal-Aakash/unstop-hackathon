import { useEffect, useRef } from 'react'
import { createRuntime, render, setTarget, step } from './draw'
import type { SceneSpec } from '../lib/types'

export function SceneCanvas({ spec }: { spec: SceneSpec }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const specRef = useRef(spec)
  specRef.current = spec

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    const rt = createRuntime(specRef.current)
    let raf = 0
    let last = performance.now()

    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = window.innerWidth
      const h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      setTarget(rt, specRef.current)
      const w = window.innerWidth
      const h = window.innerHeight
      step(rt, dt, w, h)
      render(ctx, w, h, rt)
      raf = requestAnimationFrame(tick)
    }

    fit()
    window.addEventListener('resize', fit)
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', fit)
    }
  }, [])

  return <canvas ref={canvasRef} className="fixed inset-0 z-0 block" />
}
