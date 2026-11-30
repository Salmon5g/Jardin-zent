import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore'
import type { EnvironmentalReading } from '#shared/types/greenhouse'
import { getIngestedReadings } from '../utils/readingsStore'
import { getServerFirestore } from '../utils/firebaseServer'

export default defineEventHandler(async (event) => {
  const local = getIngestedReadings()
  const db = await getServerFirestore(event)

  if (!db) {
    return local
  }

  try {
    const snap = await getDocs(query(collection(db, 'readings'), orderBy('recordedAt', 'desc'), limit(40)))
    const items: EnvironmentalReading[] = snap.docs
      .map((d) => ({
        ...(d.data() as Omit<EnvironmentalReading, 'id'>),
        id: d.id
      }))
      .filter((item) => item.source === 'hardware')

    if (items.length === 0) {
      return local
    }

    return {
      latest: local.latest ?? items[0] ?? null,
      items
    }
  } catch {
    return local
  }
})
