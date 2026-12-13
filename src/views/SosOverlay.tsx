import { useEffect, useRef, useState } from 'react'
import { Breathing, SLOW_PATTERN } from '../components/Breathing'
import { CloseIcon } from '../components/icons'
import { useT } from '../lib/i18n'

export function SosOverlay({
  name,
  phone,
  onCallMissing,
  onGround,
  onClose,
}: {
  name: string
  phone: string
  onCallMissing: () => void
  onGround: () => void
  onClose: () => void
}) {
  const { t } = useT()
  const [seconds, setSeconds] = useState(0)
  const [done, setDone] = useState(false)
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const closeRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key !== 'Tab' || !dialogRef.current) return
      const items = dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])'
      )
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
  }, [onClose])

  useEffect(() => {
    if (seconds <= 0) return
    const handle = window.setTimeout(
      () =>
        setSeconds((value) => {
          const next = value - 1
          if (next === 0) setDone(true)
          return next
        }),
      1000
    )
    return () => window.clearTimeout(handle)
  }, [seconds])

  const callLabel = phone ? `${t('sos.call')} ${name || phone}` : t('sos.call')

  return (
    <div className="sos" role="dialog" aria-modal="true" aria-label={t('sos.aria')} ref={dialogRef}>
      <div className="sos-top">
        <span className="sos-kicker">{t('sos.kicker')}</span>
        <button
          ref={closeRef}
          type="button"
          className="icon-btn"
          onClick={onClose}
          aria-label={t('sos.close')}
        >
          <CloseIcon />
        </button>
      </div>
      <div className="sos-body">
        <h2 className="sos-title">{t('sos.title')}</h2>
        <p className="sos-text">{t('sos.text')}</p>
        <Breathing pattern={SLOW_PATTERN} autoStart compact />
      </div>

      <div className="sos-actions">
        {phone ? (
          <a className="btn sos-call" href={`tel:${phone.replace(/[^\d+]/g, '')}`} aria-label={t('sos.callAria')}>
            {callLabel}
          </a>
        ) : (
          <button type="button" className="btn sos-call is-quiet" onClick={onCallMissing}>
            {t('sos.call')} · {t('sos.noNumber')}
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={onGround}>
          {t('sos.ground')}
        </button>
      </div>

      <div className="sos-pause">
        <h3>{t('sos.pause')}</h3>
        <p>{t('sos.pauseText')}</p>
        {seconds > 0 ? (
          <p className="sos-count" role="status" aria-live="polite">
            {seconds} {t('sos.pauseLeft')}
          </p>
        ) : done ? (
          <p className="sos-count" role="status" aria-live="polite">
            {t('sos.pauseDone')}
          </p>
        ) : null}
        {seconds === 0 ? (
          <button
            type="button"
            className="btn"
            onClick={() => {
              setDone(false)
              setSeconds(60)
            }}
          >
            {done ? t('sos.pauseAgain') : t('sos.pauseStart')}
          </button>
        ) : null}
      </div>

      <button type="button" className="btn sos-exit" onClick={onClose}>
        {t('sos.exit')}
      </button>
    </div>
  )
}
