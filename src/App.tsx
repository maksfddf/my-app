import { useEffect, useRef, useState } from 'react'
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
import { setCalm } from './lib/calm'

type Tab = 'checkin' | 'listen' | 'breathe' | 'ground' | 'phrases' | 'journal' | 'parents' | 'settings'

const NAV: { id: Exclude<Tab, 'settings' | 'ground'>; key: string; Icon: typeof ListenIcon }[] = [
  { id: 'checkin', key: 'nav.checkin', Icon: MoodIcon },
  { id: 'listen', key: 'nav.listen', Icon: ListenIcon },
  { id: 'breathe', key: 'nav.breathe', Icon: BreatheIcon },
  { id: 'phrases', key: 'nav.phrases', Icon: ChatIcon },
  { id: 'journal', key: 'nav.journal', Icon: JournalIcon },
  { id: 'parents', key: 'nav.parents', Icon: GuideIcon },
]

const EMPTY: Record<SoundId, number> = { rain: 0, ocean: 0, brown: 0, pink: 0, hum: 0, wind: 0 }

const DEFAULT_SOUND: SoundId = 'brown'

export default function App() {
  const [settings, update] = useSettings()
  const [tab, setTab] = useState<Tab>('checkin')
  const returnTab = useRef<Tab>('checkin')
  const [sos, setSos] = useState(false)
  const prevOcean = useRef(0)
  const mainRef = useRef<HTMLElement | null>(null)
  const t = (key: string) => tr(settings.lang, key)
  const [pausedMix, setPausedMix] = useState<Record<SoundId, number> | null>(null)
  const [timerMinutes, setTimerMinutes] = useState<number | null>(null)
  const [timerEnd, setTimerEnd] = useState<number | null>(null)
  const [timerLeft, setTimerLeft] = useState(0)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    setCalm(settings.reduceMotion)
  }, [settings.reduceMotion])

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 })
  }, [tab])

  useEffect(() => {
    document.title = `${t('brand')} — ${t('brand.note')}`
  }, [settings.lang])

  useEffect(() => {
    engine.setMaster(settings.master)
  }, [settings.master])

  useEffect(() => {
    for (const id of SOUND_IDS) engine.setVolume(id, settings.volumes[id])
  }, [settings.volumes])

  useEffect(() => {
    if (!timerEnd) {
      setTimerLeft(0)
      return
    }
    const tick = () => {
      const left = Math.max(0, Math.round((timerEnd - Date.now()) / 1000))
      setTimerLeft(left)
      if (left === 0) {
        engine.fadeOut(6)
        update({ volumes: { ...EMPTY } })
        setTimerEnd(null)
        setTimerMinutes(null)
        setNotice(t('listen.timerDone'))
      }
    }
    tick()
    const handle = window.setInterval(tick, 1000)
    return () => window.clearInterval(handle)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timerEnd])

  const setVolume = (id: SoundId, value: number) => {
    engine.ensure()
    engine.setVolume(id, value)
    update({ volumes: { ...settings.volumes, [id]: value } })
  }

  const applyMix = (mix: Record<SoundId, number>) => {
    engine.ensure()
    for (const id of SOUND_IDS) engine.setVolume(id, mix[id])
    update({ volumes: mix })
    setPausedMix(null)
    if (!SOUND_IDS.some((id) => mix[id] > 0)) setTimerEnd(null)
  }

  const startTimer = (minutes: number | null) => {
    setTimerMinutes(minutes)
    setTimerEnd(minutes ? Date.now() + minutes * 60_000 : null)
    setNotice('')
  }

  const pauseAll = () => {
    if (SOUND_IDS.some((id) => settings.volumes[id] > 0)) setPausedMix(settings.volumes)
    engine.fadeOut(1.5)
    update({ volumes: { ...EMPTY } })
    setTimerEnd(null)
    setNotice(t('listen.paused'))
  }

  const resumeAll = () => {
    if (!pausedMix) return
    applyMix(pausedMix)
    setNotice('')
  }

  const startMySound = () => {
    const sound = settings.mySound ?? DEFAULT_SOUND
    applyMix({ ...EMPTY, [sound]: 0.5 })
    update({ master: 0.5 })
    startTimer(30)
    setNotice(t('home.startedTimer'))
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
  const other = (key: string) => tr(settings.lang === 'ru' ? 'en' : 'ru', key)

  return (
    <LangProvider value={settings.lang}>
      <div className="app">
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
            onClick={() => setTab('checkin')}
            aria-label={t('nav.home')}
          >
            <span className={`brand-mark ${playing ? 'is-live' : ''}`} aria-hidden="true">
              <img src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" width={30} height={30} />
            </span>
            <span className="brand-name">{t('brand')}</span>
            <span className="brand-note">{t('brand.note')}</span>
          </button>
          {playing ? (
            <button type="button" className="pause-btn" onClick={pauseAll}>
              <span aria-hidden="true">❚❚</span>
              {t('listen.stopAll')}
            </button>
          ) : null}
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
              <span className="calm-state">{settings.reduceMotion ? t('calm.on') : t('calm.off')}</span>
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
              onClick={() => {
                if (tab === 'settings') {
                  setTab(returnTab.current)
                } else {
                  returnTab.current = tab
                  setTab('settings')
                }
              }}
            >
              <SettingsIcon />
            </button>
            <button type="button" className="sos-btn" onClick={openSos}>
              <span className="sos-dot" aria-hidden="true" />
              SOS
            </button>
          </div>
        </header>

        <p className="notice" role="status" aria-live="polite">
          {notice}
        </p>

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
                  mySound={settings.mySound}
                  mySoundPlaying={playing && settings.mySound !== null}
                  onQuickNoisy={startMySound}
                  onQuickMuch={openSos}
                  onQuickQuiet={() => {
                    applyMix({ ...EMPTY })
                    setTab('listen')
                  }}
                  onNext={(view) => setTab(view)}
                  onClose={() => setTab('listen')}
                  onMenu={() => setTab('settings')}
                />
              ) : null}
              {tab === 'listen' ? (
                <ListenView
                  volumes={settings.volumes}
                  master={settings.master}
                  mySound={settings.mySound}
                  timerMinutes={timerMinutes}
                  timerLeft={timerLeft}
                  paused={pausedMix !== null && !playing}
                  onVolume={setVolume}
                  onMaster={(value) => update({ master: value })}
                  onStopAll={() => applyMix(EMPTY)}
                  onResume={resumeAll}
                  onPreset={applyMix}
                  onSolo={(id) => applyMix({ ...EMPTY, [id]: settings.volumes[id] || 0.5 })}
                  onMakeMine={(id) => update({ mySound: id })}
                  onTimer={startTimer}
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
              {tab === 'phrases' ? <PhrasesView speechRate={settings.speechRate} onSpeechRate={(speechRate) => update({ speechRate })} /> : null}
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
              aria-describedby={`dock-alt-${id}`}
              onClick={() => setTab(id)}
            >
              <Icon />
              <span>{t(key)}</span>
              <span id={`dock-alt-${id}`} className="sr-only">
                {other(key)}
              </span>
            </button>
          ))}
        </nav>

        {sos ? (
          <SosOverlay
            name={settings.sosName}
            phone={settings.sosPhone}
            onCallMissing={() => {
              closeSos()
              setTab('settings')
            }}
            onGround={() => {
              closeSos()
              setTab('ground')
            }}
            onClose={closeSos}
          />
        ) : null}

        <div className="dim" aria-hidden="true" />
        <div className="grain" aria-hidden="true" />
      </div>
    </LangProvider>
  )
}
