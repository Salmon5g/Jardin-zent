import { getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, signInAnonymously } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'
import type { H3Event } from 'h3'

let serverApp: FirebaseApp | null = null
let serverDb: Firestore | null = null
let serverAuthPromise: Promise<void> | null = null

export async function getServerFirestore(event: H3Event): Promise<Firestore | null> {
  const pub = useRuntimeConfig(event).public
  if (!pub.firebaseApiKey || !pub.firebaseProjectId) {
    return null
  }

  if (!serverApp) {
    serverApp =
      getApps().find((a) => a.name === 'jardin-zent-server') ??
      initializeApp(
        {
          apiKey: pub.firebaseApiKey,
          authDomain: pub.firebaseAuthDomain,
          projectId: pub.firebaseProjectId,
          storageBucket: pub.firebaseStorageBucket,
          messagingSenderId: pub.firebaseMessagingSenderId,
          appId: pub.firebaseAppId
        },
        'jardin-zent-server'
      )
  }

  if (!serverAuthPromise && serverApp) {
    const auth = getAuth(serverApp)
    serverAuthPromise = auth.currentUser
      ? Promise.resolve()
      : signInAnonymously(auth)
          .then(() => undefined)
          .catch(() => {
            serverAuthPromise = null
          })
  }

  if (serverAuthPromise) {
    await serverAuthPromise
  }

  if (!serverDb && serverApp) {
    serverDb = getFirestore(serverApp)
  }

  return serverDb
}
