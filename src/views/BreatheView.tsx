import { Breathing, PATTERNS } from '../components/Breathing'
import { QuietTimer } from '../components/QuietTimer'
import { Card } from '../components/ui'
import { useT } from '../lib/i18n'

export function BreatheView({
  patternId,
  onPattern,
  calm = false,
}: {
  patternId: string
  onPattern: (id: string) => void
  calm?: boolean
}) {
  const { t } = useT()
  const pattern = PATTERNS.find((item) => item.id === patternId) ?? PATTERNS[0]

  return (
    <section className="view" aria-labelledby="breathe-title">
      <div className="view-head">
        <p className="eyebrow">{t('breathe.eyebrow')}</p>
        <h2 id="breathe-title">{t('breathe.title')}</h2>
        <p className="lede">{t('breathe.lede')}</p>
      </div>

      <div className="chips" role="group" aria-label={t('breathe.patternAria')}>
        {PATTERNS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`chip ${item.id === pattern.id ? 'is-on' : ''}`}
            aria-pressed={item.id === pattern.id}
            onClick={() => onPattern(item.id)}
          >
            <span>{t(item.name)}</span>
            <span className="chip-hint">{t(item.hint)}</span>
          </button>
        ))}
      </div>

      <Card className="breath-card">
        <Breathing pattern={pattern} calm={calm} />
      </Card>

      <QuietTimer calm={calm} />

      <p className="note">{t('breathe.note')}</p>
    </section>
  )
}
