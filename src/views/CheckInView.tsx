import { useRef, useState } from 'react'
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion'
import { MOODS, newEntry, loadEntries, saveEntries, type MoodFace, type MoodId } from '../lib/journal'
import { useT, tr, type Lang } from '../lib/i18n'
import { CloseIcon } from '../components/icons'

function ExpandIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />
    </svg>
  )
}

function MoreIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="6" cy="12" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <circle cx="18" cy="12" r="1.7" />
    </svg>
  )
}

function MoodCard({
  mood,
  index,
  active,
  label,
  altLabel,
  altLang,
  onPick,
  haptics,
}: {
  mood: MoodFace
  index: number
  active: boolean
  label: string
  altLabel: string
  altLang: Lang
  onPick: (id: MoodId) => void
  haptics: boolean
}) {
  const reduce = useReducedMotion()
  const rx = useSpring(0, { stiffness: 240, damping: 18, mass: 0.6 })
  const ry = useSpring(0, { stiffness: 240, damping: 18, mass: 0.6 })
  const mx = useMotionValue(50)
  const my = useMotionValue(50)
  const shine = useMotionTemplate`radial-gradient(80px circle at ${mx}% ${my}%, rgba(255,255,255,0.85), rgba(255,255,255,0) 62%)`
  const ref = useRef<HTMLButtonElement | null>(null)

  const tilt = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (reduce || event.pointerType !== 'mouse' || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const dx = (event.clientX - rect.left) / rect.width - 0.5
    const dy = (event.clientY - rect.top) / rect.height - 0.5
    ry.set(dx * 18)
    rx.set(-dy * 18)
    mx.set((dx + 0.5) * 100)
    my.set((dy + 0.5) * 100)
  }

  const reset = () => {
    rx.set(0)
    ry.set(0)
    mx.set(50)
    my.set(50)
  }

  return (
    <motion.button
      ref={ref}
      type="button"
      className={`mood ${active ? 'is-on' : ''}`}
      aria-pressed={active}
      aria-labelledby={`mood-${mood.id}-name mood-${mood.id}-alt`}
      initial={reduce ? false : { opacity: 0, y: 26, scale: 0.82 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 180, damping: 15, delay: 0.05 + index * 0.035 }}
      whileTap={{ scale: 0.93 }}
      whileHover={reduce ? undefined : { scale: 1.06 }}
      style={reduce ? undefined : { rotateX: rx, rotateY: ry, transformPerspective: 820 }}
      onPointerMove={tilt}
      onPointerLeave={reset}
      onClick={() => {
        if (haptics && 'vibrate' in navigator) navigator.vibrate(8)
        onPick(mood.id)
      }}
    >
      <motion.span className="mood-shine" style={{ background: shine }} aria-hidden="true" />
      <img src={mood.img} alt="" width={120} height={120} draggable={false} />
      <span className="mood-name" id={`mood-${mood.id}-name`}>{label}</span>
      <span className="sr-only" id={`mood-${mood.id}-alt`} lang={altLang}>{altLabel}</span>
    </motion.button>
  )
}

export function CheckInView({
  haptics,
  onClose,
  onMenu,
}: {
  haptics: boolean
  onClose: () => void
  onMenu: () => void
}) {
  const { t, lang } = useT()
  const reduce = useReducedMotion()
  const [picked, setPicked] = useState<MoodId | null>(null)
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const [wide, setWide] = useState(false)

  const pick = (id: MoodId) => {
    setPicked(id)
    const next = [newEntry(id), ...loadEntries()]
    saveEntries(next)
    setSavedAt(Date.now())
  }

  const time = savedAt
    ? new Date(savedAt).toLocaleTimeString(lang === 'ru' ? 'ru-RU' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

  return (
    <section className={`checkin ${wide ? 'is-wide' : ''}`}>
      <header className="checkin-top">
        <motion.button
          type="button"
          className="round-btn"
          aria-label={t('checkin.close')}
          whileTap={{ scale: 0.92 }}
          whileHover={reduce ? undefined : { scale: 1.06 }}
          onClick={onClose}
        >
          <CloseIcon />
        </motion.button>
        <div className="checkin-head">
          <motion.p
            className="checkin-kicker"
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.05 }}
          >
            {t('checkin.kicker')}
          </motion.p>
          <motion.h2
            className="checkin-title"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 120, damping: 16, delay: 0.1 }}
          >
            {t('checkin.title')}
          </motion.h2>
        </div>
        <div className="checkin-actions">
          <motion.button
            type="button"
            className="round-btn"
            aria-label={t('checkin.expand')}
            aria-pressed={wide}
            whileTap={{ scale: 0.92 }}
            whileHover={reduce ? undefined : { scale: 1.06 }}
            onClick={() => setWide((value) => !value)}
          >
            <ExpandIcon />
          </motion.button>
          <motion.button
            type="button"
            className="round-btn"
            aria-label={t('checkin.menu')}
            whileTap={{ scale: 0.92 }}
            whileHover={reduce ? undefined : { scale: 1.06 }}
            onClick={onMenu}
          >
            <MoreIcon />
          </motion.button>
        </div>
      </header>

      <div className="mood-grid" role="group" aria-label={t('checkin.title')}>
        {MOODS.map((mood, index) => (
          <MoodCard
            key={mood.id}
            mood={mood}
            index={index}
            active={picked === mood.id}
            label={t(`mood.${mood.id}`)}
            altLabel={tr(lang === 'ru' ? 'en' : 'ru', `mood.${mood.id}`)}
            altLang={lang === 'ru' ? 'en' : 'ru'}
            onPick={pick}
            haptics={haptics}
          />
        ))}
      </div>

      <motion.div
        className="checkin-sheet"
        initial={reduce ? false : { opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 130, damping: 18, delay: 0.35 }}
      >
        <div className="sheet-panel">
          <span className="sheet-label">{t('checkin.selected')}</span>
          <span className="sheet-value">
            {picked ? t(`mood.${picked}`) : t('checkin.none')}
          </span>
          <span className="sheet-hint">
            {time ? `${t('mood.saved')} · ${time}` : t('checkin.hint')}
          </span>
        </div>
        <motion.button
          type="button"
          className="sheet-cta"
          whileTap={{ scale: 0.96 }}
          onClick={onClose}
        >
          {t('checkin.next')}
          <span aria-hidden="true">→</span>
        </motion.button>
      </motion.div>
    </section>
  )
}
