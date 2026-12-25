// Writes (or with --remove, deletes) the sample records. See README "Sample data".
import { applicationDefault, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { sampleData } from './sample-data.js'

const emulator = process.env.FIRESTORE_EMULATOR_HOST
if (!emulator && !process.argv.includes('--live')) {
  console.error('This writes to the real database. Add --live if you mean it.')
  process.exit(1)
}
initializeApp(emulator ? { projectId: process.env.GCLOUD_PROJECT } : { credential: applicationDefault() })

const db = getFirestore()
const batch = db.batch()
const remove = process.argv.includes('--remove')
const docs = Object.entries(sampleData())
for (const [path, data] of docs) remove ? batch.delete(db.doc(path)) : batch.set(db.doc(path), data)
await batch.commit()
// Test accounts exist only on the emulator.
if (process.env.FIREBASE_AUTH_EMULATOR_HOST && !remove)
  for (const role of ['commuter', 'dispatcher', 'admin']) {
    const email = `${role}@example.com`
    const { uid } = await getAuth().createUser({ email, password: 'password' })
    await db.doc(`users/${uid}`).set({ email, role, createdAt: new Date() })
  }
console.log(`${remove ? 'Removed' : 'Wrote'} ${docs.length} sample records.`)
