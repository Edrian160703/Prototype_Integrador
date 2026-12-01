import { assertFirebaseAdmin, getFirebaseFirestore, getFirebaseStorage } from './firebaseClient'
import { createLazyRepository } from '../createLazyRepository'
import { createCryptoIdGenerator } from '../cryptoIdGenerator'
import { createReadableIdGenerator } from '../readableIdGenerator'
import type { IdGenerator } from '../../ports/idGenerator'

export function createFirebaseRepositories(idGenerator: IdGenerator = createCryptoIdGenerator()) {
  const productIds = createReadableIdGenerator(idGenerator)
  const reservationIds = createReadableIdGenerator(idGenerator, 'reserva')
  const purchaseIds = createReadableIdGenerator(idGenerator, 'COMPRA')

  const products = createLazyRepository(async () => {
    const [{ FirebaseProductoRepository }, db] = await Promise.all([
      import('./FirebaseProductoRepository'),
      getFirebaseFirestore(),
    ])
    return new FirebaseProductoRepository(db, productIds)
  })

  const offers = createLazyRepository(async () => {
    const [{ FirebaseOfertaRepository }, db] = await Promise.all([
      import('./FirebaseOfertaRepository'),
      getFirebaseFirestore(),
    ])
    return new FirebaseOfertaRepository(db, idGenerator)
  })

  const commerces = createLazyRepository(async () => {
    const [{ FirebaseComercioRepository }, db] = await Promise.all([
      import('./FirebaseComercioRepository'),
      getFirebaseFirestore(),
    ])
    return new FirebaseComercioRepository(db)
  })

  const reservations = createLazyRepository(async () => {
    const [{ FirebaseReservaRepository }, db] = await Promise.all([
      import('./FirebaseReservaRepository'),
      getFirebaseFirestore(),
    ])
    return new FirebaseReservaRepository(
      db,
      idGenerator,
      { assertAdmin: assertFirebaseAdmin },
      reservationIds,
    )
  })

  const purchases = createLazyRepository(async () => {
    const [{ FirebaseCompraRecorder }, db] = await Promise.all([
      import('./FirebaseCompraRecorder'),
      getFirebaseFirestore(),
    ])
    return new FirebaseCompraRecorder(db, purchaseIds)
  })

  const purchaseReader = createLazyRepository(async () => {
    const [{ FirebaseCompraReader }, db] = await Promise.all([
      import('./FirebaseCompraReader'),
      getFirebaseFirestore(),
    ])
    return new FirebaseCompraReader(db, { assertAdmin: assertFirebaseAdmin })
  })

  const accounts = createLazyRepository(async () => {
    const [{ FirebaseAccountRepository }, db] = await Promise.all([
      import('./FirebaseAccountRepository'),
      getFirebaseFirestore(),
    ])
    return new FirebaseAccountRepository(db, { assertAdmin: assertFirebaseAdmin })
  })

  const userProfiles = createLazyRepository(async () => {
    const [{ FirebaseUserProfileRepository }, db] = await Promise.all([
      import('./FirebaseUserProfileRepository'),
      getFirebaseFirestore(),
    ])
    return new FirebaseUserProfileRepository(db)
  })

  const publicationStorage = createLazyRepository(async () => {
    const [{ FirebaseProductPublicationStorage }, storage] = await Promise.all([
      import('./FirebaseProductPublicationStorage'),
      getFirebaseStorage(),
    ])
    return new FirebaseProductPublicationStorage(storage, idGenerator)
  })

  const expirationEvidence = createLazyRepository(async () => {
    const [{ FirebaseProductExpirationEvidenceReader }, db, storage] = await Promise.all([
      import('./FirebaseProductExpirationEvidenceReader'),
      getFirebaseFirestore(),
      publicationStorage(),
    ])
    return new FirebaseProductExpirationEvidenceReader(db, storage, assertFirebaseAdmin)
  })

  return {
    products,
    offers,
    commerces,
    reservations,
    purchases,
    purchaseReader,
    accounts,
    userProfiles,
    publicationStorage,
    expirationEvidence,
  }
}
