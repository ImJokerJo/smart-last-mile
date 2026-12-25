import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { sampleData } from '../scripts/sample-data.js'

test('sample data uses only collections and fields named in CONTRACT.md', () => {
  const contract = readFileSync('CONTRACT.md', 'utf8').split('\n')
  for (const [path, data] of Object.entries(sampleData())) {
    const p = path.split('/')
    const name = p.length === 4 ? '`f1_trips/{TRP_ID}/stopTimes`' : `\`${p[0]}\``
    const row = contract.map((l) => l.split('|')).find((c) => c[2]?.trim() === name)
    assert.ok(row, `${name} is not in CONTRACT.md`)
    const fields = row[3].split(',').map((f) => f.trim().replace('+', ''))
    assert.deepEqual(Object.keys(data).filter((k) => !fields.includes(k)), [], name)
  }
})

test('a trip that runs past midnight keeps counting: 24:05, not 00:05', () => {
  const d = sampleData(Date.parse('2026-12-25T23:58:00+08:00'))
  const at = (n) => d[`f1_trips/SAMPLE_T789_2/stopTimes/${n}`].ST_ArrivalTime
  assert.deepEqual([at(1), at(2), at(3)], ['23:53:00', '24:00:00', '24:07:00'])
})

test('seed writes and removes the sample records (emulator)', async () => {
  initializeApp({ projectId: process.env.GCLOUD_PROJECT })
  const db = getFirestore()
  const seed = (...args) => execFileSync('node', ['scripts/seed.js', ...args])
  seed()
  await db.doc('f3_disruptions/SAMPLE_T789_SAMPLE_S2_SAMPLE_DELAY_20200101').set({ DIS_ID: 'old' })
  await db.doc('f1_routes/REAL').set({ RTE_ID: 'REAL' })
  assert.equal((await db.doc('f1_trips/SAMPLE_T789_1/stopTimes/1').get()).data().ST_StopID, 'SAMPLE_S1')
  seed('--remove')
  assert.equal((await db.doc('f1_trips/SAMPLE_T789_1/stopTimes/1').get()).exists, false)
  assert.equal((await db.doc('f3_disruptions/SAMPLE_T789_SAMPLE_S2_SAMPLE_DELAY_20200101').get()).exists, false)
  assert.equal((await db.doc('f1_routes/REAL').get()).exists, true)
  await db.doc('f1_routes/REAL').delete()
})
