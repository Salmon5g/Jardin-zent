import { getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { getFirestore, type Firestore } from 'firebase/firestore'
import { getAuth, signInAnonymously } from 'firebase/auth'

let cachedApp: FirebaseApp | null = null
let cachedDb: Firestore | null = null
let authAttempted = false

export function getFirebaseClient(): {
  app: FirebaseApp | null
  db: Firestore | null
  configured: boolean
  projectId: string
} {
  const config = useRuntimeConfig().public
  const configured = Boolean(config.firebaseApiKey && config.firebaseProjectId)

  if (!configured) {
    return { app: null, db: null, configured: false, projectId: '' }
  }

  if (!cachedApp) {
    cachedApp =
      getApps()[0] ??
      initializeApp({
        apiKey: config.firebaseApiKey,
        authDomain: config.firebaseAuthDomain,
        projectId: config.firebaseProjectId,
        storageBucket: config.firebaseStorageBucket,
        messagingSenderId: config.firebaseMessagingSenderId,
        appId: config.firebaseAppId,
        measurementId: config.firebaseMeasurementId || undefined
      })
  }

  if (!cachedDb && cachedApp) {
    cachedDb = getFirestore(cachedApp)
  }

  return {
    app: cachedApp,
    db: cachedDb,
    configured: true,
    projectId: config.firebaseProjectId
  }
}

export async function ensureOptionalAnonymousAuth(): Promise<void> {
  if (!import.meta.client || authAttempted) return
  authAttempted = true

  const { app } = getFirebaseClient()
  if (!app) return

  try {
    const auth = getAuth(app)
    if (!auth.currentUser) {
      await signInAnonymously(auth)
    }
  } catch {
    // Si Authentication anónima no está habilitada en la consola de Firebase,
    // continuamos igualmente (útil en modo de pruebas de Firestore).
  }
}
