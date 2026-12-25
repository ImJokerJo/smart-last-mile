// The one Firebase connection for every module. Import { db, auth } from here; never call initializeApp elsewhere.
// The web config is public by design: data is protected by firestore.rules, not by hiding these values.
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: 'AIzaSyCbGgPDqN4VkTZq9NpZZMfADOuzsVxsBCA',
  authDomain: 'smart-last-mile-ec3b6.firebaseapp.com',
  projectId: 'smart-last-mile-ec3b6',
  storageBucket: 'smart-last-mile-ec3b6.firebasestorage.app',
  messagingSenderId: '1077264545925',
  appId: '1:1077264545925:web:c62a63ad43df1ae0c2d1ec',
}

// npm run dev:local uses the Firebase emulator on this computer: no real project, no quota.
const local = import.meta.env.MODE === 'emulator'

export const app = initializeApp(local ? { apiKey: 'local', projectId: 'demo-slm' } : firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
if (local) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099')
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}
