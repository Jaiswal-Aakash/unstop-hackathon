import { motion } from 'framer-motion'
import type { SceneSpec } from '../lib/types'

export function Verse({ spec, source }: { spec: SceneSpec; source: 'gemini' | 'local' | 'idle' }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[18%] z-10 px-6 text-center md:top-[22%]">
      <motion.p
        key={spec.mood + spec.title}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 0.7, y: 0 }}
        className="text-[11px] tracking-[0.38em] text-white/70 uppercase"
      >
        {spec.mood}
        {source === 'gemini' ? ' · gemini tuned' : source === 'local' ? ' · local sketch' : ''}
      </motion.p>
      <motion.h1
        key={spec.title}
        initial={{ opacity: 0, y: 18, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="display mx-auto mt-4 max-w-4xl text-[clamp(2.4rem,7vw,6.4rem)] leading-[0.92] font-medium italic"
      >
        {spec.title}
      </motion.h1>
      <motion.p
        key={spec.poem}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15, duration: 0.9 }}
        className="display mx-auto mt-6 max-w-xl text-lg leading-relaxed text-white/80 italic md:text-2xl"
      >
        {spec.poem}
      </motion.p>
    </div>
  )
}
