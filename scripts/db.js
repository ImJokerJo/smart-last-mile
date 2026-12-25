// Server-side database access for scripts. Writes to the real project only with --live and a service-account key.
import { applicationDefault, cert, initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

const { FIRESTORE_EMULATOR_HOST, GCLOUD_PROJECT, FIREBASE_SERVICE_ACCOUNT } = process.env
if (!FIRESTORE_EMULATOR_HOST && !process.argv.includes('--live')) {
  console.error('This writes to the real database. Add --live if you mean it.')
  process.exit(1)
}
initializeApp(FIRESTORE_EMULATOR_HOST ? { projectId: GCLOUD_PROJECT }
  : { credential: FIREBASE_SERVICE_ACCOUNT ? cert(JSON.parse(FIREBASE_SERVICE_ACCOUNT)) : applicationDefault() })

export const db = getFirestore()
