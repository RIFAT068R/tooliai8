import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useScrollParallax } from '../hooks/useScrollParallax'
import { Globe, Image, FileSearch, MessageSquare, ArrowRight, Crown, Zap } from 'lucide-react'
import type { Mode, ChatModel, ImageModel, PlanTier } from '../types'
import { InputBar } from '../components/chat/InputBar'
import { DEFAULT_CHAT_MODEL, DEFAULT_IMAGE_MODEL, PLANS } from '../lib/models'
import { useVoice } from '../hooks/useVoice'
import { ParticleBackground } from '../components/ui/ParticleBackground'

interface HomePageProps {
  user: { id: string; email: string; displayName?: string } | null
  mode: Mode
  chatModel: ChatModel
  imageModel: ImageModel
  planTier: PlanTier
  messageCount: number
  imageCount: number
  isLoading: boolean
  onSend: (text: string, file?: File) => void
  onModeChange: (mode: Mode) => void
  onChatModelChange: (model: ChatModel) => void
  onImageModelChange: (model: ImageModel) => void
  onUpgrade: () => void
}

const FEATURE_CARDS = [
  {
    category: 'SEARCH',
    categoryColor: 'text-emerald-600',
    icon: <Globe size={22} className="text-emerald-600" />,
    iconBg: 'bg-emerald-50',
    iconGlow: 'rgba(16,185,129,0.18)',
    title: 'Search the web',
    desc: 'Real-time answers with live sources',
    mode: 'search' as Mode,
    prompt: 'What are the latest AI breakthroughs in 2025?',
    hoverBorder: 'rgba(16,185,129,0.25)',
  },
  {
    category: 'CREATIVITY',
    categoryColor: 'text-pink-600',
    icon: <Image size={22} className="text-pink-600" />,
    iconBg: 'bg-pink-50',
    iconGlow: 'rgba(236,72,153,0.18)',
    title: 'Generate images',
    desc: 'Create stunning visuals with AI art models',
    mode: 'image' as Mode,
    prompt: 'A cinematic photo of a neon-lit Tokyo street at night, raining',
    hoverBorder: 'rgba(236,72,153,0.25)',
  },
  {
    category: 'ANALYSIS',
    categoryColor: 'text-amber-600',
    icon: <FileSearch size={22} className="text-amber-600" />,
    iconBg: 'bg-amber-50',
    iconGlow: 'rgba(251,191,36,0.22)',
    title: 'Analyze documents',
    desc: 'Upload files and extract key insights',
    mode: 'analyze' as Mode,
    prompt: 'Summarize and extract the key points from this document',
    hoverBorder: 'rgba(251,191,36,0.3)',
  },
  {
    category: 'PRODUCTIVITY',
    categoryColor: 'text-indigo-600',
    icon: <MessageSquare size={22} className="text-indigo-600" />,
    iconBg: 'bg-indigo-50',
    iconGlow: 'rgba(99,102,241,0.18)',
    title: 'Write & code',
    desc: 'Draft emails, essays, and generate code',
    mode: 'chat' as Mode,
    prompt: 'Write a compelling LinkedIn post about the importance of continuous learning in tech',
    hoverBorder: 'rgba(99,102,241,0.25)',
  },
]

