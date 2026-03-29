import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  User, Image, BarChart2, Trash2, Download, ExternalLink,
  MessageSquare, Zap, Crown, Calendar, TrendingUp, BookImage,
  LogIn, Sparkles, Camera, Loader2
} from 'lucide-react'
import { useSavedImages } from '../hooks/useSavedImages'
import { useUsageHistory } from '../hooks/useUsageHistory'
import { useAvatar } from '../hooks/useAvatar'
import type { PlanTier } from '../types'
import { PLANS } from '../lib/models'
import { toast } from 'react-hot-toast'

const EASE = [0.16, 1, 0.3, 1] as const
const fadeUp = {
  hidden: { opacity: 0, y: 16, filter: 'blur(4px)' },
  show:   { opacity: 1, y: 0,  filter: 'blur(0px)' },
}

type Tab = 'overview' | 'images' | 'usage'

interface ProfilePageProps {
  user: { id: string; email: string; displayName?: string; avatarUrl?: string } | null
  planTier: PlanTier
  onLogin: () => void
  onUpgrade: () => void
  onAvatarUpdated?: () => void
}

// ── Stat card ──────────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, sublabel, color = 'indigo' }: {
  icon: React.ReactNode; label: string; value: string | number
  sublabel?: string; color?: 'indigo' | 'pink' | 'emerald' | 'amber'
}) {
  const c = {
    indigo: { bg: 'bg-indigo-50', text: 'text-indigo-600', ring: 'ring-indigo-100' },
    pink:   { bg: 'bg-pink-50',   text: 'text-pink-600',   ring: 'ring-pink-100' },
    emerald:{ bg: 'bg-emerald-50',text: 'text-emerald-600',ring: 'ring-emerald-100' },
    amber:  { bg: 'bg-amber-50',  text: 'text-amber-600',  ring: 'ring-amber-100' },
  }[color]
  return (
    <motion.div variants={fadeUp} transition={{ duration: 0.4, ease: EASE }}
      className="flex flex-col gap-3 p-4 rounded-2xl bg-white border border-gray-100 shadow-sm">
      <div className={`w-9 h-9 rounded-xl ${c.bg} ring-1 ${c.ring} flex items-center justify-center`}>
        <span className={c.text}>{icon}</span>
      </div>
      <div>
        <p className="text-[22px] font-bold text-gray-900 leading-none">{value}</p>
        <p className="text-[11px] font-medium text-gray-500 mt-1">{label}</p>
        {sublabel && <p className="text-[10px] text-gray-400 mt-0.5">{sublabel}</p>}
      </div>
    </motion.div>
  )
}

// ── Progress bar ───────────────────────────────────────────────────────────────
function UsageBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = Math.min(100, max > 0 ? (value / max) * 100 : 0)
  return (
    <div className="w-full h-1.5 rounded-full bg-gray-100 overflow-hidden">
      <motion.div className="h-full rounded-full" style={{ background: color }}
        initial={{ width: 0 }} animate={{ width: `${pct}%` }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} />
    </div>
  )
}

