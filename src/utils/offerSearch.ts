import type { OfferCardData } from '../presentation/OfertaPresenter'

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function matchesOfferSearch(query: string, offer: OfferCardData): boolean {
  const normalizedQuery = normalizeSearchText(query)
  if (!normalizedQuery) return true

  const searchableText = [
    offer.title,
    offer.place,
    offer.distance,
    offer.categoriaChip,
    offer.description ?? '',
  ]
    .map(normalizeSearchText)
    .join(' ')

  return searchableText.includes(normalizedQuery)
}
