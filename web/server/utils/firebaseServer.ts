import { getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { getFirestore, type Firestore } from 'firebase/firestore'
import type { H3Event } from 'h3'

let serverApp: FirebaseApp | null = null
let serverDb: Firestore | null = null

export function getServerFirestore(event: H3Event): Firestore | null {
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

  if (!serverDb && serverApp) {
    serverDb = getFirestore(serverApp)
  }

  return serverDb
}
