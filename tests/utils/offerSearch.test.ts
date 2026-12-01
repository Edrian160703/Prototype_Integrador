import { describe, expect, it } from 'vitest'
import { matchesOfferSearch, normalizeSearchText } from '../../src/utils/offerSearch'
import type { OfferCardData } from '../../src/presentation/OfertaPresenter'

const offer: OfferCardData = {
  id: 'offer-1',
  image: '',
  discount: '',
  title: 'Pan integral',
  place: 'Café Ñandú',
  distance: 'San Juan de Lurigancho',
  originalPrice: '12.00',
  price: '8.50',
  categoriaChip: 'Panaderías',
  description: 'Horneado con semillas y masa madre',
}

describe('búsqueda de ofertas', () => {
  it('normaliza mayúsculas, acentos y espacios', () => {
    expect(normalizeSearchText('  CAFÉ Ñandú  ')).toBe('cafe nandu')
  })

  it('encuentra productos por título, comercio, categoría o descripción', () => {
    expect(matchesOfferSearch('pan integral', offer)).toBe(true)
    expect(matchesOfferSearch('cafe nandu', offer)).toBe(true)
    expect(matchesOfferSearch('PANADERIAS', offer)).toBe(true)
    expect(matchesOfferSearch('masa madre', offer)).toBe(true)
    expect(matchesOfferSearch('sushi', offer)).toBe(false)
  })

  it('considera una consulta vacía como sin filtro', () => {
    expect(matchesOfferSearch('  ', offer)).toBe(true)
  })
})
