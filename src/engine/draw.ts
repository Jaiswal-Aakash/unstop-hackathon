import { clamp, hexToRgb, lerp, lerpRgb, rgbCss } from '../lib/color'
import type { ParticleShape, SceneSpec } from '../lib/types'

type RGB = { r: number; g: number; b: number }

interface Dot {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  phase: number
  life: number
}

interface Runtime {
  spec: SceneSpec
  shown: SceneSpec
  dots: Dot[]
  t: number
}

function cloneSpec(s: SceneSpec): SceneSpec {
  return {
    ...s,
    palette: [...s.palette],
    audio: { ...s.audio },
  }
}

function lerpSpec(from: SceneSpec, to: SceneSpec, k: number): SceneSpec {
  const n = Math.max(from.palette.length, to.palette.length, 5)
  const palette: string[] = []
  for (let i = 0; i < n; i++) {
    const a = hexToRgb(from.palette[i] ?? from.palette[0] ?? '#000')
    const b = hexToRgb(to.palette[i] ?? to.palette[0] ?? '#000')
    const c = lerpRgb(a, b, k)
    palette.push(
      `#${[c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`,
    )
  }
  return {
    ...to,
    palette,
    speed: lerp(from.speed, to.speed, k),
    density: lerp(from.density, to.density, k),
    energy: lerp(from.energy, to.energy, k),
  }
}

function seedDots(w: number, h: number, count: number, spec: SceneSpec): Dot[] {
  const dots: Dot[] = []
  for (let i = 0; i < count; i++) {
    dots.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * spec.energy * 0.6,
      vy: (Math.random() - 0.5) * spec.energy * 0.6,
      r: 0.6 + Math.random() * (2 + spec.energy * 4),
      phase: Math.random() * Math.PI * 2,
      life: Math.random(),
    })
  }
  return dots
}

export function createRuntime(spec: SceneSpec): Runtime {
  return { spec: cloneSpec(spec), shown: cloneSpec(spec), dots: [], t: 0 }
}

export function setTarget(rt: Runtime, spec: SceneSpec): void {
  rt.spec = cloneSpec(spec)
}

export function resizeDots(rt: Runtime, w: number, h: number): void {
  const count = Math.round(clamp(90 + rt.shown.density * 280, 80, 420))
  if (Math.abs(count - rt.dots.length) > 12) rt.dots = seedDots(w, h, count, rt.shown)
}

export function step(rt: Runtime, dt: number, w: number, h: number): void {
  rt.t += dt
  rt.shown = lerpSpec(rt.shown, rt.spec, 1 - Math.pow(0.001, dt))
  resizeDots(rt, w, h)
}

function palette(spec: SceneSpec): RGB[] {
  return spec.palette.map((c) => hexToRgb(c))
}

function paintBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, spec: SceneSpec, t: number): void {
  const cols = palette(spec)
  const bg = cols[0]
  ctx.fillStyle = rgbCss(bg, 1)
  ctx.fillRect(0, 0, w, h)

  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0, rgbCss(cols[3] ?? bg, 0.55))
  g.addColorStop(0.45, rgbCss(cols[1] ?? bg, 0.22))
  g.addColorStop(1, rgbCss(cols[2] ?? bg, 0.35))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  const cx = w * (0.35 + Math.sin(t * 0.07) * 0.12)
  const cy = h * (0.38 + Math.cos(t * 0.05) * 0.1)
  const rad = Math.max(w, h) * (0.35 + spec.energy * 0.2)
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad)
  glow.addColorStop(0, rgbCss(cols[1], 0.32 + spec.energy * 0.2))
  glow.addColorStop(1, rgbCss(cols[1], 0))
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, h)
}

