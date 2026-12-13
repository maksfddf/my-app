import { useMemo, useState } from 'react'
import { useT } from '../lib/i18n'
import {
  MAX_PHRASES,
  loadPhrases,
  newPhraseId,
  playAudio,
  recordingSupported,
  savePhrases,
  startRecording,
  type CustomPhrase,
  type Recorder,
} from '../lib/phrases'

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
  const [custom, setCustom] = useState<CustomPhrase[]>(loadPhrases)
  const [draft, setDraft] = useState('')
  const [voice, setVoice] = useState(true)
  const [shown, setShown] = useState<string | null>(null)
  const [shownAudio, setShownAudio] = useState<string | null>(null)
  const [recorder, setRecorder] = useState<Recorder | null>(null)
  const [recording, setRecording] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const builtIn = useMemo(() => DEFAULT_PHRASES.map((key) => t(key)), [t])

  const persist = (next: CustomPhrase[]) => {
    setCustom(next)
    savePhrases(next)
  }

  const open = (phrase: CustomPhrase) => {
    setShown(phrase.text)
    setShownAudio(phrase.audio ?? null)
    if (phrase.audio) playAudio(phrase.audio)
    else if (voice) speak(phrase.text, lang)
  }

  const openBuiltIn = (text: string) => {
    setShown(text)
    setShownAudio(null)
    if (voice) speak(text, lang)
  }

  const replay = () => {
    if (shownAudio) playAudio(shownAudio)
    else if (shown) speak(shown, lang)
  }

  const addText = () => {
    const text = draft.trim()
    if (!text) return
    if (custom.length >= MAX_PHRASES) {
      setNotice(t('phrases.limit'))
      return
    }
    persist([...custom, { id: newPhraseId(), text, createdAt: Date.now() }])
    setDraft('')
    setNotice(null)
  }

  const toggleRecording = async () => {
    if (recording && recorder) {
      setRecording(false)
      setBusy(true)
      try {
        const audio = await recorder.stop()
        const base = custom.filter((item) => item.audio).length + 1
        const text = draft.trim() || `${t('phrases.voiceName')} ${base}`
        if (custom.length >= MAX_PHRASES) {
          setNotice(t('phrases.limit'))
        } else {
          persist([...custom, { id: newPhraseId(), text, audio, createdAt: Date.now() }])
          setDraft('')
          setNotice(null)
        }
      } catch (error) {
        setNotice(
          error instanceof Error && error.message === 'too-large'
            ? t('phrases.tooLong')
            : t('phrases.recordFailed')
        )
      } finally {
        setRecorder(null)
        setBusy(false)
      }
      return
    }

    if (!recordingSupported()) {
      setNotice(t('phrases.micUnavailable'))
      return
    }

    setBusy(true)
    setNotice(null)
    try {
      const next = await startRecording()
      setRecorder(next)
      setRecording(true)
    } catch (error) {
      const denied =
        error instanceof Error &&
        (error.name === 'NotAllowedError' || error.name === 'SecurityError')
      setNotice(denied ? t('phrases.micDenied') : t('phrases.micUnavailable'))
    } finally {
      setBusy(false)
    }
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
        {builtIn.map((phrase) => (
          <button key={phrase} type="button" className="phrase-card" onClick={() => openBuiltIn(phrase)}>
            {phrase}
          </button>
        ))}
        {custom.map((phrase) => (
          <button key={phrase.id} type="button" className="phrase-card is-own" onClick={() => open(phrase)}>
            {phrase.text}
            {phrase.audio ? <span className="phrase-voice">{t('phrases.voice')}</span> : null}
          </button>
        ))}
      </div>

      <div className="add-phrase">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') addText()
          }}
          placeholder={t('phrases.placeholder')}
          aria-label={t('phrases.placeholder')}
          maxLength={80}
        />
        <button type="button" className="btn" onClick={addText}>
          {t('phrases.add')}
        </button>
        <button
          type="button"
          className={`btn ${recording ? 'btn-primary' : ''}`}
          onClick={toggleRecording}
          disabled={busy}
          aria-pressed={recording}
        >
          {recording ? t('phrases.stop') : t('phrases.record')}
        </button>
      </div>

      <p className="hint phrases-record-hint" role="status">
        {recording ? t('phrases.recording') : (notice ?? t('phrases.recordHint'))}
      </p>

      {custom.length > 0 ? (
        <div className="custom-list">
          {custom.map((phrase) => (
            <div key={phrase.id} className="custom-item">
              <span className="custom-text">{phrase.text}</span>
              {phrase.audio ? <span className="phrase-voice">{t('phrases.voice')}</span> : null}
              {confirmId === phrase.id ? (
                <span className="entry-confirm">
                  <span>{t('phrases.confirm')}</span>
                  <button
                    type="button"
                    className="btn btn-small"
                    onClick={() => {
                      persist(custom.filter((item) => item.id !== phrase.id))
                      setConfirmId(null)
                    }}
                  >
                    {t('phrases.confirmYes')}
                  </button>
                  <button type="button" className="btn btn-small" onClick={() => setConfirmId(null)}>
                    {t('phrases.confirmNo')}
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="entry-remove"
                  onClick={() => setConfirmId(phrase.id)}
                  aria-label={`${t('phrases.delete')}: ${phrase.text}`}
                >
                  <span className="entry-remove-x" aria-hidden="true">×</span>
                  <span>{t('phrases.delete')}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      ) : null}

      {shown ? (
        <div className="phrase-overlay" role="dialog" aria-modal="true" aria-label={t('phrases.aria')}>
          <p className="phrase-echo">{shown}</p>
          <div className="phrase-actions">
            <button type="button" className="btn" onClick={replay}>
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