// ── Pulsing glow icon ─────────────────────────────────────────────────────────
function CardIcon({
  icon,
  iconBg,
  iconGlow,
}: {
  icon: React.ReactNode
  iconBg: string
  iconGlow: string
}) {
  const [hovered, setHovered] = useState(false)

  return (
    <motion.div
      className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center`}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      animate={
        hovered
          ? {
              scale: [1, 1.1, 1.05],
              boxShadow: [
                `0 0 0 0px ${iconGlow}`,
                `0 0 0 7px ${iconGlow}`,
                `0 0 0 4px ${iconGlow}`,
                `0 0 0 8px ${iconGlow}`,
                `0 0 0 3px ${iconGlow}`,
              ],
            }
          : {
              scale: 1,
              boxShadow: `0 0 0 0px ${iconGlow}`,
            }
      }
      transition={
        hovered
          ? {
              duration: 1.1,
              repeat: Infinity,
              repeatType: 'loop',
              ease: 'easeInOut',
            }
          : { duration: 0.25, ease: 'easeOut' }
      }
    >
      {icon}
    </motion.div>
  )
}

// ── Shared animation variants ─────────────────────────────────────────────────
const EASE = [0.16, 1, 0.3, 1] as const

/** Fade up — the universal building block */
const fadeUp = {
  hidden: { opacity: 0, y: 20, filter: 'blur(4px)' },
  show:   { opacity: 1, y: 0,  filter: 'blur(0px)' },
}

/** Stagger container */
const staggerContainer = (stagger = 0.08, delay = 0) => ({
  hidden: {},
  show: { transition: { staggerChildren: stagger, delayChildren: delay } },
})

/** Card variant — slightly larger lift */
const cardVariant = {
  hidden: { opacity: 0, y: 16, scale: 0.97, filter: 'blur(3px)' },
  show:   { opacity: 1, y: 0,  scale: 1,    filter: 'blur(0px)' },
}

export function HomePage({
  user, mode, chatModel, imageModel, planTier,
  messageCount, imageCount, isLoading,
  onSend, onModeChange, onChatModelChange, onImageModelChange, onUpgrade
}: HomePageProps) {
  const name = user?.displayName || user?.email?.split('@')[0] || null
  const plan = PLANS.find(p => p.id === planTier) ?? PLANS[0]

  // ── Scroll parallax ──────────────────────────────────────────────────────
  // Each background layer shifts at a different rate as the page scrolls.
  // Negative values = element moves up slower than content (classic parallax depth).
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const scrollY = useScrollParallax(scrollContainerRef, { stiffness: 38, damping: 22 })

  // Layer speeds (px of bg shift per 100px of scroll)
  // Canvas (particles) — slowest, most background
  const particleScrollY = useTransform(scrollY, v => v * -0.08)
  // Far orbs — slow
  const orbFarScrollY   = useTransform(scrollY, v => v * -0.14)
  // Mid orbs
  const orbMidScrollY   = useTransform(scrollY, v => v * -0.22)
  // Near orbs — fastest background element
  const orbNearScrollY  = useTransform(scrollY, v => v * -0.30)

  // ── Mouse-move parallax ────────────────────────────────────────────────────
  const containerRef = useRef<HTMLDivElement>(null)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)

  const x1 = useSpring(useTransform(rawX, v => v * 28), { stiffness: 55, damping: 22 })
  const y1 = useSpring(useTransform(rawY, v => v * 28), { stiffness: 55, damping: 22 })
  const x2 = useSpring(useTransform(rawX, v => v * 18), { stiffness: 30, damping: 20 })
  const y2 = useSpring(useTransform(rawY, v => v * 18), { stiffness: 30, damping: 20 })
  const x3 = useSpring(useTransform(rawX, v => v * 10), { stiffness: 16, damping: 18 })
  const y3 = useSpring(useTransform(rawY, v => v * 10), { stiffness: 16, damping: 18 })

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      const el = containerRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      rawX.set((e.clientX - cx) / (rect.width / 2))
      rawY.set((e.clientY - cy) / (rect.height / 2))
    }
    window.addEventListener('mousemove', handleMove)
    return () => window.removeEventListener('mousemove', handleMove)
  }, [rawX, rawY])

  const { startRecording, stopRecording, cancelRecording, isRecording, isProcessing, interimText, finalText } = useVoice()

  const handleVoiceStop = async () => {
    try {
      const result = await stopRecording()
      return result
    } catch { /* handled in hook */ }
  }

  return (
    <div
      ref={(el) => {
        // Assign to both refs
        ;(containerRef as React.MutableRefObject<HTMLDivElement | null>).current = el
        ;(scrollContainerRef as React.MutableRefObject<HTMLDivElement | null>).current =
          el?.closest('[data-scroll-container]') as HTMLDivElement | null ?? el
      }}
      className="relative flex flex-col items-center justify-center min-h-full px-4 py-10 max-w-2xl mx-auto w-full overflow-hidden"
    >
      {/* ── Particle field — bottommost layer, scrolls slowest ──────────── */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 w-full h-full"
        style={{ y: particleScrollY }}
      >
        <ParticleBackground />
      </motion.div>

      {/* ── Parallax background orbs — each layer has cursor + scroll offset ── */}

      {/* Far teal orb — slowest scroll shift */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute rounded-full"
        style={{
          width: 420, height: 420,
          bottom: '-14%', right: '-16%',
          background: 'radial-gradient(circle, rgba(13,148,136,0.09) 0%, transparent 68%)',
          x: x3,
          y: useTransform([y3, orbFarScrollY], ([a, b]) => (a as number) + (b as number)),
        }}
        animate={{ scale: [1, 1.09, 1], opacity: [0.55, 0.9, 0.55] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut', delay: 2.5 }}
      />

      {/* Mid amber orb */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute rounded-full"
        style={{
          width: 260, height: 260,
          bottom: '10%', left: '2%',
          background: 'radial-gradient(circle, rgba(251,191,36,0.08) 0%, transparent 68%)',
          x: x2,
          y: useTransform([y2, orbMidScrollY], ([a, b]) => (a as number) + (b as number)),
        }}
        animate={{ scale: [1, 1.11, 1], opacity: [0.45, 0.8, 0.45] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
      />

      {/* Near pink orb — fastest scroll shift */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute rounded-full"
        style={{
          width: 200, height: 200,
          top: '5%', right: '6%',
          background: 'radial-gradient(circle, rgba(236,72,153,0.09) 0%, transparent 68%)',
          x: x1,
          y: useTransform([y1, orbNearScrollY], ([a, b]) => (a as number) + (b as number)),
        }}
        animate={{ scale: [1, 1.14, 1], opacity: [0.5, 0.9, 0.5] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
      />

      {/* Near indigo accent dot */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute rounded-full"
        style={{
          width: 110, height: 110,
          top: '38%', left: '8%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.10) 0%, transparent 68%)',
          x: x1,
          y: useTransform([y1, orbNearScrollY], ([a, b]) => (a as number) + (b as number)),
        }}
        animate={{ scale: [1, 1.18, 1], opacity: [0.4, 0.75, 0.4] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 3.2 }}
      />

      {/* ── Hero section — staggered entrance ────────────────────────────── */}
      <motion.div
        className="relative z-10 text-center mb-8"
        variants={staggerContainer(0.1, 0)}
        initial="hidden"
        animate="show"
      >
        {/* Logo */}
        <motion.div
          className="flex items-center justify-center mb-5"
          variants={{
            hidden: { opacity: 0, scale: 0.72, y: 16 },
            show:   { opacity: 1, scale: 1,    y: 0,
              transition: { duration: 0.65, ease: [0.34, 1.46, 0.64, 1] } },
          }}
        >
          <motion.img
            src="/logo.png"
            alt="TooliAi"
            className="w-20 h-20 rounded-2xl object-cover"
            style={{ boxShadow: '0 2px 12px rgba(0,0,0,0.10)' }}
            whileHover={{ scale: 1.06, rotate: -2 }}
            transition={{ type: 'spring', stiffness: 320, damping: 18 }}
          />
        </motion.div>

        {/* Headline with glitch */}
        <motion.h1
          className="text-2xl sm:text-[32px] font-bold tracking-tight text-gray-900 mb-2 leading-tight"
          variants={{
            hidden: { opacity: 0, y: 18, filter: 'blur(4px)' },
            show:   { opacity: 1, y: 0,  filter: 'blur(0px)',
              transition: { duration: 0.55, ease: EASE } },
          }}
        >
          <span className="hero-glitch-wrap">
            <span aria-hidden className="hero-glitch-ghost hero-glitch-ghost--red">Hey, I'm TooliAi.</span>
            <span aria-hidden className="hero-glitch-ghost hero-glitch-ghost--cyan">Hey, I'm TooliAi.</span>
            Hey, I'm{' '}
            <motion.span
              style={{ background: 'linear-gradient(135deg, #4F46E5, #0D9488)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.32, ease: EASE }}
            >
              TooliAi
            </motion.span>
            .
          </span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          className="text-[15px] text-gray-500 leading-relaxed"
          variants={{
            hidden: { opacity: 0, y: 10, filter: 'blur(3px)' },
            show:   { opacity: 1, y: 0,  filter: 'blur(0px)',
              transition: { duration: 0.5, ease: EASE } },
          }}
        >
          {name ? `Welcome back, ${name}. ` : ''}
          I'm your AI assistant. Ask me anything.
        </motion.p>
      </motion.div>

      {/* Usage stats — slide in when visible */}
      {planTier === 'free' && (
        <motion.div
          className="relative z-10 w-full mb-5"
          variants={fadeUp}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-30px' }}
          transition={{ duration: 0.45, ease: EASE }}
        >
          <motion.div
            className="flex items-center flex-wrap gap-3 gap-y-2 px-4 py-3 rounded-2xl"
            style={{ background: '#fff', border: '1px solid rgba(0,0,0,0.07)', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}
            whileHover={{ boxShadow: '0 4px 16px rgba(0,0,0,0.07)' }}
            transition={{ duration: 0.2 }}
          >
            <motion.div
              className="flex items-center gap-1.5 text-xs text-gray-500"
              initial={{ opacity: 0, x: -6 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: 0.1, ease: EASE }}
            >
              <Zap size={12} className="text-indigo-500" />
              <span>{messageCount}/{plan.limits.messagesPerDay} messages</span>
            </motion.div>
            <div className="h-3 w-px bg-gray-200" />
            <motion.div
              className="flex items-center gap-1.5 text-xs text-gray-500"
              initial={{ opacity: 0, x: -6 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: 0.18, ease: EASE }}
            >
              <Image size={12} className="text-pink-500" />
              <span>{imageCount}/{plan.limits.imagesPerDay} images</span>
            </motion.div>
            <motion.button
              onClick={onUpgrade}
              className="ml-auto flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition-colors"
              initial={{ opacity: 0, x: 6 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: 0.24, ease: EASE }}
              whileHover={{ x: 1 }}
            >
              <Crown size={11} />
              Upgrade
              <ArrowRight size={10} />
            </motion.button>
          </motion.div>
        </motion.div>
      )}

      {/* Feature cards — staggered whileInView */}
      <motion.div
        className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full mb-7"
        variants={staggerContainer(0.09, 0)}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: '-40px' }}
      >
        {FEATURE_CARDS.map(({ category, categoryColor, icon, iconBg, iconGlow, title, desc, mode: cardMode, prompt, hoverBorder }) => (
          <motion.button
            key={title}
            variants={cardVariant}
            transition={{ duration: 0.45, ease: EASE }}
            whileHover={{
              scale: 1.025,
              y: -3,
              boxShadow: `0 8px 28px rgba(0,0,0,0.10), 0 0 0 1.5px ${hoverBorder}`,
            }}
            whileTap={{ scale: 0.975 }}
            onClick={() => { onModeChange(cardMode); onSend(prompt) }}
            className="feature-card flex flex-col items-start gap-2.5 p-3 sm:p-4 rounded-2xl text-left min-h-[100px] sm:min-h-[130px]"
            style={{
              background: '#ffffff',
              border: '1px solid rgba(0,0,0,0.07)',
              boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
              transition: 'box-shadow 0.22s ease, border-color 0.22s ease',
              ['--icon-glow-color' as string]: iconGlow,
            }}
          >
            {/* Category label */}
            <span className={`text-[9px] font-bold tracking-[0.12em] uppercase ${categoryColor} opacity-70`}>
              {category}
            </span>

            {/* Icon — pulses glow ring while hovered */}
            <CardIcon icon={icon} iconBg={iconBg} iconGlow={iconGlow} />

            <div>
              <div className="font-semibold text-[13px] text-gray-900 mb-0.5 leading-tight">{title}</div>
              <div className="text-[11px] text-gray-400 leading-snug">{desc}</div>
            </div>
          </motion.button>
        ))}
      </motion.div>

      {/* Input bar + footer caption */}
      <motion.div
        className="relative z-10 w-full"
        variants={fadeUp}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.55, ease: EASE }}
      >
        <InputBar
          mode={mode}
          chatModel={chatModel ?? DEFAULT_CHAT_MODEL}
          imageModel={imageModel ?? DEFAULT_IMAGE_MODEL}
          isLoading={isLoading}
          isRecording={isRecording}
          isProcessing={isProcessing}
          interimText={interimText}
          finalText={finalText}
          onSend={onSend}
          onModeChange={onModeChange}
          onChatModelChange={onChatModelChange}
          onImageModelChange={onImageModelChange}
          onVoiceStart={startRecording}
          onVoiceStop={handleVoiceStop}
          onVoiceCancel={cancelRecording}
        />

        {!user ? (
          <motion.p
            className="text-center text-[11px] text-gray-400 mt-3 px-2"
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.14, ease: EASE }}
          >
            <span
              className="text-indigo-600 cursor-pointer hover:underline font-medium"
              onClick={() => onSend('')}
            >
              Sign in
            </span>
            {' '}to save your chats · GPT-4.1 · Gemini · Groq
          </motion.p>
        ) : (
          <motion.p
            className="text-center text-[10px] text-gray-300 mt-3 px-2"
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.14, ease: EASE }}
          >
            TooliAi · GPT-4.1 · Gemini · Groq · Cloudflare AI
          </motion.p>
        )}
      </motion.div>
    </div>
  )
}
