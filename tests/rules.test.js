// Firestore rules tests, run in CI on the emulator: npm run test:rules
import { test, before, after } from 'node:test'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, Timestamp, updateDoc } from 'firebase/firestore'

let env
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-slm', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'users/admin1'), { email: 'a@x', role: 'admin' })
    await setDoc(doc(ctx.firestore(), 'users/com1'), { email: 'c@x', role: 'commuter' })
    await setDoc(doc(ctx.firestore(), 'users/com2'), { email: 'd@x', role: 'commuter' })
    await setDoc(doc(ctx.firestore(), 'users/dsp1'), { email: 'e@x', role: 'dispatcher' })
    await setDoc(doc(ctx.firestore(), 'f1_vehiclePositions/V1_1'), { VEH_ID: 'V1' })
  })
})
after(() => env.cleanup())

const as = (uid, token) => (uid ? env.authenticatedContext(uid, token) : env.unauthenticatedContext()).firestore()

test('new user can only sign up as commuter', async () => {
  const signUp = (email, role) => setDoc(doc(as('new1', { email: 'n@x' }), 'users/new1'), { email, role })
  await assertFails(signUp('n@x', 'admin'))
  await assertFails(signUp('a@x', 'commuter')) // someone else's email
  await assertSucceeds(signUp('n@x', 'commuter'))
})

test('commuter cannot promote self; admin can', async () => {
  await assertFails(updateDoc(doc(as('com1'), 'users/com1'), { role: 'admin' }))
  await assertSucceeds(updateDoc(doc(as('admin1'), 'users/com1'), { role: 'dispatcher' }))
})

test('signed-out users read nothing; signed-in read live positions', async () => {
  await assertFails(getDoc(doc(as(null), 'f1_vehiclePositions/V1_1')))
  await assertSucceeds(getDoc(doc(as('com1'), 'f1_vehiclePositions/V1_1')))
})

test('clients cannot write positions (ingest job only)', async () => {
  await assertFails(setDoc(doc(as('admin1'), 'f1_vehiclePositions/V2_1'), { VEH_ID: 'V2' }))
})

test('only admins create timetable edits, stamped with their own id', async () => {
  const edit = { ADM_ID: 'admin1', TE_FieldChanged: 'ST_DepartureTime', TE_NewValue: '07:15' }
  await assertSucceeds(setDoc(doc(as('admin1'), 'f1_timetableEdits/T1_admin1_1'), edit))
  await assertFails(setDoc(doc(as('com1'), 'f1_timetableEdits/T1_com1_1'), { ...edit, ADM_ID: 'com1' }))
  await assertFails(setDoc(doc(as('admin1'), 'f1_timetableEdits/T1_x_1'), { ...edit, ADM_ID: 'someoneElse' }))
})

test('unknown collections are denied', async () => {
  await assertFails(setDoc(doc(as('admin1'), 'random/x'), { a: 1 }))
})

const report = (id, uid, extra) => ({
  Report_ID: id, Reporter_ID: uid, RTE_ID: 'T789', Problem_Type: 'late', Source_Type: 'commuter', Verification: 'unverified',
  Observed_At: Timestamp.fromMillis(Date.now() - 60000), Received_At: serverTimestamp(), ...extra,
})

test('reports: file your own, with an honest source and unverified', async () => {
  const add = (uid, id, extra) => setDoc(doc(as(uid), `f1_serviceReports/${id}`), report(id, uid, extra))
  await assertSucceeds(add('com2', 'R1'))
  await assertSucceeds(add('dsp1', 'R2', { Source_Type: 'dispatcher' }))
  await assertFails(add('com2', 'R3', { Source_Type: 'dispatcher' }))
  await assertFails(add('com2', 'R3', { Verification: 'confirmed' }))
  await assertFails(add('com2', 'R3', { Reporter_ID: 'dsp1' }))
  await assertFails(add('com2', 'R3', { Comment: 'x'.repeat(501) }))
  await assertFails(add('com2', 'R3', { surprise: 1 }))
  await assertFails(add('com2', 'R3', { Disposition: 'accepted' }))
  await assertFails(add('com2', 'R3', { RTE_ID: '' }))
  await assertFails(add('com2', 'R3', { STP_ID: { a: 1 } }))
  await assertFails(add('com2', 'R3', { Raw_Reference: 'x'.repeat(201) }))
  await assertFails(add('com2', 'R3', { Observed_At: Timestamp.fromMillis(Date.now() + 10 * 60000) }))
  await assertSucceeds(add('com2', 'R3', { STP_ID: 'S1', TRP_ID: 'T1', Location: '3.11,101.66', Observed_At: Timestamp.fromMillis(Date.now() + 3000) }))
})

