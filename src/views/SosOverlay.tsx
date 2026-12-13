import { useEffect } from 'react'
import { Breathing, SLOW_PATTERN } from '../components/Breathing'
import { CloseIcon } from '../components/icons'
import { useT } from '../lib/i18n'

export function SosOverlay({ onClose }: { onClose: () => void }) {
  const { t } = useT()

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="sos" role="dialog" aria-modal="true" aria-label={t('sos.aria')}>
      <div className="sos-top">
        <span className="sos-kicker">{t('sos.kicker')}</span>
        <button type="button" className="icon-btn" onClick={onClose} aria-label={t('sos.close')}>
          <CloseIcon />
        </button>
      </div>
      <div className="sos-body">
        <h2 className="sos-title">{t('sos.title')}</h2>
        <p className="sos-text">{t('sos.text')}</p>
        <Breathing pattern={SLOW_PATTERN} autoStart compact />
      </div>
      <button type="button" className="btn sos-exit" onClick={onClose}>
        {t('sos.exit')}
      </button>
    </div>
  )
}
