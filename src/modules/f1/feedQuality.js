// UC-1.1 Monitor feed quality: works out what to tell the admin from the poll log. Polls always come newest first.
const STALE_MS = 2 * 60000
const DOWN_AFTER = 3 // E1: outages in a row before the feed counts as down

export const timeText = (timestamp) => timestamp.toDate().toLocaleString()

const isOutage = (poll) => poll.FP_Status === 'outage'
const outcome = (poll) =>
  isOutage(poll) ? 'failed' : poll.FP_CompletenessPct === null ? 'no records received' : `${poll.FP_CompletenessPct}% complete`

// One line per feed category: { category, alert, text }. The feeds are polled in turn, so each is judged only on its own polls.
export function feedStatus(polls, now) {
  const categories = [...new Set(polls.map((p) => p.FP_FeedCategory))].sort()
  return categories.map((category) => ({ category, ...statusOf(polls.filter((p) => p.FP_FeedCategory === category), now) }))
}

function statusOf(polls, now) {
  const last = polls[0]
  const time = timeText(last.FP_StartedAt)
  // Checked first: the job runs only for tests and demos, so an old result must not look live.
  if (now - last.FP_StartedAt.toMillis() > STALE_MS)
    return { alert: false, text: `The feed job is not running now. Last poll: ${time}, ${outcome(last)}.` }

  if (isOutage(last)) {
    const answered = polls.findIndex((p) => !isOutage(p))
    const failed = answered < 0 ? polls.length : answered
    if (failed < DOWN_AFTER) return { alert: false, text: 'The last poll failed, trying again.' }
    const good = polls.find((p) => p.FP_Status === 'ok')
    return {
      alert: true,
      text: `The live feed is down. ${failed} polls in a row failed. ${good ? `Last good poll: ${timeText(good.FP_StartedAt)}.` : 'There is no good poll among the ones loaded here.'}`,
    }
  }
  if (last.FP_Status === 'low completeness') // Alt 2.1
    return { alert: true, text: `Data quality is low: ${last.FP_CompletenessPct}%. ${last.FP_RecordsRejected} of ${last.FP_RecordsReceived} records were rejected at ${time}. The target is 95%.` }
  return { alert: false, text: `Last poll: OK, ${time}, ${outcome(last)}` }
}

export const defaultPoll = (polls) => polls.find((p) => p.FP_RecordsRejected > 0) ?? polls.find((p) => !isOutage(p))

export const issueText = ({ II_VehicleRef, II_IssueType, II_MissingFields }) =>
  `Bus ${II_VehicleRef}: ${II_IssueType === 'missing field' ? `rejected, missing ${II_MissingFields}` : II_IssueType}`
