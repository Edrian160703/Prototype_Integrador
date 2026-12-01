import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  type Firestore,
} from 'firebase/firestore'
import { assertFirebaseAdmin } from './firebaseClient'
import { mapProductoDocument } from './mapProductoDocument'
import type {
  ProductoAdminReader,
  ProductoByCommerceReader,
  ProductoByIdReader,
  ProductoCreator,
  ProductoDeleter,
  ProductoStateWriter,
} from '../../ports/productoRepository'
import type {
  ProductoDocument,
  ProductoEstado,
  ProductoPayload,
} from '../../types/producto'
import { createCryptoIdGenerator } from '../cryptoIdGenerator'
import { createReadableIdGenerator } from '../readableIdGenerator'
import type { NamedIdGenerator } from '../../ports/idGenerator'
import { requireManagedInventoryPair } from './inventoryLedger'

export class FirebaseProductoRepository implements
  ProductoCreator,
  ProductoByCommerceReader,
  ProductoByIdReader,
  ProductoStateWriter,
  ProductoDeleter,
  ProductoAdminReader {
  constructor(
    private readonly db: Firestore,
    private readonly idGenerator: NamedIdGenerator = createReadableIdGenerator(createCryptoIdGenerator()),
  ) {}

  async create(payload: ProductoPayload, uid: string): Promise<string> {
    if (!Number.isSafeInteger(payload.stock) || payload.stock < 0) {
      throw new Error('El stock del producto no es válido.')
    }
    const idProducto = this.idGenerator.next(payload.nombre_producto)

    const docData: Record<string, unknown> = {
      id_producto: idProducto,
      id_comercio: uid,
      id_categoria: payload.id_categoria,
      nombre_producto: payload.nombre_producto,
      descripcion: payload.descripcion,
      precio_original: payload.precio_original,
      stock: payload.stock,
      estado: payload.estado,
      imagen_url: payload.imagen_url.trim() ? payload.imagen_url : null,
      inventory_version: 1,
      inventory_offer_id: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }

    await setDoc(doc(collection(this.db, 'productos'), idProducto), docData)
    return idProducto
  }

  async getByComercio(idComercio: string): Promise<ProductoDocument[]> {
    const productosQuery = query(collection(this.db, 'productos'), where('id_comercio', '==', idComercio))
    const snapshot = await getDocs(productosQuery)
    return snapshot.docs
      .filter((docSnap) => docSnap.data().archivedAt === undefined)
      .map((docSnap) => mapProductoDocument(docSnap.id, docSnap.data()))
  }

  async getById(idProducto: string): Promise<ProductoDocument | null> {
    const snap = await getDoc(doc(this.db, 'productos', idProducto))
    if (!snap.exists() || snap.data().archivedAt !== undefined) return null
    return mapProductoDocument(snap.id, snap.data())
  }

  async updateEstado(idProducto: string, estado: ProductoEstado): Promise<void> {
    await assertFirebaseAdmin()
    const productRef = doc(this.db, 'productos', idProducto)
    await runTransaction(this.db, async (transaction) => {
      const productSnapshot = await transaction.get(productRef)
      if (!productSnapshot.exists()) throw new Error('El producto ya no existe.')
      const product = productSnapshot.data()
      const offerId = typeof product.inventory_offer_id === 'string'
        ? product.inventory_offer_id
        : ''

      if (offerId) {
        const offerRef = doc(this.db, 'ofertas', offerId)
        const offerSnapshot = await transaction.get(offerRef)
        if (!offerSnapshot.exists()) throw new Error('La oferta asociada ya no existe.')
        const offer = offerSnapshot.data()
        requireManagedInventoryPair(offerId, idProducto, offer, product)
        transaction.update(offerRef, {
          estado: estado === 'pausado' ? 'pausada' : 'disponible',
        })
      }

      transaction.update(productRef, {
        estado,
        updatedAt: serverTimestamp(),
      })
    })
  }

  async delete(idProducto: string): Promise<void> {
    await assertFirebaseAdmin()
    const productRef = doc(this.db, 'productos', idProducto)
    await runTransaction(this.db, async (transaction) => {
      const productSnapshot = await transaction.get(productRef)
      if (!productSnapshot.exists()) return
      const product = productSnapshot.data()
      const offerId = typeof product.inventory_offer_id === 'string'
        ? product.inventory_offer_id
        : ''

      if (offerId) {
        const offerRef = doc(this.db, 'ofertas', offerId)
        const offerSnapshot = await transaction.get(offerRef)
        if (!offerSnapshot.exists()) throw new Error('La oferta asociada ya no existe.')
        const offer = offerSnapshot.data()
        requireManagedInventoryPair(offerId, idProducto, offer, product, true)
        transaction.update(offerRef, {
          estado: 'archivada',
          archivedAt: serverTimestamp(),
        })
      }

      transaction.update(productRef, {
        archivedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    })
  }

  async getAll(): Promise<ProductoDocument[]> {
    await assertFirebaseAdmin()
    const snapshot = await getDocs(collection(this.db, 'productos'))
    return snapshot.docs
      .filter((docSnap) => docSnap.data().archivedAt === undefined)
      .map((docSnap) => mapProductoDocument(docSnap.id, docSnap.data()))
  }
}
