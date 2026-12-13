import { useEffect, useMemo, useRef, useState } from 'react'
import { useT } from '../lib/i18n'
import { PhrasePicto } from '../components/phrase-pictos'
import {
  MAX_PHRASES,
  loadPhrases,
  newPhraseId,
  playAudio,
  recordingSupported,
  savePhrases,
  startRecording,
  type CustomPhrase,
  type PhraseCategory,
  type Recorder,
} from '../lib/phrases'

const BUILT_IN: { key: string; category: PhraseCategory }[] = [
  { key: 'phrase.pause', category: 'need' },
  { key: 'phrase.notNow', category: 'no' },
  { key: 'phrase.noTalk', category: 'no' },
  { key: 'phrase.leave', category: 'need' },
  { key: 'phrase.help', category: 'need' },
  { key: 'phrase.quietPlace', category: 'need' },
  { key: 'phrase.loud', category: 'body' },
  { key: 'phrase.bright', category: 'body' },
  { key: 'phrase.okay', category: 'feel' },
  { key: 'phrase.tooMuch', category: 'overload' },
  { key: 'phrase.noTouch', category: 'overload' },
]

const BASE = import.meta.env.BASE_URL

const CATEGORY_PICTO: Record<string, string> = {
  need: 'help',
  no: 'noTouch',
  feel: 'okay',
  body: 'loud',
  people: 'help',
  overload: 'overload',
}

const CATEGORIES: PhraseCategory[] = ['need', 'no', 'feel', 'body', 'people', 'overload']

