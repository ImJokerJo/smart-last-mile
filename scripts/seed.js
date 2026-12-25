// Writes (or with --remove, deletes) the sample records. See README "Sample data".
import { getAuth } from 'firebase-admin/auth'
import { db } from './db.js'
import { sampleData } from './sample-data.js'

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
