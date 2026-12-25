// Writes (or with --remove, deletes) the sample records. See README "Sample data".
import { getAuth } from 'firebase-admin/auth'
import { FieldPath } from 'firebase-admin/firestore'
import { db } from './db.js'
import { sampleData } from './sample-data.js'

const docs = Object.entries(sampleData())
const remove = process.argv.includes('--remove')
if (remove) {
  // By id prefix, so records from earlier days and replays go too. recursiveDelete also takes stop times and issues.
  const queries = [...new Set(docs.map(([path]) => path.split('/')[0]))]
    .map((c) => db.collection(c).orderBy(FieldPath.documentId()).startAt('SAMPLE_').endAt('SAMPLE_\uf8ff'))
  queries.push(db.collection('f1_feedPolls').where('FP_FeedCategory', '==', 'replay'))
  let count = 0
  for (const q of queries) for (const d of (await q.get()).docs) { await db.recursiveDelete(d.ref); count++ }
  console.log(`Removed ${count} sample records.`)
} else {
  const batch = db.batch()
  for (const [path, data] of docs) batch.set(db.doc(path), data)
  await batch.commit()
  console.log(`Wrote ${docs.length} sample records.`)
}
// Test accounts exist only on the emulator.
if (process.env.FIREBASE_AUTH_EMULATOR_HOST && !remove)
  for (const role of ['commuter', 'dispatcher', 'admin']) {
    const email = `${role}@example.com`
    const { uid } = await getAuth().createUser({ email, password: 'password' })
    await db.doc(`users/${uid}`).set({ email, role, createdAt: new Date() })
  }
