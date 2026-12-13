import { useEffect, useMemo, useRef, useState } from 'react'
import { useT, type Lang } from '../lib/i18n'

const KEY = 'tikho.parents.v1'

type Video = { id: string; title: string }

const VIDEOS: Record<string, Record<Lang, Video[]>> = {
  s1: {
    ru: [
      { id: 'cKiSlwN-KRQ', title: 'Аутизм у ребёнка: почему сенсорная перегрузка не истерика' },
      { id: 'ByX9W6lAuYE', title: 'Сенсорные перегрузки при РАС/СДВГ' },
    ],
    en: [
      { id: 'N12cWb4hjOA', title: "Understanding your child's senses" },
      { id: 'HWJvK_lfWmM', title: 'What is Sensory Processing?' },
    ],
  },
  s2: {
    ru: [
      { id: '7XwGT8uMJKw', title: 'Как общаться с ребенком с РАС. Аутизм.' },
      { id: 'm-nAksXFUYI', title: 'У ребенка аутизм. Как наладить с ним контакт' },
    ],
    en: [
      { id: 'hrEp7WzcE24', title: 'Bonding with Autistic Children' },
      {
        id: 'zLO0WGMzD9c',
        title: 'Communication Tips & Strategies: How to Make and Use Visual Supports',
      },
    ],
  },
  s3: {
    ru: [
      { id: '2Xq9Hu7Nl3M', title: 'визуальное расписание часть 1' },
      { id: 'B7g9SpcQWfo', title: 'Визуальное расписание для детей с аутизмом' },
    ],
    en: [
      { id: 'VSprJpfO6Us', title: 'How to use a visual timetable' },
      { id: 'Jr56lhhZ4Os', title: 'How to Use A Visual Schedule for Children with Autism' },
    ],
  },
  s4: {
    ru: [
      { id: 'qsH8cwTE5dU', title: 'Истерики у ребенка с аутизмом. Что делать?' },
      { id: 'IlRgfrU3bKg', title: 'Сенсорная перегрузка и гиперчувствительность' },
    ],
    en: [
      { id: 'utFUTx-z-xs', title: 'What Sensory Overload Feels Like for Autistic Kids- and How to Help' },
      { id: 'aPknwW8mPAM', title: 'Can you make it to the end?' },
    ],
  },
  s5: {
    ru: [{ id: 'kTInAGoXszg', title: 'Его истерики рушат все наши планы. Аутизм' }],
    en: [
      { id: 'AT6OhBLpZBE', title: 'How To Help My Autistic Child Be Calm' },
      { id: 'HScjwpSGt-o', title: 'One of Coles many meltdowns. The worst part of having a child with autism.' },
    ],
  },
}

const STAGES: { id: string; title: string; steps: { id: string; key: string }[] }[] = [
  {
    id: 's1',
    title: 'parents.s1.title',
    steps: [
      { id: 's1a', key: 'parents.s1a' },
      { id: 's1b', key: 'parents.s1b' },
      { id: 's1c', key: 'parents.s1c' },
    ],
  },
  {
    id: 's2',
    title: 'parents.s2.title',
    steps: [
      { id: 's2a', key: 'parents.s2a' },
      { id: 's2b', key: 'parents.s2b' },
      { id: 's2c', key: 'parents.s2c' },
    ],
  },
  {
    id: 's3',
    title: 'parents.s3.title',
    steps: [
      { id: 's3a', key: 'parents.s3a' },
      { id: 's3b', key: 'parents.s3b' },
      { id: 's3c', key: 'parents.s3c' },
    ],
  },
  {
    id: 's4',
    title: 'parents.s4.title',
    steps: [
      { id: 's4a', key: 'parents.s4a' },
      { id: 's4b', key: 'parents.s4b' },
      { id: 's4c', key: 'parents.s4c' },
    ],
  },
  {
    id: 's5',
    title: 'parents.s5.title',
    steps: [
      { id: 's5a', key: 'parents.s5a' },
      { id: 's5b', key: 'parents.s5b' },
      { id: 's5c', key: 'parents.s5c' },
    ],
  },
]

const TIPS = ['parents.tip1', 'parents.tip2', 'parents.tip3', 'parents.tip4', 'parents.tip5']

const TOTAL = STAGES.reduce((sum, stage) => sum + stage.steps.length, 0)

