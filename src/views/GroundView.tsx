import { useEffect, useRef, useState } from 'react'
import { Card } from '../components/ui'
import { useT } from '../lib/i18n'

const STEPS = [
  { n: 5, title: 'step.see', prompt: 'sp.see' },
  { n: 4, title: 'step.hear', prompt: 'sp.hear' },
  { n: 3, title: 'step.touch', prompt: 'sp.touch' },
  { n: 2, title: 'step.smell', prompt: 'sp.smell' },
  { n: 1, title: 'step.taste', prompt: 'sp.taste' },
]

function GroundingSequence() {
  const { t } = useT()
  const [step, setStep] = useState(0)
  const [counts, setCounts] = useState<number[]>(STEPS.map(() => 0))
  const [completed, setCompleted] = useState(false)
  const current = STEPS[step]
  const done = counts[step] >= current.n

  const tick = (index: number) => {
    setCounts((prev) => {
      const next = [...prev]
      next[step] = next[step] === index + 1 ? index : index + 1
      return next
    })
  }

  const advance = () => {
    if (completed) {
      setCompleted(false)
      setStep(0)
      setCounts(STEPS.map(() => 0))
      return
    }
    if (step < STEPS.length - 1) setStep(step + 1)
    else setCompleted(true)
  }

  const progress = completed
    ? 1
    : (step + Math.min(counts[step], current.n) / current.n) / STEPS.length

  return (
    <Card className="ground-card">
      <div className="card-head">
        <div>
          <p className="kicker">5-4-3-2-1</p>
          <h3>{t('seq.title')}</h3>
        </div>
        <span className="step-count">
          {step + 1} / {STEPS.length}
        </span>
      </div>

      <div className="ground-body">
        <p className="ground-big" aria-hidden="true">
          {current.n}
        </p>
        <div>
          <p className="ground-title">{t(current.title)}</p>
          <p className="ground-prompt">{t(current.prompt)}</p>
        </div>
      </div>

      <div className="dots" role="group" aria-label={t('seq.marks')}>
        {Array.from({ length: current.n }).map((_, index) => (
          <button
            key={index}
            type="button"
            className={`dot ${counts[step] > index ? 'is-on' : ''}`}
            aria-label={`${t('seq.mark')} ${index + 1} / ${current.n}`}
            aria-pressed={counts[step] > index}
            onClick={() => tick(index)}
          />
        ))}
      </div>

      <div className="progress" aria-hidden="true">
        <span style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>

      <div className="card-actions">
        <button type="button" className={`btn ${completed ? 'btn-primary' : ''}`} onClick={advance}>
          {completed
            ? t('seq.restart')
            : step === STEPS.length - 1
              ? t('seq.finish')
              : t('seq.next')}
        </button>
        {completed ? <span className="hint">{t('seq.done')}</span> : null}
        {done && !completed ? <span className="hint">{t('seq.gently')}</span> : null}
      </div>
    </Card>
  )
}

function HoldTool({ haptics }: { haptics: boolean }) {
  const { t } = useT()
  const DURATION = 20
  const [progress, setProgress] = useState(0)
  const [holding, setHolding] = useState(false)
  const startRef = useRef(0)
  const timerRef = useRef(0)

  const stop = () => {
    window.clearInterval(timerRef.current)
    setHolding(false)
    setProgress(0)
  }

  const begin = () => {
    window.clearInterval(timerRef.current)
    startRef.current = performance.now()
    setHolding(true)
    if (haptics) navigator.vibrate?.(15)
    timerRef.current = window.setInterval(() => {
      const value = Math.min(1, (performance.now() - startRef.current) / (DURATION * 1000))
      setProgress(value)
      if (value >= 1) {
        window.clearInterval(timerRef.current)
        setHolding(false)
        if (haptics) navigator.vibrate?.([30, 60, 30])
      }
    }, 100)
  }

  useEffect(() => () => window.clearInterval(timerRef.current), [])

  const complete = progress >= 1

  return (
    <Card className="ground-card">
      <div className="card-head">
        <div>
          <p className="kicker">{t('hold.kicker')}</p>
          <h3>{t('hold.title')}</h3>
        </div>
        <span className="step-count">
          {DURATION} {t('hold.sec')}
        </span>
      </div>
      <p className="ground-prompt">{t('hold.prompt')}</p>
      <div className="hold-wrap">
        <button
          type="button"
          className="hold-target"
          style={{
            background: `conic-gradient(var(--accent) ${Math.round(progress * 360)}deg, var(--line) 0deg)`,
          }}
          onPointerDown={begin}
          onPointerUp={stop}
          onPointerLeave={stop}
          onPointerCancel={stop}
          aria-label={t('hold.aria')}
        >
          <span className="hold-inner">
            {complete
              ? t('hold.done')
              : holding
                ? Math.max(0, Math.ceil(DURATION * (1 - progress)))
                : t('hold.hold')}
          </span>
        </button>
      </div>
    </Card>
  )
}

function VisualTool() {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Card className="ground-card">
        <div className="card-head">
          <div>
            <p className="kicker">{t('vis.kicker')}</p>
            <h3>{t('vis.title')}</h3>
          </div>
        </div>
        <p className="ground-prompt">{t('vis.prompt')}</p>
        <div className="card-actions">
          <button type="button" className="btn" onClick={() => setOpen(true)}>
            {t('vis.watch')}
          </button>
        </div>
      </Card>
      {open ? (
        <button
          type="button"
          className="visual-mode"
          onClick={() => setOpen(false)}
          aria-label={t('vis.exit')}
        >
          <span className="blob blob-a" aria-hidden="true" />
          <span className="blob blob-b" aria-hidden="true" />
          <span className="blob blob-c" aria-hidden="true" />
          <span className="visual-hint">{t('vis.hint')}</span>
        </button>
      ) : null}
    </>
  )
}

export function GroundView({ haptics }: { haptics: boolean }) {
  const { t } = useT()
  return (
    <section className="view" aria-labelledby="ground-title">
      <div className="view-head">
        <p className="eyebrow">{t('ground.eyebrow')}</p>
        <h2 id="ground-title">{t('ground.title')}</h2>
        <p className="lede">{t('ground.lede')}</p>
      </div>
      <div className="ground-grid">
        <GroundingSequence />
        <HoldTool haptics={haptics} />
        <VisualTool />
      </div>
    </section>
  )
}
