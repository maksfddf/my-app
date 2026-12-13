import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { engine, SOUND_IDS, type SoundId } from './lib/audio'
import { useSettings } from './lib/settings'
import { LangProvider, tr } from './lib/i18n'
import { ListenView } from './views/ListenView'
import { CheckInView } from './views/CheckInView'
import { BreatheView } from './views/BreatheView'
import { GroundView } from './views/GroundView'
import { PhrasesView } from './views/PhrasesView'
import { JournalView } from './views/JournalView'
import { ParentsView } from './views/ParentsView'
import { SettingsView } from './views/SettingsView'
import { SosOverlay } from './views/SosOverlay'
import {
  BreatheIcon,
  CalmIcon,
  ChatIcon,
  GroundIcon,
  JournalIcon,
  GuideIcon,
  ListenIcon,
  MoodIcon,
  SettingsIcon,
} from './components/icons'
import { SceneBoundary } from './components/SceneBoundary'
import { hasWebGL } from './lib/webgl'
import { setCalm } from './lib/calm'

const SceneBackdrop = lazy(() =>
  import('./three/Scene3D').then((module) => ({ default: module.SceneBackdrop }))
)

type Tab = 'checkin' | 'listen' | 'breathe' | 'ground' | 'phrases' | 'journal' | 'parents' | 'settings'

const NAV: { id: Exclude<Tab, 'settings'>; key: string; Icon: typeof ListenIcon }[] = [
  { id: 'checkin', key: 'nav.checkin', Icon: MoodIcon },
  { id: 'listen', key: 'nav.listen', Icon: ListenIcon },
  { id: 'breathe', key: 'nav.breathe', Icon: BreatheIcon },
  { id: 'ground', key: 'nav.ground', Icon: GroundIcon },
  { id: 'phrases', key: 'nav.phrases', Icon: ChatIcon },
  { id: 'journal', key: 'nav.journal', Icon: JournalIcon },
  { id: 'parents', key: 'nav.parents', Icon: GuideIcon },
]

const EMPTY: Record<SoundId, number> = { rain: 0, ocean: 0, brown: 0, pink: 0, hum: 0, wind: 0 }