function loadTicks(): string[] {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

function watchUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`
}

export function ParentsView() {
  const { t, lang } = useT()
  const [ticks, setTicks] = useState<string[]>(loadTicks)
  const [playing, setPlaying] = useState<{ stage: string; video: Video } | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(ticks))
    } catch {
      /* storage blocked: ticks last for this session */
    }
  }, [ticks])

  useEffect(() => {
    if (!playing) return
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPlaying(null)
    }
    window.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [playing])

  const done = useMemo(() => new Set(ticks), [ticks])

  const toggle = (id: string) => {
    setTicks((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    )
  }

  const playlist = playing ? VIDEOS[playing.stage][lang] : []

  return (
    <section className="view" aria-labelledby="parents-title">
      <div className="view-head">
        <p className="eyebrow">{t('parents.eyebrow')}</p>
        <h2 id="parents-title">{t('parents.title')}</h2>
        <p className="lede">{t('parents.lede')}</p>
      </div>

      <div className="parents-progress" role="status">
        <span>{t('parents.progress')}</span>
        <strong>
          {done.size} / {TOTAL}
        </strong>
        <span className="parents-bar" aria-hidden="true">
          <span style={{ width: `${Math.round((done.size / TOTAL) * 100)}%` }} />
        </span>
      </div>

      <div className="parents-today">
        <p className="eyebrow">{t('parents.todayMode')}</p>
        {(() => {
          const step = STAGES.flatMap((stage) =>
            stage.steps.map((item) => ({ stage, step: item }))
          ).find((item) => !done.has(item.step.id))
          return step ? (
            <>
              <h3>{t(step.stage.title)}</h3>
              <p className="parents-today-step">{t(step.step.key)}</p>
              <div className="parents-today-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => toggle(step.step.id)}
                >
                  {t('parents.todayNext')}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() =>
                    document
                      .getElementById('parents-stages')
                      ?.scrollIntoView({ block: 'start' })
                  }
                >
                  {t('parents.todayModeOff')}
                </button>
              </div>
            </>
          ) : (
            <p className="parents-today-step">{t('parents.todayDone')}</p>
          )
        })()}
      </div>

      <div className="parents-stages" id="parents-stages">
        {STAGES.map((stage) => (
          <article key={stage.id} className="parents-stage">
            <h3>{t(stage.title)}</h3>
            <ul>
              {stage.steps.map((step) => (
                <li key={step.id}>
                  <label className="parents-step">
                    <input
                      type="checkbox"
                      checked={done.has(step.id)}
                      onChange={() => toggle(step.id)}
                    />
                    <span>{t(step.key)}</span>
                  </label>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="parents-watch"
              onClick={() => setPlaying({ stage: stage.id, video: VIDEOS[stage.id][lang][0] })}
            >
              <span aria-hidden="true">▶</span> {t('parents.watch')}
            </button>
          </article>
        ))}
      </div>

      <h3 className="parents-tips-title">{t('parents.tipsTitle')}</h3>
      <ul className="parents-tips">
        {TIPS.map((key) => (
          <li key={key}>{t(key)}</li>
        ))}
      </ul>

      {ticks.length > 0 ? (
        <button type="button" className="btn btn-small parents-reset" onClick={() => setTicks([])}>
          {t('parents.reset')}
        </button>
      ) : null}

      {playing ? (
        <div
          className="video-window"
          role="dialog"
          aria-modal="true"
          aria-label={playing.video.title}
          onClick={(event) => {
            if (event.target === event.currentTarget) setPlaying(null)
          }}
        >
          <div className="video-window-inner">
            <div className="video-window-head">
              <p className="eyebrow">{t('parents.watchEyebrow')}</p>
              <button
                ref={closeRef}
                type="button"
                className="video-window-close"
                onClick={() => setPlaying(null)}
                aria-label={t('parents.close')}
              >
                ×
              </button>
            </div>
            <div className="video-frame">
              <iframe
                key={playing.video.id}
                src={`https://www.youtube.com/embed/${playing.video.id}?rel=0&modestbranding=1`}
                title={playing.video.title}
                allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
              />
            </div>
            <h3 className="video-window-title">{playing.video.title}</h3>
            <div className="video-window-foot">
              <p>{t('parents.watchHint')}</p>
              <a
                className="parents-video"
                href={watchUrl(playing.video.id)}
                target="_blank"
                rel="noreferrer noopener"
              >
                {t('parents.openYoutube')} ↗
              </a>
            </div>
            {playlist.length > 1 ? (
              <div className="video-list">
                <p className="eyebrow">{t('parents.moreVideos')}</p>
                {playlist.map((video) => (
                  <button
                    key={video.id}
                    type="button"
                    className={video.id === playing.video.id ? 'video-pick is-active' : 'video-pick'}
                    onClick={() => setPlaying({ stage: playing.stage, video })}
                    aria-current={video.id === playing.video.id}
                  >
                    {video.title}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  )
}
