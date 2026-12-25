import { useEffect, useState } from 'react'
import { collection, limit, orderBy, query } from 'firebase/firestore'
import { db } from '../../shared/firebase'
import { RequireRole } from '../../shared/auth'
import { exportCsv } from '../../shared/exportCsv'
import { useLive } from './useLive'
import { defaultPoll, feedStatus, issueText, timeText } from './feedQuality.js'

const MAX_ISSUES = 100

// The queries live in Monitor so that they never start for a non-admin: the rules would refuse them.
export default function FeedQuality() {
  return <RequireRole roles={['admin']}><Monitor /></RequireRole>
}

function Monitor() {
  const [chosen, setChosen] = useState(null)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000)
    return () => clearInterval(timer)
  }, [])

  const polls = useLive(query(collection(db, 'f1_feedPolls'), orderBy('FP_StartedAt', 'desc'), limit(50)), 'polls')
  const shown = chosen ?? defaultPoll(polls.rows)

  return (
    <section className="card">
      <h2>Feed quality</h2>
      {polls.error ? <p className="error" role="alert">Could not load the feed log: {polls.error}</p>
        : polls.loading ? <p className="muted">Loading…</p>
        : !polls.rows.length ? <p className="muted">No polls yet. They appear here when the feed job runs.</p> : <>
          {feedStatus(polls.rows, now).map(({ category, alert, text }) => (
            <p key={category} className={alert ? 'error' : undefined} role={alert ? 'alert' : undefined}><b>{category}</b>: {text}</p>))}

          <h3>Polls</h3>
          <div style={{ overflow: 'auto', maxHeight: '24rem' }}>
            <table>
              <thead><tr><th>Time</th><th>Feed</th><th>In</th><th>OK</th><th>Rejected</th><th>Complete</th><th></th></tr></thead>
              <tbody>{polls.rows.map((p) => {
                const outage = p.FP_Status === 'outage'
                return (
                  <tr key={p.FP_ID}>
                    <td>{timeText(p.FP_StartedAt)}</td><td>{p.FP_FeedCategory}</td>
                    <td>{p.FP_RecordsReceived}</td><td>{p.FP_RecordsAccepted}</td><td>{p.FP_RecordsRejected}</td>
                    <td>{outage ? 'Failed' : p.FP_CompletenessPct === null ? '-' : `${p.FP_CompletenessPct}%`}</td>
                    <td>{!outage && <button aria-pressed={p.FP_ID === shown.FP_ID} onClick={() => setChosen(p)}
                      aria-label={`Problems in the ${p.FP_FeedCategory} poll at ${timeText(p.FP_StartedAt)}`}>Problems</button>}</td>
                  </tr>)
              })}
              </tbody>
            </table>
          </div>
          <div className="row" style={{ marginTop: '1rem' }}>
            <button onClick={() => exportCsv('feed_polls.csv', polls.rows)}>Export polls CSV</button>
          </div>

          <h3>Problem records</h3>
          {shown ? <Problems poll={shown} /> : <p className="muted">Every poll loaded here failed, so there are no records to show.</p>}
        </>}
    </section>
  )
}

function Problems({ poll }) {
  const issues = useLive(query(collection(db, 'f1_feedPolls', poll.FP_ID, 'ingestionIssues'), orderBy('II_Seq'), limit(MAX_ISSUES)), `issues/${poll.FP_ID}`)
  return <>
    <p className="muted">{poll.FP_FeedCategory}, {timeText(poll.FP_StartedAt)}</p>
    {issues.error ? <p className="error" role="alert">Could not load the problem records: {issues.error}</p>
      : issues.loading ? <p className="muted">Loading…</p>
      : !issues.rows.length ? <p className="muted">No problem records in this poll.</p> : <>
        <ul>{issues.rows.map((i) => <li key={i.II_Seq}>{issueText(i)}</li>)}</ul>
        {issues.rows.length === MAX_ISSUES && <p className="muted">Only the first {MAX_ISSUES} are shown and exported.</p>}
        <button onClick={() => exportCsv(`feed_problems_${poll.FP_ID}.csv`, issues.rows)}>Export problem records CSV</button>
      </>}
  </>
}
