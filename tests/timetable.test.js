// UC-1.2 against the real rules on the emulator.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { assertFails, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore'
import { checkStopTime, ConflictError, saveStopTime } from '../src/modules/f1/timetable.js'

const stop = { TRP_ID: 'T', ST_Sequence: 1, ST_StopID: 'S', ST_StopName: 'Gate', ST_StopLat: 3.1, ST_StopLon: 101.6, ST_ArrivalTime: '07:15:00', ST_DepartureTime: '07:16:00' }
let env
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-slm', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'users/ttAdmin'), { role: 'admin' })
    await setDoc(doc(c.firestore(), 'users/ttCom'), { role: 'commuter' })
  })
})
after(() => env.cleanup())
const as = (uid) => env.authenticatedContext(uid).firestore()
const save = (uid, before, after, TRP_ID) => saveStopTime(as(uid), { TRP_ID, ST_Sequence: 1, uid, before, after })
const read = async (TRP_ID) => (await getDoc(doc(as('ttAdmin'), 'f1_trips', TRP_ID, 'stopTimes', '1'))).data()
const edits = async (TRP_ID) => (await getDocs(query(collection(as('ttAdmin'), 'f1_timetableEdits'), where('TRP_ID', '==', TRP_ID)))).docs.map((d) => d.data())

test('checks times and required fields', () => {
  const form = { ...stop, ST_ArrivalTime: '07:15', ST_DepartureTime: '07:16' }
  assert.deepEqual(checkStopTime(form), {})
  assert.deepEqual(checkStopTime({ ...form, ST_ArrivalTime: '24:50', ST_DepartureTime: '25:10' }), {})
  assert.ok(checkStopTime({ ...form, ST_DepartureTime: '07:10' }).ST_DepartureTime)
  assert.ok(checkStopTime({ ...form, ST_ArrivalTime: '7.15' }).ST_ArrivalTime)
  assert.ok(checkStopTime({ ...form, ST_StopName: ' ', ST_StopLat: '' }).ST_StopName)
  assert.ok(checkStopTime({ ...form, ST_StopLat: ' ' }).ST_StopLat)
  assert.ok(checkStopTime({ ...form, ST_StopLat: 'abc' }).ST_StopLat)
})

test('add, change and delete each leave one audit record', async () => {
  const changed = { ...stop, ST_DepartureTime: '07:20:00' }
  await save('ttAdmin', null, stop, 'TA')
  await save('ttAdmin', stop, changed, 'TA')
  assert.equal((await read('TA')).ST_DepartureTime, '07:20:00')
  await save('ttAdmin', changed, null, 'TA')
  assert.equal(await read('TA'), undefined)
  const log = await edits('TA')
  assert.deepEqual(log.map((e) => e.TE_FieldChanged).sort(), ['ST_DepartureTime', 'stop time added', 'stop time deleted'])
  const edit = log.find((e) => e.TE_FieldChanged === 'ST_DepartureTime')
  assert.deepEqual([edit.TE_OldValue, edit.TE_NewValue], ['07:16:00', '07:20:00'])
})

test('second admin saving over a newer version is refused, with no audit record', async () => {
  await save('ttAdmin', null, stop, 'TB')
  await save('ttAdmin', stop, { ...stop, ST_DepartureTime: '07:25:00' }, 'TB')
  await assert.rejects(save('ttAdmin', stop, { ...stop, ST_DepartureTime: '07:30:00' }, 'TB'), ConflictError)
  assert.equal((await read('TB')).ST_DepartureTime, '07:25:00')
  assert.equal((await edits('TB')).length, 2)
})

test('commuters cannot change the timetable', async () => {
  await assertFails(save('ttCom', null, stop, 'TC'))
})