export function PhrasesView({
  speechRate,
  onSpeechRate,
}: {
  speechRate: number
  onSpeechRate: (rate: number) => void
}) {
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
  const [category, setCategory] = useState<'all' | PhraseCategory>('all')
  const [addCategory, setAddCategory] = useState<PhraseCategory>('need')
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const closeRef = useRef<HTMLButtonElement | null>(null)

  const speak = (text: string) => {
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = lang === 'ru' ? 'ru-RU' : 'en-US'
    utterance.rate = speechRate
    utterance.pitch = 1
    window.speechSynthesis.speak(utterance)
  }

  const builtIn = useMemo(
    () =>
      BUILT_IN.map((item) => ({
        text: t(item.key),
        category: item.category,
        picto: item.key.replace('phrase.', ''),
      })),
    [t]
  )

  const visibleBuiltIn = builtIn.filter((item) => category === 'all' || item.category === category)
  const visibleCustom = custom.filter((item) => category === 'all' || item.category === category)
  const pinned = custom.filter((item) => item.pinned)
  const rest = visibleCustom.filter((item) => !item.pinned)

  const persist = (next: CustomPhrase[]) => {
    setCustom(next)
    savePhrases(next)
  }

  const open = (phrase: CustomPhrase) => {
    setShown(phrase.text)
    setShownAudio(phrase.audio ?? null)
    if (phrase.audio) playAudio(phrase.audio)
    else if (voice) speak(phrase.text)
  }

  const openBuiltIn = (text: string) => {
    setShown(text)
    setShownAudio(null)
    if (voice) speak(text)
  }

  const replay = () => {
    if (shownAudio) playAudio(shownAudio)
    else if (shown) speak(shown)
  }

  useEffect(() => {
    if (!shown) return
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShown(null)
        return
      }
      if (event.key !== 'Tab' || !dialogRef.current) return
      const items = dialogRef.current.querySelectorAll<HTMLElement>('button, a[href], input')
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shown])

  useEffect(() => {
    if (!shown) return
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [shown])

  const addText = () => {
    const text = draft.trim()
    if (!text) return
    if (custom.length >= MAX_PHRASES) {
      setNotice(t('phrases.limit'))
      return
    }
    persist([...custom, { id: newPhraseId(), text, category: addCategory, createdAt: Date.now() }])
    setDraft('')
    setNotice(null)
  }

  const togglePin = (id: string) => {
    persist(custom.map((item) => (item.id === id ? { ...item, pinned: !item.pinned } : item)))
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
          persist([
            ...custom,
            { id: newPhraseId(), text, audio, category: addCategory, createdAt: Date.now() },
          ])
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

  const phraseButton = (phrase: CustomPhrase) => (
    <button
      key={phrase.id}
      type="button"
      className={`phrase-card is-own ${phrase.pinned ? 'is-pinned' : ''}`}
      onClick={() => open(phrase)}
    >
      <span className="phrase-picto" aria-hidden="true">
        <PhrasePicto name={CATEGORY_PICTO[phrase.category ?? 'need'] ?? 'help'} />
      </span>
      <span className="phrase-text">{phrase.text}</span>
      {phrase.audio ? <span className="phrase-voice">{t('phrases.voice')}</span> : null}
    </button>
  )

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

      <div className="rate-row" role="group" aria-label={t('phrases.rate')}>
        <button
          type="button"
          className="mini-btn"
          onClick={() => onSpeechRate(Math.max(0.7, Math.round((speechRate - 0.1) * 10) / 10))}
          aria-label={t('phrases.slower')}
        >
          −
        </button>
        <span className="rate-value">
          {t('phrases.rate')}: {speechRate.toFixed(1)}×
        </span>
        <button
          type="button"
          className="mini-btn"
          onClick={() => onSpeechRate(Math.min(1.3, Math.round((speechRate + 0.1) * 10) / 10))}
          aria-label={t('phrases.faster')}
        >
          +
        </button>
      </div>

      <div className="chips" role="group" aria-label={t('phrases.cat.all')}>
        <button
          type="button"
          className={`chip ${category === 'all' ? 'is-on' : ''}`}
          aria-pressed={category === 'all'}
          onClick={() => setCategory('all')}
        >
          {t('phrases.cat.all')}
        </button>
        {CATEGORIES.map((item) => (
          <button
            key={item}
            type="button"
            className={`chip ${category === item ? 'is-on' : ''}`}
            aria-pressed={category === item}
            onClick={() => setCategory(item)}
          >
            {t(`phrases.cat.${item}`)}
          </button>
        ))}
      </div>

      {category === 'all' && pinned.length > 0 ? (
        <>
          <p className="eyebrow">{t('phrases.pinned')}</p>
          <div className="phrases-grid">{pinned.map(phraseButton)}</div>
        </>
      ) : null}

      <div className="phrases-grid">
        {visibleBuiltIn.map((phrase) => (
          <button
            key={phrase.text}
            type="button"
            className="phrase-card"
            onClick={() => openBuiltIn(phrase.text)}
          >
            <span className="phrase-picto" aria-hidden="true">
              <img src={`${BASE}phrases/${phrase.picto}.png?v=2`} alt="" width={72} height={72} loading="lazy" />
            </span>
            <span className="phrase-text">{phrase.text}</span>
          </button>
        ))}
        {(category === 'all' ? rest : visibleCustom).map(phraseButton)}
      </div>

      <div className="add-phrase">
        <div className="add-cat" role="group" aria-label={t('phrases.cat.all')}>
          {CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              className={`mini-btn ${addCategory === item ? 'is-on' : ''}`}
              aria-pressed={addCategory === item}
              onClick={() => setAddCategory(item)}
            >
              {t(`phrases.cat.${item}`)}
            </button>
          ))}
        </div>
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

      <p className="hint phrases-record-hint" role="status" aria-live="polite">
        {recording ? t('phrases.recording') : (notice ?? t('phrases.recordHint'))}
      </p>

      {custom.length > 0 ? (
        <div className="custom-list">
          {custom.map((phrase) => (
            <div key={phrase.id} className="custom-item">
              <span className="custom-text">{phrase.text}</span>
              {phrase.category ? (
                <span className="custom-cat">{t(`phrases.cat.${phrase.category}`)}</span>
              ) : null}
              {phrase.audio ? <span className="phrase-voice">{t('phrases.voice')}</span> : null}
              <button
                type="button"
                className={`entry-remove ${phrase.pinned ? 'is-on' : ''}`}
                aria-pressed={Boolean(phrase.pinned)}
                onClick={() => togglePin(phrase.id)}
              >
                {phrase.pinned ? t('phrases.unpin') : t('phrases.pin')}
              </button>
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
        <div
          className="phrase-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={t('phrases.aria')}
          ref={dialogRef}
        >
          <p className="phrase-echo">{shown}</p>
          <div className="phrase-actions">
            <button type="button" className="btn" onClick={replay}>
              {t('phrases.repeat')}
            </button>
            <button
              ref={closeRef}
              type="button"
              className="btn btn-primary"
              onClick={() => setShown(null)}
            >
              {t('phrases.cardClose')}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