// ── Image card with delete ─────────────────────────────────────────────────────
function ImageCard({ image, onDelete }: {
  image: { id: string; imageUrl: string; prompt?: string; createdAt: string }
  onDelete: (id: string) => void
}) {
  const [removing, setRemoving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const handleDownload = async () => {
    try {
      const res = await fetch(image.imageUrl)
      const blob = await res.blob()
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `ai-image-${image.id}.png`
      a.click()
    } catch { window.open(image.imageUrl, '_blank') }
  }

  const handleDeleteClick = () => {
    if (!confirmDelete) {
      setConfirmDelete(true)
      setTimeout(() => setConfirmDelete(false), 3000)
      return
    }
    setRemoving(true)
    onDelete(image.id)
  }

  const date = new Date(image.createdAt).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })

  return (
    <motion.div layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: removing ? 0 : 1, scale: removing ? 0.88 : 1 }}
      exit={{ opacity: 0, scale: 0.88, transition: { duration: 0.18 } }}
      transition={{ duration: 0.25 }}
      className="group relative rounded-2xl overflow-hidden border border-gray-100 bg-white shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="relative aspect-square overflow-hidden bg-gray-50">
        <img src={image.imageUrl} alt={image.prompt || 'Generated'}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300" />

        {/* Action overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-all duration-200 flex items-end justify-end p-2 gap-1.5">
          {/* Open */}
          <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.92 }}
            onClick={() => window.open(image.imageUrl, '_blank')}
            className="opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 rounded-lg bg-white/95 backdrop-blur-sm flex items-center justify-center shadow-sm"
            title="View full size">
            <ExternalLink size={13} className="text-gray-700" />
          </motion.button>
          {/* Download */}
          <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.92 }}
            onClick={handleDownload}
            className="opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 rounded-lg bg-white/95 backdrop-blur-sm flex items-center justify-center shadow-sm"
            title="Download">
            <Download size={13} className="text-gray-700" />
          </motion.button>
          {/* Delete — tap once to arm, tap again to confirm */}
          <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.92 }}
            onClick={handleDeleteClick}
            className={`opacity-0 group-hover:opacity-100 transition-all w-8 h-8 rounded-lg backdrop-blur-sm flex items-center justify-center shadow-sm ${
              confirmDelete ? 'bg-red-600 ring-2 ring-red-300 ring-offset-1' : 'bg-red-500/90'
            }`}
            title={confirmDelete ? 'Tap again to confirm' : 'Delete'}>
            <Trash2 size={13} className="text-white" />
          </motion.button>
        </div>

        {/* Confirm badge */}
        {confirmDelete && (
          <div className="absolute top-2 left-2 px-2 py-1 rounded-lg bg-red-600 text-white text-[10px] font-semibold shadow-md animate-pulse">
            Tap again to delete
          </div>
        )}
      </div>

      <div className="px-3 py-2.5">
        {image.prompt && <p className="text-[11px] text-gray-600 leading-snug line-clamp-2 mb-1">{image.prompt}</p>}
        <p className="text-[10px] text-gray-400">{date}</p>
      </div>
    </motion.div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────