function drawWaves(ctx: CanvasRenderingContext2D, w: number, h: number, spec: SceneSpec, t: number, cols: RGB[]): void {
  const layers = 5
  for (let i = 0; i < layers; i++) {
    const yBase = h * (0.35 + i * 0.11)
    ctx.beginPath()
    ctx.moveTo(0, h)
    for (let x = 0; x <= w; x += 8) {
      const y =
        yBase +
        Math.sin(x * 0.006 + t * (0.6 + spec.speed) + i) * (18 + spec.energy * 42) +
        Math.sin(x * 0.002 + t * 0.2 + i * 2) * 28
      ctx.lineTo(x, y)
    }
    ctx.lineTo(w, h)
    ctx.closePath()
    ctx.fillStyle = rgbCss(cols[(i % 3) + 1] ?? cols[1], 0.08 + i * 0.04)
    ctx.fill()
  }
}

function drawRain(ctx: CanvasRenderingContext2D, w: number, h: number, spec: SceneSpec, dots: Dot[], cols: RGB[]): void {
  ctx.strokeStyle = rgbCss(cols[4] ?? cols[1], 0.45)
  ctx.lineWidth = 1.1
  const speed = 2 + spec.speed * 14
  for (const d of dots) {
    d.y += speed * (0.6 + d.r * 0.2)
    d.x += spec.energy * 0.4
    if (d.y > h + 20) {
      d.y = -20
      d.x = Math.random() * w
    }
    if (d.x > w) d.x = 0
    ctx.beginPath()
    ctx.moveTo(d.x, d.y)
    ctx.lineTo(d.x - spec.energy * 4, d.y + 10 + spec.speed * 18)
    ctx.stroke()
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, w: number, h: number, spec: SceneSpec, dots: Dot[], t: number, cols: RGB[]): void {
  for (const d of dots) {
    d.x += Math.cos(d.phase + t * spec.speed) * spec.energy * 1.4 + d.vx
    d.y += Math.sin(d.phase * 1.3 + t * spec.speed * 0.8) * spec.energy * 1.1 + d.vy
    if (d.x < 0) d.x += w
    if (d.x > w) d.x -= w
    if (d.y < 0) d.y += h
    if (d.y > h) d.y -= h
    ctx.beginPath()
    ctx.arc(d.x, d.y, d.r * (1 + spec.energy), 0, Math.PI * 2)
    ctx.fillStyle = rgbCss(cols[1], 0.15 + d.life * 0.5)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(d.x, d.y, d.r * 0.35, 0, Math.PI * 2)
    ctx.fillStyle = rgbCss(cols[4] ?? cols[2], 0.8)
    ctx.fill()
  }
}

function drawBlobs(ctx: CanvasRenderingContext2D, w: number, h: number, spec: SceneSpec, t: number, cols: RGB[]): void {
  const n = 6 + Math.round(spec.density * 4)
  for (let i = 0; i < n; i++) {
    const x = w * (0.2 + 0.15 * (i % 4) + Math.sin(t * 0.15 * spec.speed + i) * 0.12)
    const y = h * (0.25 + 0.12 * Math.floor(i / 3) + Math.cos(t * 0.12 * spec.speed + i * 0.7) * 0.1)
    const r = Math.min(w, h) * (0.12 + spec.energy * 0.1 + (i % 3) * 0.04)
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, rgbCss(cols[(i % 3) + 1], 0.28))
    g.addColorStop(1, rgbCss(cols[(i % 3) + 1], 0))
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawMist(ctx: CanvasRenderingContext2D, w: number, _h: number, spec: SceneSpec, dots: Dot[], t: number, cols: RGB[]): void {
  for (const d of dots) {
    d.x += 0.15 + spec.speed * 0.5
    d.y += Math.sin(t * 0.2 + d.phase) * 0.2
    if (d.x > w + 40) d.x = -40
    ctx.beginPath()
    ctx.arc(d.x, d.y, 8 + d.r * 10 * spec.density, 0, Math.PI * 2)
    ctx.fillStyle = rgbCss(cols[4] ?? cols[2], 0.035 + spec.energy * 0.03)
    ctx.fill()
  }
}

function drawConstellation(ctx: CanvasRenderingContext2D, _w: number, _h: number, spec: SceneSpec, dots: Dot[], t: number, cols: RGB[]): void {
  const subset = dots.slice(0, Math.round(40 + spec.density * 50))
  ctx.strokeStyle = rgbCss(cols[2], 0.18)
  ctx.lineWidth = 0.8
  for (let i = 0; i < subset.length; i++) {
    const a = subset[i]
    a.x += Math.cos(t * 0.05 + a.phase) * 0.15
    a.y += Math.sin(t * 0.04 + a.phase) * 0.15
    for (let j = i + 1; j < subset.length; j++) {
      const b = subset[j]
      const dx = a.x - b.x
      const dy = a.y - b.y
      const dist = Math.hypot(dx, dy)
      if (dist < 90 + spec.energy * 70) {
        ctx.globalAlpha = (1 - dist / 160) * 0.5
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }
    }
  }
  ctx.globalAlpha = 1
  for (const a of subset) {
    ctx.beginPath()
    ctx.arc(a.x, a.y, 1.6 + spec.energy, 0, Math.PI * 2)
    ctx.fillStyle = rgbCss(cols[4] ?? cols[1], 0.9)
    ctx.fill()
  }
}

function drawGrid(ctx: CanvasRenderingContext2D, w: number, h: number, spec: SceneSpec, t: number, cols: RGB[]): void {
  ctx.strokeStyle = rgbCss(cols[1], 0.22 + spec.energy * 0.15)
  ctx.lineWidth = 1
  const vanishingY = h * 0.38
  const pulse = 1 + Math.sin(t * spec.speed * 2) * 0.04
  for (let i = 0; i < 14; i++) {
    const y = vanishingY + ((h - vanishingY) * i) / 13
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }
  for (let i = -10; i <= 10; i++) {
    ctx.beginPath()
    ctx.moveTo(w / 2 + i * 46 * pulse, h)
    ctx.lineTo(w / 2 + i * 8, vanishingY)
    ctx.stroke()
  }
  const cx = w / 2 + Math.sin(t * spec.speed) * 12
  const g = ctx.createRadialGradient(cx, vanishingY, 0, cx, vanishingY, 120 + spec.energy * 80)
  g.addColorStop(0, rgbCss(cols[2], 0.35))
  g.addColorStop(1, rgbCss(cols[2], 0))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(cx, vanishingY, 140, 0, Math.PI * 2)
  ctx.fill()
}

const DRAW: Record<
  ParticleShape,
  (ctx: CanvasRenderingContext2D, w: number, h: number, spec: SceneSpec, rt: Runtime, cols: RGB[]) => void
> = {
  wave: (ctx, w, h, spec, rt, cols) => drawWaves(ctx, w, h, spec, rt.t, cols),
  rain: (ctx, w, h, spec, rt, cols) => drawRain(ctx, w, h, spec, rt.dots, cols),
  particles: (ctx, w, h, spec, rt, cols) => drawParticles(ctx, w, h, spec, rt.dots, rt.t, cols),
  blobs: (ctx, w, h, spec, rt, cols) => drawBlobs(ctx, w, h, spec, rt.t, cols),
  mist: (ctx, w, h, spec, rt, cols) => drawMist(ctx, w, h, spec, rt.dots, rt.t, cols),
  constellation: (ctx, w, h, spec, rt, cols) => drawConstellation(ctx, w, h, spec, rt.dots, rt.t, cols),
  grid: (ctx, w, h, spec, rt, cols) => drawGrid(ctx, w, h, spec, rt.t, cols),
}

export function render(ctx: CanvasRenderingContext2D, w: number, h: number, rt: Runtime): void {
  const spec = rt.shown
  const cols = palette(spec)
  paintBackdrop(ctx, w, h, spec, rt.t)
  DRAW[spec.particleShape](ctx, w, h, spec, rt, cols)
}
