import { useMemo, useState } from 'react'
import { useT } from '../lib/i18n'

const DEFAULT_PHRASES = [
  'phrase.pause',
  'phrase.notNow',
  'phrase.loud',
  'phrase.noTalk',
  'phrase.leave',
  'phrase.help',
  'phrase.okay',
  'phrase.bright',
  'phrase.quietPlace',
]

const KEY = 'tikho.phrases.v1'

function loadPhrases(): string[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const list = JSON.parse(raw) as string[]
    return Array.isArray(list) ? list.filter((item) => typeof item === 'string') : []
  } catch {
    return []
  }
}

function speak(text: string, lang: 'ru' | 'en') {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = lang === 'ru' ? 'ru-RU' : 'en-US'
  utterance.rate = 0.92
  utterance.pitch = 1
  window.speechSynthesis.speak(utterance)
}

export function PhrasesView() {
  const { t, lang } = useT()
  const [custom, setCustom] = useState<string[]>(loadPhrases)
  const [draft, setDraft] = useState('')
  const [voice, setVoice] = useState(true)
  const [shown, setShown] = useState<string | null>(null)

  const phrases = useMemo(
    () => [...DEFAULT_PHRASES.map((key) => t(key)), ...custom],
    [custom, lang, t]
  )

  const persist = (next: string[]) => {
    setCustom(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* storage blocked */
    }
  }

  const open = (phrase: string) => {
    setShown(phrase)
    if (voice) speak(phrase, lang)
  }

  const add = () => {
    const text = draft.trim()
    if (!text) return
    persist([...custom, text])
    setDraft('')
  }

  return (
    <section className="view" aria-labelledby="phrases-title">
      <div className="view-head">
        <p className="eyebrow">{t('phrases.eyebrow')}</p>
        <h2 id="phrases-title">{t('phrases.title')}</h2>
        <p className="lede">{t('phrases.lede')}</p>
      </div>

      <div className="phrases-toolbar">
        <label className="voice-toggle">
          <input
            type="checkbox"
            checked={voice}
            onChange={(event) => setVoice(event.target.checked)}
          />
          <span>{t('phrases.speak')}</span>
        </label>
        <span className="hint">{t('phrases.speakHint')}</span>
      </div>

      <div className="phrases-grid">
        {phrases.map((phrase) => (
          <button
            key={phrase}
            type="button"
            className="phrase-card"
            onClick={() => open(phrase)}
          >
            {phrase}
          </button>
        ))}
      </div>

      <div className="add-phrase">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') add()
          }}
          placeholder={t('phrases.placeholder')}
          aria-label={t('phrases.placeholder')}
          maxLength={80}
        />
        <button type="button" className="btn" onClick={add}>
          {t('phrases.add')}
        </button>
      </div>

      {custom.length > 0 ? (
        <div className="custom-list">
          {custom.map((phrase) => (
            <button
              key={phrase}
              type="button"
              className="custom-item"
              onClick={() => persist(custom.filter((item) => item !== phrase))}
              aria-label={`${t('phrases.delete')}: ${phrase}`}
            >
              {phrase}
              <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      ) : null}

      {shown ? (
        <div className="phrase-overlay" role="dialog" aria-modal="true" aria-label={t('phrases.aria')}>
          <p className="phrase-echo">{shown}</p>
          <div className="phrase-actions">
            <button type="button" className="btn" onClick={() => speak(shown, lang)}>
              {t('phrases.repeat')}
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setShown(null)}>
              {t('phrases.close')}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
