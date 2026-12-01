import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import OfferCard from '../components/OfferCard'
import useOfertas from '../hooks/useOfertas'
import Icon from '../components/Icon'
import { matchesOfferSearch, normalizeSearchText } from '../utils/offerSearch'

const filters: string[] = ['Todos', 'Panaderías', 'Restaurantes', 'Cafeterías', 'Pastelerías', 'Tiendas', 'Saludable', 'Vegano']

export default function Explorar() {
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [active, setActive] = useState<string>('Todos')
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '')
  const state = location.state as { toastMessage?: string } | null
  const toastMessage = state?.toastMessage ?? ''
  const { offers, loading, error: loadError } = useOfertas(true)

  useEffect(() => {
    setQuery(searchParams.get('q') ?? '')
  }, [searchParams])

  useEffect(() => {
    if (!toastMessage) return
    const timer = setTimeout(() => {
      navigate(location.pathname, { replace: true, state: {} })
    }, 4000)
    return () => clearTimeout(timer)
  }, [location.pathname, navigate, toastMessage])

  const normalizedQuery = normalizeSearchText(query)
  const visibleOffers = useMemo(
    () => offers.filter((offer) => (
      (active === 'Todos' || offer.categoriaChip === active) &&
      matchesOfferSearch(normalizedQuery, offer)
    )),
    [active, normalizedQuery, offers],
  )

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextQuery = query.trim()
    setSearchParams(nextQuery ? { q: nextQuery } : {}, { replace: true })
  }

  return (
    <>
      {toastMessage && (
        <div className="toast toast-success" role="status" aria-live="polite">
          ✓ {toastMessage}
        </div>
      )}

      <section className="search-hero">
        <div className="container">
          <h1>Explorar ofertas cerca de ti</h1>
          <form className="search-box" role="search" onSubmit={submitSearch}>
            <input
              type="search"
              aria-label="Buscar productos, comercios o categorías"
              placeholder="Ej. pan integral, cafetería o tienda"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button type="submit" aria-label="Buscar"><Icon name="search" /></button>
          </form>
        </div>
      </section>

      <section className="section container">
        <div className="categories">
          {filters.map((f) => (
            <button
              type="button"
              key={f}
              className={`chip${active === f ? ' active' : ''}`}
              aria-pressed={active === f}
              onClick={() => setActive(f)}
            >
              {f}
            </button>
          ))}
          <span className="chip">Más cercano <Icon name="chevronDown" size={16} /></span>
        </div>

        <div className="results-line" aria-live="polite">
          <b>{visibleOffers.length} resultados</b> cerca de Lima, Perú
        </div>

        {loading && <p className="explore-status">Cargando ofertas...</p>}
        {!loading && loadError && <p className="explore-status is-error">{loadError}</p>}
        {!loading && !loadError && visibleOffers.length === 0 && (
          <p className="explore-status">
            {normalizedQuery || active !== 'Todos'
              ? 'No encontramos ofertas que coincidan. Prueba otro término o cambia la categoría.'
              : 'Todavía no hay ofertas publicadas.'}
          </p>
        )}

        <div className="cards-grid">
          {visibleOffers.map((o) => (
            <OfferCard key={o.id} {...o} />
          ))}
        </div>
      </section>
    </>
  )
}
