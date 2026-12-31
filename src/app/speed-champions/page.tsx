import { CollectionView, collectionMetadata } from "../../components/CollectionView"
import { COLLECTIONS } from "../../content/collections"

/** A floor under the cache; see the note in src/app/page.tsx. */
export const revalidate = 3600

export const metadata = collectionMetadata(COLLECTIONS.speedChampions)

export default function Page() {
  return <CollectionView collection={COLLECTIONS.speedChampions} />
}
