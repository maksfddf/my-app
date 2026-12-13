import type { SoundId } from '../lib/audio'
import { Card, Slider } from '../components/ui'
import { useT } from '../lib/i18n'
import {
  BreezeIcon,
  FanIcon,
  LayersIcon,
  RainDropIcon,
  SparkleIcon,
  WavesIcon,
} from '../components/icons'

const SOUNDS: { id: SoundId; name: string; desc: string; Icon: typeof RainDropIcon }[] = [
  { id: 'rain', name: 'sound.rain', desc: 'sdesc.rain', Icon: RainDropIcon },
  { id: 'ocean', name: 'sound.ocean', desc: 'sdesc.ocean', Icon: WavesIcon },
  { id: 'brown', name: 'sound.brown', desc: 'sdesc.brown', Icon: LayersIcon },
  { id: 'pink', name: 'sound.pink', desc: 'sdesc.pink', Icon: SparkleIcon },
  { id: 'hum', name: 'sound.hum', desc: 'sdesc.hum', Icon: FanIcon },
  { id: 'wind', name: 'sound.wind', desc: 'sdesc.wind', Icon: BreezeIcon },
]

const PRESETS: { id: string; key: string; mix: Partial<Record<SoundId, number>> }[] = [
  { id: 'quiet', key: 'preset.quiet', mix: {} },
  { id: 'rain', key: 'preset.rain', mix: { rain: 0.5 } },
  { id: 'deep', key: 'preset.deep', mix: { brown: 0.45, hum: 0.28 } },
  { id: 'ocean', key: 'preset.ocean', mix: { ocean: 0.55 } },
  { id: 'air', key: 'preset.wind', mix: { wind: 0.5 } },
]

const TIMERS = [15, 30, 60]

const EMPTY: Record<SoundId, number> = { rain: 0, ocean: 0, brown: 0, pink: 0, hum: 0, wind: 0 }

function mixOf(preset: (typeof PRESETS)[number]): Record<SoundId, number> {
  return { ...EMPTY, ...preset.mix }
}

function greetingKey(): string {
  const hour = new Date().getHours()
  if (hour < 5) return 'greet.night'
  if (hour < 12) return 'greet.morning'
  if (hour < 18) return 'greet.afternoon'
  return 'greet.evening'
}

