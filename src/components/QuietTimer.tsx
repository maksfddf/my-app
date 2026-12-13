import { useEffect, useState, type CSSProperties } from 'react'
import { Card } from './ui'
import { useT } from '../lib/i18n'

const OPTIONS = [30, 60, 120]

export function QuietTimer({ calm = false }: { calm?: boolean }) {
  const { t } = useT()
  const [total, setTotal] = useState(60)
  const [left, setLeft] = useState<number | null>(null)

  const running = left !== null && left > 0
  const done = left === 0

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      setLeft((value) => (value === null ? null : Math.max(0, value - 1)))
    }, 1000)
    return () => window.clearInterval(id)
  }, [running])

  const ratio = left === null ? 1 : left / total
  const shown = left ?? total
  const label = done
    ? t('timer.done')
    : `${Math.floor(shown / 60)}:${String(shown % 60).padStart(2, '0')}`

  return (
    <Card className="timer-card">
      <div className="timer-head">
        <div>
          <p className="eyebrow">{t('timer.eyebrow')}</p>
          <h3>{t('timer.title')}</h3>
        </div>
        <div className="chips timer-options" role="group" aria-label={t('timer.length')}>
          {OPTIONS.map((seconds) => (
            <button
              key={seconds}
              type="button"
              className={`chip ${total === seconds ? 'is-on' : ''}`}
              aria-pressed={total === seconds}
              disabled={running}
              onClick={() => {
                setTotal(seconds)
                setLeft(null)
              }}
            >
              {t(`timer.${seconds}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="timer-body">
        <div
          className={`timer-ring ${running ? 'is-running' : ''} ${done ? 'is-done' : ''}`}
          style={{ '--timer-left': ratio } as CSSProperties}
          role="timer"
          aria-label={label}
        >
          <span className="timer-count">{label}</span>
        </div>
        <div className="timer-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setLeft(running ? null : total)}
          >
            {running ? t('timer.stop') : done ? t('timer.again') : t('timer.start')}
          </button>
          <p className="hint">{calm ? t('timer.hintCalm') : t('timer.hint')}</p>
        </div>
      </div>
    </Card>
  )
}
