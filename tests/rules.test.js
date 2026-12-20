// Firestore rules tests, run in CI on the emulator: npm run test:rules
import { test, before, after } from 'node:test'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'

let env
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-slm', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'users/admin1'), { email: 'a@x', role: 'admin' })
    await setDoc(doc(ctx.firestore(), 'users/com1'), { email: 'c@x', role: 'commuter' })
    await setDoc(doc(ctx.firestore(), 'f1_vehiclePositions/V1_1'), { VEH_ID: 'V1' })
  })
})
after(() => env.cleanup())

const as = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore()

test('new user can only sign up as commuter', async () => {
  await assertSucceeds(setDoc(doc(as('new1'), 'users/new1'), { email: 'n@x', role: 'commuter' }))
  await assertFails(setDoc(doc(as('new2'), 'users/new2'), { email: 'n@x', role: 'admin' }))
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
