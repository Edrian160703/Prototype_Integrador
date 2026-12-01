import { describe, expect, it } from 'vitest'
import {
  FirebaseCompraReader,
  mapPurchaseDocument,
} from '../../src/infrastructure/firebase/FirebaseCompraReader'

describe('FirebaseCompraReader', () => {
  it('rechaza una consulta cuando el usuario no tiene autorización administrativa', async () => {
    const reader = new FirebaseCompraReader(
      {} as never,
      { assertAdmin: async () => { throw new Error('Las operaciones administrativas requieren autorización.') } },
    )

    await expect(reader.listRecent({ limit: 25 })).rejects.toThrow(
      'Las operaciones administrativas requieren autorización.',
    )
  })

  it('omite fechas ausentes y valores inesperados sin exponer datos personales', () => {
    expect(mapPurchaseDocument('purchase-missing', {
      nombre_cliente: 'Ada',
      dni_cliente: 'secreto',
      telefono_cliente: 'secreto',
    })).toBeNull()

    expect(mapPurchaseDocument('purchase-invalid', {
      fecha_compra: 'no-es-una-fecha',
      nombre_cliente: 'Ada',
      dni_cliente: 'secreto',
      telefono_cliente: 'secreto',
    })).toBeNull()

    const purchase = mapPurchaseDocument('purchase-valid', {
      fecha_compra: new Date('2026-11-30T12:00:00'),
      nombre_cliente: 'Ada',
      dni_cliente: 'secreto',
      telefono_cliente: 'secreto',
    })
    expect(purchase).not.toBeNull()
    expect(purchase).not.toHaveProperty('dni_cliente')
    expect(purchase).not.toHaveProperty('telefono_cliente')
  })

  it('usa fechas válidas para construir el modelo administrativo mínimo', () => {
    const purchase = mapPurchaseDocument('purchase-valid', {
      fecha_compra: new Date('2026-11-30T12:00:00'),
      nombre_cliente: 'Ada',
      email_usuario: 'ada@example.com',
      total: 25,
      cantidad_items: 2,
    })

    expect(purchase?.nombre_cliente).toBe('Ada')
    expect(purchase?.email_usuario).toBe('ada@example.com')
    expect(purchase?.total).toBe(25)
  })
})
