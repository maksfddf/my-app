import { useState } from 'react'
import {
  formatStamp,
  HELP_KEYS,
  loadEntries,
  MOODS,
  newEntry,
  saveEntries,
  type JournalEntry,
  type MoodFace,
  type MoodId,
} from '../lib/journal'
import { useT } from '../lib/i18n'
import { Card } from '../components/ui'

const WEEK = 7 * 24 * 60 * 60 * 1000

function Face({ mood }: { mood: MoodFace }) {
  return <img src={mood.img} alt="" width={30} height={30} loading="lazy" />
}

export function JournalView() {
  const { t, lang } = useT()
  const [entries, setEntries] = useState<JournalEntry[]>(loadEntries)
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const persist = (next: JournalEntry[]) => {
    setEntries(next)
    saveEntries(next)
  }

  const logNow = () => persist([newEntry(), ...entries])

  const moodFace = (id: MoodId) => MOODS.find((mood) => mood.id === id)

  const toggleHelp = (id: string, tag: string) => {
    persist(
      entries.map((entry) =>
        entry.id === id
          ? {
              ...entry,
              helps: entry.helps.includes(tag)
                ? entry.helps.filter((item) => item !== tag)
                : [...entry.helps, tag],
            }
          : entry
      )
    )
  }

  const remove = (id: string) => persist(entries.filter((entry) => entry.id !== id))

  const weekCount = entries.filter((entry) => Date.now() - entry.ts < WEEK).length
  const topHelp = (() => {
    const tally = new Map<string, number>()
    entries.forEach((entry) => entry.helps.forEach((tag) => tally.set(tag, (tally.get(tag) ?? 0) + 1)))
    let best: string | null = null
    let bestCount = 0
    tally.forEach((count, tag) => {
      if (count > bestCount) {
        best = tag
        bestCount = count
      }
    })
    return best
  })()

  return (
    <section className="view" aria-labelledby="journal-title">
      <div className="view-head">
        <p className="eyebrow">{t('journal.eyebrow')}</p>
        <h2 id="journal-title">{t('journal.title')}</h2>
        <p className="lede">{t('journal.lede')}</p>
      </div>

      <Card className="journal-top">
        <div className="journal-stats">
          <div>
            <p className="kicker">{t('journal.week')}</p>
            <p className="big-num">{weekCount}</p>
          </div>
          <div>
            <p className="kicker">{t('journal.top')}</p>
            <p className="journal-help-top">
              {topHelp ? t(`tag.${topHelp}`) : t('journal.nodata')}
            </p>
          </div>
        </div>
        <button type="button" className="btn btn-primary" onClick={logNow}>
          {t('journal.log')}
        </button>
      </Card>

      {entries.length === 0 ? (
        <p className="empty">{t('journal.empty')}</p>
      ) : (
        <ul className="entries">
          {entries.map((entry) => (
            <li key={entry.id} className="entry">
              <div className="entry-head">
                {entry.mood && moodFace(entry.mood) ? (
                  <span className="entry-face">
                    <Face mood={moodFace(entry.mood)!} />
                    <span className="entry-mood">{t(`mood.${entry.mood}`)}</span>
                  </span>
                ) : null}
                <span className="entry-time">{formatStamp(entry.ts, lang)}</span>
                {confirmId === entry.id ? (
                  <div className="entry-confirm" role="group" aria-label={t('journal.confirm')}>
                    <span>{t('journal.confirm')}</span>
                    <button type="button" className="chip is-on" onClick={() => remove(entry.id)}>
                      {t('journal.confirmYes')}
                    </button>
                    <button type="button" className="chip" onClick={() => setConfirmId(null)}>
                      {t('journal.confirmNo')}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="entry-remove"
                    onClick={() => setConfirmId(entry.id)}
                    aria-label={t('journal.delete')}
                  >
                    <span className="entry-remove-x" aria-hidden="true">×</span>
                    <span>{t('journal.delete')}</span>
                  </button>
                )}
              </div>
              <div className="entry-tags" role="group" aria-label={t('journal.top')}>
                {HELP_KEYS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`tag ${entry.helps.includes(tag) ? 'is-on' : ''}`}
                    aria-pressed={entry.helps.includes(tag)}
                    onClick={() => toggleHelp(entry.id, tag)}
                  >
                    {t(`tag.${tag}`)}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
