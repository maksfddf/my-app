import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useT } from '../lib/i18n'
import { hasWebGL } from '../lib/webgl'
import { SceneBoundary } from './SceneBoundary'

const BreathCanvas = lazy(() =>
  import('../three/Scene3D').then((module) => ({ default: module.BreathCanvas }))
)

export type PhaseKind = 'inhale' | 'hold' | 'exhale'

export interface BreathPhase {
  kind: PhaseKind
  seconds: number
}

export interface BreathPattern {
  id: string
  name: string
  hint: string
  phases: BreathPhase[]
}

export const PATTERNS: BreathPattern[] = [
  {
    id: 'box',
    name: 'breathe.box',
    hint: 'breathe.boxHint',
    phases: [
      { kind: 'inhale', seconds: 4 },
      { kind: 'hold', seconds: 4 },
      { kind: 'exhale', seconds: 4 },
      { kind: 'hold', seconds: 4 },
    ],
  },
  {
    id: '478',
    name: 'breathe.478',
    hint: 'breathe.478Hint',
    phases: [
      { kind: 'inhale', seconds: 4 },
      { kind: 'hold', seconds: 7 },
      { kind: 'exhale', seconds: 8 },
    ],
  },
  {
    id: 'slow',
    name: 'breathe.slow',
    hint: 'breathe.slowHint',
    phases: [
      { kind: 'inhale', seconds: 6 },
      { kind: 'exhale', seconds: 6 },
    ],
  },
]

export const SLOW_PATTERN = PATTERNS[2]

function scaleFor(phases: BreathPhase[], index: number): number {
  const phase = phases[index]
  if (phase.kind === 'inhale') return 1
  if (phase.kind === 'exhale') return 0.68
  for (let i = index - 1; i >= 0; i -= 1) {
    if (phases[i].kind === 'inhale') return 1
    if (phases[i].kind === 'exhale') return 0.68
  }
  return 0.68
}

export function Breathing({
  pattern,
  autoStart = false,
  compact = false,
  calm = false,
}: {
  pattern: BreathPattern
  autoStart?: boolean
  compact?: boolean
  calm?: boolean
}) {
  const { t } = useT()
  const [running, setRunning] = useState(autoStart)
  const [elapsed, setElapsed] = useState(0)
  const elapsedRef = useRef(0)

  useEffect(() => {
    elapsedRef.current = 0
    setElapsed(0)
  }, [pattern.id])

  useEffect(() => {
    if (!running) return
    const start = performance.now() - elapsedRef.current * 1000
    const id = window.setInterval(() => {
      const next = (performance.now() - start) / 1000
      elapsedRef.current = next
      setElapsed(next)
    }, 100)
    return () => window.clearInterval(id)
  }, [running])

  const total = useMemo(
    () => pattern.phases.reduce((sum, phase) => sum + phase.seconds, 0),
    [pattern]
  )

  const { index, remaining } = useMemo(() => {
    let offset = elapsed % total
    for (let i = 0; i < pattern.phases.length; i += 1) {
      const phase = pattern.phases[i]
      if (offset < phase.seconds) return { index: i, remaining: phase.seconds - offset }
      offset -= phase.seconds
    }
    return { index: 0, remaining: pattern.phases[0].seconds }
  }, [elapsed, pattern, total])

  const phase = pattern.phases[index]
  const target = running ? scaleFor(pattern.phases, index) : 0.68
  const duration = running ? phase.seconds : 1.2
  const cycles = Math.floor(elapsed / total)

  const toggle = () => {
    if (running) {
      elapsedRef.current = 0
      setElapsed(0)
      setRunning(false)
    } else {
      setRunning(true)
    }
  }

  return (
    <div className={`breath ${compact ? 'breath-compact' : ''}`}>
      <div className="breath-wrap">
        <div className="breath-ring" aria-hidden="true" />
        {!compact && hasWebGL() ? (
          <div className="breath-stage" aria-hidden="true">
            <span className="breath-stage-glow" />
            <SceneBoundary
              fallback={
                <div
                  className="breath-orb"
                  style={{ transform: `scale(${target})`, transitionDuration: `${duration}s` }}
                />
              }
            >
              <Suspense
                fallback={
                  <div
                    className="breath-orb"
                    style={{ transform: `scale(${target})`, transitionDuration: `${duration}s` }}
                  />
                }
              >
                <BreathCanvas calm={calm} target={target} duration={duration} running={running} />
              </Suspense>
            </SceneBoundary>
          </div>
        ) : (
          <div
            className="breath-orb"
            style={{ transform: `scale(${target})`, transitionDuration: `${duration}s` }}
            aria-hidden="true"
          />
        )}
      </div>
      <div className="breath-readout">
        <p className="breath-phase" aria-live="polite">
          {running ? t(`breathe.${phase.kind}`) : t('breathe.ready')}
        </p>
        <p className="breath-count" aria-hidden="true">
          {running ? Math.ceil(remaining) : t(pattern.hint)}
        </p>
        {running && cycles > 0 ? (
          <p className="breath-cycles" aria-hidden="true">
            {t('breathe.rounds')} {cycles}
          </p>
        ) : null}
      </div>
      <button type="button" className="btn btn-primary" onClick={toggle}>
        {running ? t('breathe.pause') : t('breathe.start')}
      </button>
    </div>
  )
}