test('reports: private to reporter and admin; locked once checked', async () => {
  const r = (uid) => doc(as(uid), 'f1_serviceReports/P1')
  await assertSucceeds(setDoc(r('com2'), report('P1', 'com2')))
  await assertFails(getDoc(r('dsp1')))
  await assertSucceeds(getDoc(r('admin1')))
  await assertSucceeds(updateDoc(r('com2'), { Comment: 'still waiting' }))
  await assertFails(updateDoc(r('com2'), { Verification: 'confirmed' }))
  await assertSucceeds(updateDoc(r('admin1'), { Verification: 'confirmed' }))
  await assertFails(updateDoc(r('com2'), { Comment: 'changed my mind' }))
  await assertFails(deleteDoc(r('com2')))
})

test('F2-F4: published data is readable when signed in, internal data is admin only, only admin writes', async () => {
  const published = ['f2_validatedServiceStatuses', 'f3_disruptions', 'f3_disruptionTypes', 'f4_campusPlaces', 'f4_walkingLinks']
  const internal = ['f2_conflictResolutions', 'f2_conflictEvidences', 'f2_sourceTrustRules', 'f3_externalEvents', 'f3_eventRouteImpacts',
    'f3_detectionCycles', 'f3_deviationObservations', 'f3_confirmationRules', 'f3_reportClusters', 'f3_clusterReports']
  for (const c of [...published, ...internal]) {
    await assertSucceeds(setDoc(doc(as('admin1'), `${c}/x`), { a: 1 }))
    await assertFails(setDoc(doc(as('com2'), `${c}/y`), { a: 1 }))
    await assertFails(getDoc(doc(as(null), `${c}/x`)))
    await (published.includes(c) ? assertSucceeds : assertFails)(getDoc(doc(as('com2'), `${c}/x`)))
  }
})

test('audit logs cannot be deleted, and a conflict decision cannot be changed', async () => {
  const add = (path) => setDoc(doc(as('admin1'), path), { a: 1 })
  await add('f2_conflictResolutions/log'), await add('f3_detectionCycles/log')
  await assertFails(updateDoc(doc(as('admin1'), 'f2_conflictResolutions/log'), { a: 2 }))
  await assertSucceeds(updateDoc(doc(as('admin1'), 'f3_detectionCycles/log'), { a: 2 }))
  for (const c of ['f2_conflictResolutions', 'f3_detectionCycles']) await assertFails(deleteDoc(doc(as('admin1'), `${c}/log`)))
})

test('F5: everyone signed in reads alerts, dispatchers read delivery data, only admin writes, the dispatch log is final', async () => {
  const delivery = ['f5_alertDispatchLogs', 'f5_deliveryRetryQueues', 'f5_deliveryChannels']
  for (const c of ['f5_disruptionAlerts', ...delivery]) {
    await assertSucceeds(setDoc(doc(as('admin1'), `${c}/x`), { a: 1 }))
    await assertFails(setDoc(doc(as('dsp1'), `${c}/y`), { a: 1 }))
    await assertFails(getDoc(doc(as(null), `${c}/x`)))
    await assertSucceeds(getDoc(doc(as('dsp1'), `${c}/x`)))
    await (delivery.includes(c) ? assertFails : assertSucceeds)(getDoc(doc(as('com2'), `${c}/x`)))
  }
  await assertFails(updateDoc(doc(as('admin1'), 'f5_alertDispatchLogs/x'), { a: 2 }))
  await assertFails(deleteDoc(doc(as('admin1'), 'f5_alertDispatchLogs/x')))
  await assertSucceeds(updateDoc(doc(as('admin1'), 'f5_deliveryRetryQueues/x'), { a: 2 }))
})

test('trip logs stay closed until 8a decides scope', async () => {
  await assertFails(setDoc(doc(as('com2'), 'f1_tripLogs/L1'), { Commuter_ID: 'com2' }))
})