export default function App() {
  const [settings, update] = useSettings()
  const [tab, setTab] = useState<Tab>('checkin')
  const [sos, setSos] = useState(false)
  const prevOcean = useRef(0)
  const mainRef = useRef<HTMLElement | null>(null)
  const t = (key: string) => tr(settings.lang, key)
  const [sceneReady] = useState(() => hasWebGL())
  const [compact, setCompact] = useState(
    () => window.matchMedia('(max-width: 720px)').matches
  )

  useEffect(() => {
    const query = window.matchMedia('(max-width: 720px)')
    const onChange = (event: MediaQueryListEvent) => setCompact(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    setCalm(settings.reduceMotion)
  }, [settings.reduceMotion])

  useEffect(() => {
    const host = mainRef.current
    if (!host) return
    let card: HTMLElement | null = null
    let raf = 0
    let px = 0
    let py = 0

    const clear = () => {
      if (!card) return
      card.style.removeProperty('--rx')
      card.style.removeProperty('--ry')
      card.classList.remove('is-tilted')
      card = null
    }

    const apply = () => {
      raf = 0
      if (!card) return
      const rect = card.getBoundingClientRect()
      const dx = (px - (rect.left + rect.width / 2)) / rect.width
      const dy = (py - (rect.top + rect.height / 2)) / rect.height
      card.style.setProperty('--ry', `${(dx * 6).toFixed(2)}deg`)
      card.style.setProperty('--rx', `${(-dy * 6).toFixed(2)}deg`)
    }

    const onMove = (event: PointerEvent) => {
      const still =
        event.pointerType !== 'mouse' ||
        document.documentElement.dataset.motion === 'reduced' ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (still) return clear()
      const next = (event.target as Element | null)?.closest<HTMLElement>('.card, .sound-card')
      if (!next) return clear()
      if (next !== card) {
        clear()
        card = next
        card.classList.add('is-tilted')
      }
      px = event.clientX
      py = event.clientY
      if (!raf) raf = requestAnimationFrame(apply)
    }

    host.addEventListener('pointermove', onMove)
    host.addEventListener('pointerleave', clear)
    return () => {
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', clear)
      if (raf) cancelAnimationFrame(raf)
      clear()
    }
  }, [])

  useEffect(() => {
    document.title = `${t('brand')} — ${t('brand.note')}`
  }, [settings.lang])

  useEffect(() => {
    engine.setMaster(settings.master)
  }, [settings.master])

  useEffect(() => {
    for (const id of SOUND_IDS) engine.setVolume(id, settings.volumes[id])
  }, [settings.volumes])

  const setVolume = (id: SoundId, value: number) => {
    engine.ensure()
    engine.setVolume(id, value)
    update({ volumes: { ...settings.volumes, [id]: value } })
  }

  const applyMix = (mix: Record<SoundId, number>) => {
    engine.ensure()
    for (const id of SOUND_IDS) engine.setVolume(id, mix[id])
    update({ volumes: mix })
  }

  const openSos = () => {
    prevOcean.current = settings.volumes.ocean
    setVolume('ocean', settings.volumes.ocean > 0 ? settings.volumes.ocean : 0.3)
    setSos(true)
  }

  const closeSos = () => {
    setVolume('ocean', prevOcean.current)
    setSos(false)
  }

  const playing = SOUND_IDS.some((id) => settings.volumes[id] > 0)

  return (
    <LangProvider value={settings.lang}>
      <div className={`app ${sceneReady ? 'has-scene' : ''}`}>
        {sceneReady && !compact ? (
          <SceneBoundary>
            <Suspense fallback={null}>
              <SceneBackdrop calm={settings.reduceMotion} paused={tab === 'breathe'} />
            </Suspense>
          </SceneBoundary>
        ) : null}
        <div className="ambient" data-on={settings.ambient} aria-hidden="true">
          <span className="blob blob-a" />
          <span className="blob blob-b" />
          <span className="blob blob-c" />
          <span className="blob blob-d" />
          <span className="blob blob-e" />
          <span className="blob blob-f" />
        </div>

        <header className="topbar">
          <h1 className="sr-only">{t('h1')}</h1>
          <button
            type="button"
            className="brand"
            onClick={() => setTab('listen')}
            aria-label={t('nav.home')}
          >
            <span className={`brand-mark ${playing ? 'is-live' : ''}`} aria-hidden="true">
              <img src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" width={30} height={30} />
            </span>
            <span className="brand-name">{t('brand')}</span>
            <span className="brand-note">{t('brand.note')}</span>
          </button>
          <button
            type="button"
            className={`calm-toggle ${settings.reduceMotion ? 'is-on' : ''}`}
            aria-pressed={settings.reduceMotion}
            onClick={() => update({ reduceMotion: !settings.reduceMotion })}
            title={t('calm.hint')}
          >
            <span className="calm-icon" aria-hidden="true">
              <CalmIcon />
            </span>
            <span className="calm-body">
              <span className="calm-label">{t('calm.label')}</span>
              <span className="calm-state">
                {settings.reduceMotion ? t('calm.on') : t('calm.off')}
              </span>
            </span>
            <span className="calm-switch" aria-hidden="true">
              <span className="calm-knob" />
            </span>
          </button>
          <div className="topbar-actions">
            <div className="lang-switch" role="group" aria-label={t('nav.lang')}>
              <button
                type="button"
                className={settings.lang === 'ru' ? 'is-on' : ''}
                aria-pressed={settings.lang === 'ru'}
                onClick={() => update({ lang: 'ru' })}
              >
                RU
              </button>
              <button
                type="button"
                className={settings.lang === 'en' ? 'is-on' : ''}
                aria-pressed={settings.lang === 'en'}
                onClick={() => update({ lang: 'en' })}
              >
                EN
              </button>
            </div>
            <button
              type="button"
              className={`icon-btn ${tab === 'settings' ? 'is-on' : ''}`}
              aria-label={t('nav.settings')}
              aria-pressed={tab === 'settings'}
              onClick={() => setTab(tab === 'settings' ? 'listen' : 'settings')}
            >
              <SettingsIcon />
            </button>
            <button type="button" className="sos-btn" onClick={openSos}>
              <span className="sos-dot" aria-hidden="true" />
              SOS
            </button>
          </div>
        </header>

        <main className="main" id="main" ref={mainRef}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={tab}
              className="tab-panel"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              {tab === 'checkin' ? (
                <CheckInView
                  haptics={settings.haptics}
                  onClose={() => setTab('listen')}
                  onMenu={() => setTab('settings')}
                />
              ) : null}
              {tab === 'listen' ? (
                <ListenView
                  volumes={settings.volumes}
                  master={settings.master}
                  onVolume={setVolume}
                  onMaster={(value) => update({ master: value })}
                  onStopAll={() => applyMix(EMPTY)}
                  onPreset={applyMix}
                  calm={settings.reduceMotion}
                />
              ) : null}
              {tab === 'breathe' ? (
                <BreatheView
                  patternId={settings.pattern}
                  onPattern={(pattern) => update({ pattern })}
                  calm={settings.reduceMotion}
                />
              ) : null}
              {tab === 'ground' ? <GroundView haptics={settings.haptics} /> : null}
              {tab === 'phrases' ? <PhrasesView /> : null}
              {tab === 'journal' ? <JournalView /> : null}
              {tab === 'parents' ? <ParentsView /> : null}
              {tab === 'settings' ? <SettingsView settings={settings} update={update} /> : null}
            </motion.div>
          </AnimatePresence>
        </main>

        <nav className="dock" aria-label="Sections">
          {NAV.map(({ id, key, Icon }) => (
            <button
              key={id}
              type="button"
              className={`dock-btn ${tab === id ? 'is-on' : ''}`}
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => setTab(id)}
            >
              <Icon />
              <span>{t(key)}</span>
              <span className="sr-only">{tr(settings.lang === 'ru' ? 'en' : 'ru', key)}</span>
            </button>
          ))}
        </nav>

        {sos ? <SosOverlay onClose={closeSos} /> : null}

        <div className="dim" aria-hidden="true" />
        <div className="grain" aria-hidden="true" />
      </div>
    </LangProvider>
  )
}
