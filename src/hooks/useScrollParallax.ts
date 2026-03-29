/**
 * useScrollParallax
 *
 * Watches the nearest scrollable ancestor (or a provided ref) for scroll events
 * and returns a MotionValue<number> representing the raw scroll offset in pixels.
 *
 * Usage:
 *   const scrollY = useScrollParallax(containerRef)
 *   const bgY = useTransform(scrollY, [0, 500], [0, -80])
 *   <motion.div style={{ y: bgY }} />
 */
import { useEffect, useRef } from 'react'
import { useMotionValue, useSpring } from 'framer-motion'

interface Options {
  /** Spring stiffness — lower = lazier scroll lag (default 40) */
  stiffness?: number
  /** Spring damping (default 20) */
  damping?: number
  /** Whether to smooth via spring (default true) */
  smooth?: boolean
}

export function useScrollParallax(
  scrollRef?: React.RefObject<HTMLElement | null>,
  options: Options = {}
) {
  const { stiffness = 40, damping = 20, smooth = true } = options

  const raw = useMotionValue(0)
  const sprung = useSpring(raw, { stiffness, damping })

  // Keep a stable ref to the latest scroll handler
  const rafRef = useRef<number>(0)

  useEffect(() => {
    // Resolve the scroll target: provided ref → nearest overflow-y-auto ancestor → window
    const resolveTarget = (): HTMLElement | Window => {
      if (scrollRef?.current) return scrollRef.current

      // Walk up from document.body to find the first scrollable element
      let el: HTMLElement | null = document.body
      while (el) {
        const style = window.getComputedStyle(el)
        const overflow = style.overflowY
        if ((overflow === 'auto' || overflow === 'scroll') && el.scrollHeight > el.clientHeight) {
          return el
        }
        el = el.parentElement
      }
      return window
    }

    const target = resolveTarget()

    const onScroll = () => {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = requestAnimationFrame(() => {
        const offset =
          target instanceof Window ? window.scrollY : (target as HTMLElement).scrollTop
        raw.set(offset)
      })
    }

    target.addEventListener('scroll', onScroll, { passive: true })
    // Seed initial value
    onScroll()

    return () => {
      target.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(rafRef.current)
    }
  }, [raw, scrollRef])

  return smooth ? sprung : raw
}
