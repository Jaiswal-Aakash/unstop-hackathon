export function ProcessBar({ active }: { active: boolean }) {
  if (!active) return null

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-30 h-[3px] overflow-hidden bg-white/15"
      role="status"
      aria-live="polite"
      aria-label="Request processing"
    >
      <div className="process-bar h-full w-1/3 bg-white shadow-[0_0_16px_rgba(255,255,255,0.7)]" />
    </div>
  )
}