export function ListenView({
  volumes,
  master,
  mySound,
  timerMinutes,
  timerLeft,
  paused,
  onVolume,
  onMaster,
  onStopAll,
  onResume,
  onPreset,
  onSolo,
  onMakeMine,
  onTimer,
  calm,
}: {
  volumes: Record<SoundId, number>
  master: number
  mySound: SoundId | null
  timerMinutes: number | null
  timerLeft: number
  paused: boolean
  onVolume: (id: SoundId, value: number) => void
  onMaster: (value: number) => void
  onStopAll: () => void
  onResume: () => void
  onPreset: (mix: Record<SoundId, number>) => void
  onSolo: (id: SoundId) => void
  onMakeMine: (id: SoundId) => void
  onTimer: (minutes: number | null) => void
  calm: boolean
}) {
  const { t } = useT()
  const activeCount = SOUNDS.filter((sound) => volumes[sound.id] > 0).length
  const left =
    timerLeft > 0
      ? `${Math.floor(timerLeft / 60)}:${String(timerLeft % 60).padStart(2, '0')}`
      : ''

  return (
    <section className="view" aria-labelledby="listen-title">
      <div className="view-head">
        <p className="greeting">{t(greetingKey())}</p>
        <h2 id="listen-title">{t('listen.title')}</h2>
        <p className="lede">{t('listen.lede')}</p>
      </div>

      <div className="chips" role="group" aria-label={t('listen.scenes')}>
        {PRESETS.map((preset) => {
          const mix = mixOf(preset)
          const active = (Object.keys(mix) as SoundId[]).every((id) => mix[id] === volumes[id])
          return (
            <button
              key={preset.id}
              type="button"
              className={`chip ${active ? 'is-on' : ''}`}
              onClick={() => onPreset(mix)}
            >
              <span>{t(preset.key)}</span>
            </button>
          )
        })}
      </div>

      <Card className="master-card">
        <div className="master-main">
          <div className="master-copy">
            <p className="kicker">{t('listen.master')}</p>
            <p className="big-num">
              {Math.round(master * 100)}
              <span>%</span>
            </p>
          </div>
          <div className="master-slider">
            <Slider value={master} onChange={onMaster} label={t('listen.masterAria')} />
          </div>
        </div>
        <div className="master-foot">
          <p className="hint">
            {activeCount === 0
              ? t('listen.quietHint')
              : activeCount === 1
                ? `${t('listen.layers')} 1. ${t('listen.oneLayer')}`
                : `${t('listen.layers')} ${activeCount}.`}
          </p>
          {paused ? (
            <button type="button" className="btn btn-ghost" onClick={onResume}>
              {t('listen.resume')}
            </button>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={onStopAll}>
              {t('listen.stopAll')}
            </button>
          )}
        </div>
      </Card>

      <div className="timer-row" role="group" aria-label={t('listen.timer')}>
        <span className="timer-label">{t('listen.timer')}</span>
        {TIMERS.map((minutes) => (
          <button
            key={minutes}
            type="button"
            className={`timer-chip ${timerMinutes === minutes ? 'is-on' : ''}`}
            aria-pressed={timerMinutes === minutes}
            onClick={() => onTimer(timerMinutes === minutes ? null : minutes)}
          >
            {minutes} {t('listen.min')}
          </button>
        ))}
        <button
          type="button"
          className={`timer-chip ${timerMinutes === null ? 'is-on' : ''}`}
          aria-pressed={timerMinutes === null}
          onClick={() => onTimer(null)}
        >
          {t('listen.timerOff')}
        </button>
        <span className="timer-left" role="status" aria-live="polite">
          {timerMinutes !== null && left ? `${t('listen.timerLeft')} ${left}` : ''}
        </span>
      </div>

      <div className="sound-grid">
        {SOUNDS.map((sound) => {
          const value = volumes[sound.id]
          const on = value > 0
          const Icon = sound.Icon
          const mine = mySound === sound.id
          return (
            <div key={sound.id} className={`sound-card ${on ? 'is-on' : ''}`}>
              <button
                type="button"
                className="sound-toggle"
                aria-pressed={on}
                aria-label={`${t(sound.name)} — ${t(sound.desc)}`}
                onClick={() => onVolume(sound.id, on ? 0 : 0.45)}
              >
                <span className="sound-top">
                  <span className="sound-icon">
                    <Icon />
                  </span>
                  <span className="sound-copy">
                    <span className="sound-name">{t(sound.name)}</span>
                    {mine ? <span className="sound-mine">{t('listen.mine')}</span> : null}
                  </span>
                  <span className="sound-dot" aria-hidden="true" />
                </span>
                <span className="sound-desc">{t(sound.desc)}</span>
              </button>
              <div className="sound-foot">
                <Slider
                  compact
                  value={value}
                  onChange={(next) => onVolume(sound.id, next)}
                  label={`${t('sound.volume')}: ${t(sound.name)}`}
                />
                <span className="sound-level" aria-hidden="true">
                  {Math.round(value * 100)}
                </span>
              </div>
              <div className="sound-actions">
                <button
                  type="button"
                  className="mini-btn"
                  aria-label={`${t('listen.soloAria')}: ${t(sound.name)}`}
                  onClick={() => onSolo(sound.id)}
                >
                  {t('listen.solo')}
                </button>
                <button
                  type="button"
                  className={`mini-btn ${mine ? 'is-on' : ''}`}
                  aria-pressed={mine}
                  onClick={() => onMakeMine(sound.id)}
                >
                  {t('listen.makeMine')}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <p className="note">{t('listen.note')}</p>
    </section>
  )
}
