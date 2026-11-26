import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getAnalytics, isSupported } from 'firebase/analytics'

// Firebase web config. These values are public by design (they identify the
// project, they are not secrets); access is controlled by Firebase security
// rules and the authorised-domains list in the Firebase console.
export const firebaseConfig = {
  apiKey: 'AIzaSyDsB8Pa-B42SDy7Z8YPdZVs4kvKSFEaPqc',
  authDomain: 'nutricare-2bb0d.firebaseapp.com',
  projectId: 'nutricare-2bb0d',
  storageBucket: 'nutricare-2bb0d.firebasestorage.app',
  messagingSenderId: '914702926240',
  appId: '1:914702926240:web:0d4667a92b226c3f5be4c5',
  measurementId: 'G-FWNWFX2VEH',
}

export const firebaseApp = initializeApp(firebaseConfig)
export const auth = getAuth(firebaseApp)
export const db = getFirestore(firebaseApp)

// Analytics is best-effort: it is unavailable in some browsers and blocked by
// ad blockers, so a failure here must never break the app.
if (import.meta.env.PROD && typeof window !== 'undefined') {
  isSupported()
    .then((supported) => {
      if (supported) getAnalytics(firebaseApp)
    })
    .catch(() => {})
}