export function ProfilePage({ user, planTier, onLogin, onUpgrade, onAvatarUpdated }: ProfilePageProps) {
  const [activeTab, setActiveTab] = useState<Tab>('overview')
  const [localAvatarUrl, setLocalAvatarUrl] = useState<string | undefined>(user?.avatarUrl)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { uploading, progress, uploadAvatar } = useAvatar(user?.id)
  const avatarUrl = localAvatarUrl ?? user?.avatarUrl

  const { savedImages, isLoading: imagesLoading, deleteSavedImage } = useSavedImages(user?.id)
  const { history, isLoading: historyLoading, totalMessages, totalImages, activeDays } = useUsageHistory(user?.id)
  const plan = PLANS.find(p => p.id === planTier) ?? PLANS[0]

  const userInitial = (user?.displayName || user?.email || 'U')[0].toUpperCase()
  const displayName = user?.displayName || user?.email?.split('@')[0] || 'User'

  const CIRC = 2 * Math.PI * 30
  const strokeDash = uploading ? (progress / 100) * CIRC : CIRC

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    try {
      const url = await uploadAvatar(file)
      if (url) { setLocalAvatarUrl(url); onAvatarUpdated?.(); toast.success('Profile picture updated!') }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed')
    }
  }

  const handleDelete = (id: string) => {
    deleteSavedImage.mutate(id, {
      onSuccess: () => toast.success('Image deleted'),
      onError: () => toast.error('Failed to delete image'),
    })
  }

  const TABS = [
    { id: 'overview' as Tab, label: 'Overview',      icon: <User size={13} /> },
    { id: 'images'   as Tab, label: 'My Images',     icon: <Image size={13} /> },
    { id: 'usage'    as Tab, label: 'Usage History', icon: <BarChart2 size={13} /> },
  ]

  // ── Not logged in ─────────────────────────────────────────────────────────
  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-5 px-4 py-16">
        <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.34, 1.46, 0.64, 1] }}
          className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center">
          <User size={28} className="text-indigo-500" />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }} className="text-center">
          <h2 className="text-lg font-bold text-gray-900 mb-1">Sign in to view your profile</h2>
          <p className="text-sm text-gray-500">Your generated images and usage history are saved here.</p>
        </motion.div>
        <motion.button initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
          onClick={onLogin}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm"
          style={{ background: 'linear-gradient(135deg, #4F46E5, #7C3AED)', boxShadow: '0 2px 12px rgba(79,70,229,0.3)' }}>
          <LogIn size={15} /> Sign in
        </motion.button>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto custom-scrollbar">

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE }}
        className="relative px-6 pt-8 pb-6 border-b border-gray-100 shrink-0"
        style={{ background: 'linear-gradient(160deg, rgba(79,70,229,0.04) 0%, rgba(255,255,255,0) 60%)' }}>
        <div className="flex items-center gap-4 max-w-3xl mx-auto">

          {/* Avatar */}
          <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: [0.34, 1.46, 0.64, 1] }} className="relative shrink-0">
            <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden" onChange={handleAvatarChange} />
            {uploading && (
              <svg className="absolute inset-0 -m-1 w-[calc(100%+8px)] h-[calc(100%+8px)] pointer-events-none" viewBox="0 0 68 68">
                <circle cx="34" cy="34" r="30" fill="none" stroke="rgba(79,70,229,0.15)" strokeWidth="4" />
                <circle cx="34" cy="34" r="30" fill="none" stroke="#4F46E5" strokeWidth="4" strokeLinecap="round"
                  strokeDasharray={`${strokeDash} ${CIRC}`} strokeDashoffset={CIRC / 4}
                  style={{ transition: 'stroke-dasharray 0.1s linear', transform: 'rotate(-90deg)', transformOrigin: '34px 34px' }} />
              </svg>
            )}
            <button onClick={() => !uploading && fileInputRef.current?.click()} disabled={uploading}
              className="group relative w-16 h-16 rounded-2xl overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              title="Change profile picture">
              {avatarUrl
                ? <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
                : <div className="w-full h-full bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center text-white text-2xl font-bold">{userInitial}</div>}
              <div className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 ${uploading ? 'opacity-100 bg-black/40' : 'opacity-0 group-hover:opacity-100 bg-black/35'}`}>
                {uploading ? <Loader2 size={18} className="text-white animate-spin" /> : <Camera size={16} className="text-white drop-shadow" />}
              </div>
            </button>
            {!uploading && <p className="text-center text-[9px] text-gray-400 mt-1">Click to change</p>}
          </motion.div>

          <div className="flex-1 min-w-0">
            <motion.h1 initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.1, ease: EASE }}
              className="text-xl font-bold text-gray-900 leading-tight truncate">{displayName}</motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.18 }} className="text-sm text-gray-500 truncate">{user.email}</motion.p>
            <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.25 }} className="flex items-center gap-2 mt-2">
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide ${
                planTier === 'free' ? 'bg-gray-100 text-gray-500' : planTier === 'pro' ? 'bg-indigo-50 text-indigo-600' : 'bg-amber-50 text-amber-600'}`}>
                {planTier === 'free' ? <Zap size={9} /> : <Crown size={9} />}{plan.name}
              </span>
            </motion.div>
          </div>

          {planTier === 'free' && (
            <motion.button initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.2 }} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={onUpgrade}
              className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white shadow-sm"
              style={{ background: 'linear-gradient(135deg, #f59e0b, #f97316)', boxShadow: '0 2px 8px rgba(245,158,11,0.25)' }}>
              <Crown size={11} />Upgrade
            </motion.button>
          )}
        </div>
      </motion.div>

      {/* ── Tabs ──────────────────────────────────────────────────────────── */}
      <div className="px-6 py-3 border-b border-gray-100 shrink-0">
        <div className="flex gap-1 max-w-3xl mx-auto">
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors ${
                activeTab === tab.id ? 'text-indigo-600 bg-indigo-50' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}>
              {tab.icon}{tab.label}
              {tab.id === 'images' && savedImages.length > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-indigo-100 text-indigo-600">
                  {savedImages.length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ── Content ───────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-3xl mx-auto">
          <AnimatePresence mode="wait">

            {/* Overview */}
            {activeTab === 'overview' && (
              <motion.div key="overview" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }} className="space-y-6">
                <motion.div className="grid grid-cols-2 sm:grid-cols-4 gap-3"
                  variants={{ show: { transition: { staggerChildren: 0.07 } } }} initial="hidden" animate="show">
                  <StatCard icon={<MessageSquare size={16} />} label="Total Messages" value={totalMessages} sublabel="last 30 days" color="indigo" />
                  <StatCard icon={<Image size={16} />} label="Images Generated" value={totalImages} sublabel="last 30 days" color="pink" />
                  <StatCard icon={<BookImage size={16} />} label="Saved Images" value={savedImages.length} color="emerald" />
                  <StatCard icon={<Calendar size={16} />} label="Active Days" value={activeDays} sublabel="last 30 days" color="amber" />
                </motion.div>

                {/* Today's quota */}
                <motion.div variants={fadeUp} initial="hidden" animate="show"
                  transition={{ duration: 0.4, delay: 0.3, ease: EASE }}
                  className="rounded-2xl border border-gray-100 bg-white shadow-sm p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <TrendingUp size={15} className="text-indigo-500" />
                      <h3 className="text-[13px] font-semibold text-gray-800">Today's Usage</h3>
                    </div>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      planTier === 'free' ? 'bg-gray-100 text-gray-500' : 'bg-indigo-50 text-indigo-600'}`}>
                      {plan.name} plan
                    </span>
                  </div>
                  {(() => {
                    const today = history[0]
                    const msgs = today?.messageCount ?? 0
                    const imgs = today?.imageCount ?? 0
                    return (
                      <div className="space-y-4">
                        <div>
                          <div className="flex justify-between text-[11px] text-gray-500 mb-1.5">
                            <span className="flex items-center gap-1"><MessageSquare size={10} />Messages</span>
                            <span className="font-medium text-gray-700">{msgs} / {plan.limits.messagesPerDay}</span>
                          </div>
                          <UsageBar value={msgs} max={plan.limits.messagesPerDay} color="#4F46E5" />
                        </div>
                        <div>
                          <div className="flex justify-between text-[11px] text-gray-500 mb-1.5">
                            <span className="flex items-center gap-1"><Image size={10} />Images</span>
                            <span className="font-medium text-gray-700">{imgs} / {plan.limits.imagesPerDay}</span>
                          </div>
                          <UsageBar value={imgs} max={plan.limits.imagesPerDay} color="#EC4899" />
                        </div>
                      </div>
                    )
                  })()}
                  {planTier === 'free' && (
                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={onUpgrade}
                      className="w-full mt-4 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold text-white"
                      style={{ background: 'linear-gradient(135deg, #4F46E5, #7C3AED)', boxShadow: '0 2px 10px rgba(79,70,229,0.25)' }}>
                      <Crown size={12} />Upgrade for unlimited access
                    </motion.button>
                  )}
                </motion.div>

                {/* Recent images */}
                {savedImages.length > 0 && (
                  <motion.div variants={fadeUp} initial="hidden" animate="show"
                    transition={{ duration: 0.4, delay: 0.38, ease: EASE }}>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-[13px] font-semibold text-gray-800 flex items-center gap-1.5">
                        <Sparkles size={13} className="text-indigo-400" />Recent Images
                      </h3>
                      <button onClick={() => setActiveTab('images')}
                        className="text-[11px] text-indigo-600 hover:underline font-medium">View all →</button>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {savedImages.slice(0, 4).map(img => (
                        <div key={img.id} onClick={() => window.open(img.imageUrl, '_blank')}
                          className="aspect-square rounded-xl overflow-hidden border border-gray-100 cursor-pointer hover:opacity-90 transition-opacity">
                          <img src={img.imageUrl} alt="" className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </motion.div>
            )}

            {/* My Images */}
            {activeTab === 'images' && (
              <motion.div key="images" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }}>
                {imagesLoading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {[...Array(6)].map((_, i) => <div key={i} className="aspect-square rounded-2xl bg-gray-100 animate-pulse" />)}
                  </div>
                ) : savedImages.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 py-16 text-center">
                    <div className="w-14 h-14 rounded-2xl bg-gray-50 flex items-center justify-center">
                      <BookImage size={24} className="text-gray-300" />
                    </div>
                    <div>
                      <p className="text-[13px] font-semibold text-gray-600">No images yet</p>
                      <p className="text-[11px] text-gray-400 mt-1">Every image you generate is automatically saved here.</p>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Auto-save notice */}
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-100 mb-4">
                      <Sparkles size={12} className="text-indigo-500 shrink-0" />
                      <p className="text-[11px] text-indigo-700">
                        Images are automatically saved as you generate them. Hover to download or delete.
                      </p>
                    </div>
                    <motion.div className="grid grid-cols-2 sm:grid-cols-3 gap-3"
                      variants={{ show: { transition: { staggerChildren: 0.06 } } }} initial="hidden" animate="show">
                      <AnimatePresence>
                        {savedImages.map(img => (
                          <ImageCard key={img.id} image={img} onDelete={handleDelete} />
                        ))}
                      </AnimatePresence>
                    </motion.div>
                  </>
                )}
              </motion.div>
            )}

            {/* Usage History */}
            {activeTab === 'usage' && (
              <motion.div key="usage" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: EASE }} className="space-y-3">
                {historyLoading ? (
                  <div className="space-y-2">{[...Array(7)].map((_, i) => <div key={i} className="h-14 rounded-2xl bg-gray-100 animate-pulse" />)}</div>
                ) : history.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 py-16 text-center">
                    <div className="w-14 h-14 rounded-2xl bg-gray-50 flex items-center justify-center">
                      <BarChart2 size={24} className="text-gray-300" />
                    </div>
                    <p className="text-[13px] font-semibold text-gray-600">No usage data yet</p>
                    <p className="text-[11px] text-gray-400">Start chatting to see your activity here.</p>
                  </div>
                ) : history.map((day, i) => {
                  const label = new Date(day.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
                  const isToday = day.date === new Date().toISOString().split('T')[0]
                  return (
                    <motion.div key={day.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: i * 0.04, ease: EASE }}
                      className="flex items-center gap-4 px-4 py-3.5 rounded-2xl bg-white border border-gray-100 shadow-sm">
                      <div className="shrink-0 w-12 text-center">
                        <p className={`text-[10px] font-bold tracking-wide uppercase ${isToday ? 'text-indigo-600' : 'text-gray-400'}`}>
                          {isToday ? 'Today' : label.split(',')[0]}
                        </p>
                        <p className="text-[11px] text-gray-500">{label.split(', ')[1]}</p>
                      </div>
                      <div className="flex-1 space-y-1.5">
                        <div className="flex text-[10px] text-gray-500">
                          <span className="flex items-center gap-1"><MessageSquare size={9} />{day.messageCount} messages</span>
                        </div>
                        <UsageBar value={day.messageCount} max={plan.limits.messagesPerDay} color="#4F46E5" />
                        <div className="flex text-[10px] text-gray-500">
                          <span className="flex items-center gap-1"><Image size={9} />{day.imageCount} images</span>
                        </div>
                        <UsageBar value={day.imageCount} max={plan.limits.imagesPerDay} color="#EC4899" />
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[11px] font-semibold text-gray-700">{day.messageCount + day.imageCount}</p>
                        <p className="text-[9px] text-gray-400">total</p>
                      </div>
                    </motion.div>
                  )
                })}
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
