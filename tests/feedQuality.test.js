import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defaultPoll, feedStatus, issueText, timeText } from '../src/modules/f1/feedQuality.js'

const now = Date.now()
const at = (secondsAgo) => ({ toMillis: () => now - secondsAgo * 1000, toDate: () => new Date(now - secondsAgo * 1000) })
const time = (secondsAgo) => timeText(at(secondsAgo))
const poll = (category, secondsAgo, FP_Status, received, rejected, pct) => ({
  FP_ID: `${category}_${secondsAgo}`, FP_FeedCategory: category, FP_StartedAt: at(secondsAgo), FP_Status,
  FP_RecordsReceived: received, FP_RecordsAccepted: received - rejected, FP_RecordsRejected: rejected, FP_CompletenessPct: pct,
})
const ok = (c, s) => poll(c, s, 'ok', 2, 0, 100)
const low = (c, s) => poll(c, s, 'low completeness', 2, 1, 50)
const outage = (c, s) => poll(c, s, 'outage', 0, 0, null)
const only = (...polls) => {
  const [{ alert, text }, ...others] = feedStatus(polls, now)
  assert.equal(others.length, 0)
  return { alert, text }
}

test('each category is judged on its own polls when they are interleaved', () => {
  const polls = [ok('kl', 1), outage('mrt', 2), ok('kl', 31), outage('mrt', 32), ok('kl', 61), outage('mrt', 62), ok('kl', 91), ok('mrt', 92)]
  assert.deepEqual(feedStatus(polls, now), [
    { category: 'kl', alert: false, text: `Last poll: OK, ${time(1)}, 100% complete` },
    { category: 'mrt', alert: true, text: `The live feed is down. 3 polls in a row failed. Last good poll: ${time(92)}.` },
  ])
})

test('Alt 2.1: low completeness is an alert with the numbers', () => {
  assert.deepEqual(only(low('kl', 5), ok('kl', 35)),
    { alert: true, text: `Data quality is low: 50%. 1 of 2 records were rejected at ${time(5)}. The target is 95%.` })
})

test('E1: one or two outages are still being retried, three are an alert', () => {
  const retrying = { alert: false, text: 'The last poll failed, trying again.' }
  assert.deepEqual(only(outage('kl', 5), ok('kl', 35)), retrying)
  assert.deepEqual(only(outage('kl', 5), outage('kl', 35), ok('kl', 65)), retrying)
  assert.equal(only(outage('kl', 5), outage('kl', 35), outage('kl', 65), ok('kl', 95)).alert, true)
})

test('a good poll after an outage clears the alert, and older outages do not add to a new one', () => {
  const before = [outage('kl', 35), outage('kl', 65), outage('kl', 95)]
  assert.deepEqual(only(ok('kl', 5), ...before), { alert: false, text: `Last poll: OK, ${time(5)}, 100% complete` })
  assert.equal(only(outage('kl', 1), ok('kl', 5), ...before).alert, false)
})

test('an outage with no good poll loaded gives no time, and a low poll is not called good', () => {
  const text = 'The live feed is down. 3 polls in a row failed. There is no good poll among the ones loaded here.'
  const down = [outage('kl', 5), outage('kl', 35), outage('kl', 65)]
  assert.deepEqual(only(...down), { alert: true, text })
  assert.deepEqual(only(...down, low('kl', 95)), { alert: true, text })
})

test('after two minutes without a poll the job is reported as not running, whatever the last result was', () => {
  const stale = (result) => ({ alert: false, text: `The feed job is not running now. Last poll: ${time(121)}, ${result}.` })
  assert.deepEqual(only(ok('kl', 121)), stale('100% complete'))
  assert.deepEqual(only(low('kl', 121)), stale('50% complete'))
  assert.deepEqual(only(outage('kl', 121), outage('kl', 151), outage('kl', 181)), stale('failed'))
  assert.match(only(ok('kl', 120)).text, /^Last poll: OK/)
})

test('a poll that received nothing has no percentage', () => {
  assert.equal(only(poll('kl', 5, 'ok', 0, 0, null)).text, `Last poll: OK, ${time(5)}, no records received`)
  assert.deepEqual(feedStatus([], now), [])
})

test('the default poll is the newest with rejected records, otherwise the newest that did not fail', () => {
  assert.equal(defaultPoll([outage('kl', 1), ok('kl', 31), low('kl', 61), low('kl', 91)]).FP_ID, 'kl_61')
  assert.equal(defaultPoll([outage('kl', 1), ok('kl', 31), ok('kl', 61)]).FP_ID, 'kl_31')
  assert.equal(defaultPoll([outage('kl', 1)]), undefined)
})

test('problem records are described in words', () => {
  assert.equal(issueText({ II_VehicleRef: 'B1', II_IssueType: 'unmatched trip', II_MissingFields: '' }), 'Bus B1: unmatched trip')
  assert.equal(issueText({ II_VehicleRef: 'B2', II_IssueType: 'missing field', II_MissingFields: 'longitude' }), 'Bus B2: rejected, missing longitude')
})
