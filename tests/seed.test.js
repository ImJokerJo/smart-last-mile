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

test('seed writes and removes the sample records (emulator)', async () => {
  initializeApp({ projectId: process.env.GCLOUD_PROJECT })
  const db = getFirestore()
  const seed = (...args) => execFileSync('node', ['scripts/seed.js', ...args])
  seed()
  assert.equal((await db.doc('f1_trips/SAMPLE_T789_1/stopTimes/1').get()).data().ST_StopID, 'SAMPLE_S1')
  seed('--remove')
  assert.equal((await db.doc('f1_trips/SAMPLE_T789_1/stopTimes/1').get()).exists, false)
})
