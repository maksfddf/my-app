import { DEFAULTS, type Settings, type ThemeId } from '../lib/settings'
import { useT } from '../lib/i18n'
import { Card, Slider, Toggle } from '../components/ui'

const THEMES: { id: ThemeId; key: string; bg: string; accent: string }[] = [
  { id: 'quiet', key: 'theme.quiet', bg: '#0a0a0b', accent: '#d8d2c8' },
  { id: 'day', key: 'theme.day', bg: '#fffaf2', accent: '#d9824a' },
  { id: 'night', key: 'theme.night', bg: '#231d18', accent: '#f0b27a' },
  { id: 'mist', key: 'theme.mist', bg: '#172428', accent: '#a3c9cf' },
  { id: 'peat', key: 'theme.peat', bg: '#1d1f16', accent: '#c9d29a' },
  { id: 'mono', key: 'theme.mono', bg: '#1d1c1b', accent: '#cfcac3' },
]

const SCALES = [
  { value: 1, key: 'scale.default' },
  { value: 1.3, key: 'scale.larger' },
  { value: 1.5, key: 'scale.largest' },
]

export function SettingsView({
  settings,
  update,
}: {
  settings: Settings
  update: (patch: Partial<Settings>) => void
}) {
  const { t } = useT()

  return (
    <section className="view" aria-labelledby="settings-title">
      <div className="view-head">
        <p className="eyebrow">{t('settings.eyebrow')}</p>
        <h2 id="settings-title">{t('settings.title')}</h2>
        <p className="lede">{t('settings.lede')}</p>
      </div>

      <Card>
        <p className="kicker">{t('settings.theme')}</p>
        <div className="theme-grid">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              className={`theme-swatch ${settings.theme === theme.id ? 'is-on' : ''}`}
              aria-pressed={settings.theme === theme.id}
              onClick={() => update({ theme: theme.id })}
            >
              <span className="swatch-preview" style={{ background: theme.bg }}>
                <span className="swatch-dot" style={{ background: theme.accent }} />
              </span>
              <span>{t(theme.key)}</span>
            </button>
          ))}
        </div>
      </Card>

      <Card className="setting-card">
        <div className="setting-row">
          <div>
            <p className="setting-name">{t('settings.lang')}</p>
            <p className="setting-desc">{t('settings.langDesc')}</p>
          </div>
        </div>
        <div className="segmented" role="group" aria-label={t('settings.lang')}>
          <button
            type="button"
            className={`seg ${settings.lang === 'ru' ? 'is-on' : ''}`}
            aria-pressed={settings.lang === 'ru'}
            onClick={() => update({ lang: 'ru' })}
          >
            Русский
          </button>
          <button
            type="button"
            className={`seg ${settings.lang === 'en' ? 'is-on' : ''}`}
            aria-pressed={settings.lang === 'en'}
            onClick={() => update({ lang: 'en' })}
          >
            English
          </button>
        </div>

        <div className="setting-row">
          <div>
            <p className="setting-name">{t('settings.dim')}</p>
            <p className="setting-desc">{t('settings.dimDesc')}</p>
          </div>
          <span className="setting-value">{Math.round(settings.dim * 100)}%</span>
        </div>
        <Slider
          value={settings.dim / 0.4}
          onChange={(value) => update({ dim: value * 0.4 })}
          label={t('settings.dim')}
        />

        <div className="setting-row">
          <div>
            <p className="setting-name">{t('settings.textSize')}</p>
            <p className="setting-desc">{t('settings.textSizeDesc')}</p>
          </div>
        </div>
        <div className="segmented" role="group" aria-label={t('settings.textSize')}>
          {SCALES.map((scale) => (
            <button
              key={scale.value}
              type="button"
              className={`seg ${Math.abs(settings.fontScale - scale.value) < 0.001 ? 'is-on' : ''}`}
              aria-pressed={Math.abs(settings.fontScale - scale.value) < 0.001}
              onClick={() => update({ fontScale: scale.value })}
            >
              {t(scale.key)}{' '}
              <span className="seg-num">{scale.value === 1 ? '1' : scale.value}</span>
            </button>
          ))}
        </div>

        <div className="setting-row">
          <div>
            <p className="setting-name">{t('settings.motion')}</p>
            <p className="setting-desc">{t('settings.motionDesc')}</p>
          </div>
          <Toggle
            checked={settings.reduceMotion}
            onChange={(value) => update({ reduceMotion: value })}
            label={t('settings.motion')}
          />
        </div>

        <div className="setting-row">
          <div>
            <p className="setting-name">{t('settings.ambient')}</p>
            <p className="setting-desc">{t('settings.ambientDesc')}</p>
          </div>
          <Toggle
            checked={settings.ambient}
            onChange={(value) => update({ ambient: value })}
            label={t('settings.ambient')}
          />
        </div>

        <div className="setting-row">
          <div>
            <p className="setting-name">{t('settings.haptics')}</p>
            <p className="setting-desc">{t('settings.hapticsDesc')}</p>
          </div>
          <Toggle
            checked={settings.haptics}
            onChange={(value) => update({ haptics: value })}
            label={t('settings.haptics')}
          />
        </div>
      </Card>

      <Card className="setting-card">
        <div className="setting-row">
          <div>
            <p className="setting-name">{t('settings.sos')}</p>
            <p className="setting-desc">{t('settings.sosDesc')}</p>
          </div>
        </div>
        <label className="field">
          <span>{t('settings.sosName')}</span>
          <input
            value={settings.sosName}
            maxLength={40}
            onChange={(event) => update({ sosName: event.target.value })}
          />
        </label>
        <label className="field">
          <span>{t('settings.sosPhone')}</span>
          <input
            value={settings.sosPhone}
            inputMode="tel"
            maxLength={24}
            placeholder="+7 …"
            onChange={(event) => update({ sosPhone: event.target.value })}
          />
        </label>
      </Card>

      <Card className="about-card">
        <p className="setting-name">{t('settings.never')}</p>
        <ul className="plain-list">
          <li>{t('settings.never1')}</li>
          <li>{t('settings.never2')}</li>
          <li>{t('settings.never3')}</li>
          <li>{t('settings.never4')}</li>
        </ul>
        <p className="hint">{t('settings.credits')}</p>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            update({ ...DEFAULTS, lang: settings.lang, reduceMotion: settings.reduceMotion })
          }}
        >
          {t('settings.reset')}
        </button>
      </Card>
    </section>
  )
}
