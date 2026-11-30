import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore'
import type { EnvironmentalReading } from '#shared/types/greenhouse'
import { getIngestedReadings } from '../utils/readingsStore'
import { getServerFirestore } from '../utils/firebaseServer'

export default defineEventHandler(async (event) => {
  const local = getIngestedReadings()
  const db = getServerFirestore(event)

  if (!db) {
    return local
  }

  try {
    const snap = await getDocs(query(collection(db, 'readings'), orderBy('recordedAt', 'desc'), limit(30)))
    if (snap.empty) {
      return local
    }

    const items: EnvironmentalReading[] = snap.docs.map((d) => ({
      ...(d.data() as Omit<EnvironmentalReading, 'id'>),
      id: d.id
    }))

    return {
      latest: items[0] ?? local.latest,
      items
    }
  } catch {
    return local
  }
})
