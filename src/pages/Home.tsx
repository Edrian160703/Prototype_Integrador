import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import OfferCard from '../components/OfferCard'
import heroBowl from '../assets/images/hero-bowl.jpg'
import useOfertas from '../hooks/useOfertas'
import Icon from '../components/Icon'
import type { IconName } from '../components/Icon'
import { formatPEN } from '../utils/currency'

interface Category {
  label: string
  icon: IconName
  active?: boolean
}

const categories: Category[] = [
  { label: 'Panaderías', icon: 'bakery', active: true },
  { label: 'Restaurantes', icon: 'restaurant' },
  { label: 'Cafeterías', icon: 'coffee' },
  { label: 'Pastelerías', icon: 'cake' },
  { label: 'Tiendas', icon: 'store' },
  { label: 'Saludable', icon: 'leaf' },
  { label: 'Vegano', icon: 'sprout' },
  { label: 'Ver todas', icon: 'grid' },
]

const MAX_FEATURED = 3

export default function Home() {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const { offers, loading, error: loadError } = useOfertas(true)
  const featuredOffers = offers.slice(0, MAX_FEATURED)

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const query = searchQuery.trim()
    navigate(query ? `/explorar?q=${encodeURIComponent(query)}` : '/explorar')
  }

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">Salva comida, ayuda al planeta</span>
            <h1>Buena comida<br />merece una<br />segunda<br />oportunidad.</h1>
            <p>Encuentra alimentos deliciosos de restaurantes, panaderías y tiendas cercanas antes de que se desperdicien.</p>
            <form className="search-box" role="search" onSubmit={submitSearch}>
              <input
                type="search"
                aria-label="Buscar ofertas"
                placeholder="Buscar por producto o comercio"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
              <button type="submit" aria-label="Buscar ofertas"><Icon name="search" /></button>
            </form>
            <div className="hero-actions">
              <Link className="btn btn-primary" to="/explorar">Explorar ofertas</Link>
              <Link className="btn btn-outline" to="/como-funciona"><Icon name="rightArrow" /> ¿Cómo funciona?</Link>
            </div>
          </div>

          <div className="hero-art">
            <div className="hero-art-circle" aria-hidden="true" />
            <img src={heroBowl} alt="Bowl de comida preparada" />
            <div className="float-card one">
              <Icon name="bakery" className="emoji" size={24} />
              <div>
                Pack Panadería
                <div className="fc-meta">Bonpan</div>
                <div className="fc-sub">Antes {formatPEN(25)}</div>
                <div className="fc-price">{formatPEN(9.9)}</div>
              </div>
            </div>
            <div className="float-card two">
              <Icon name="package" className="emoji" size={24} />
              <div>
                Pack Sorpresa
                <div className="fc-meta">Sushi house</div>
                <div className="fc-sub">Antes {formatPEN(25)}</div>
                <div className="fc-price">{formatPEN(14.9)} · <Icon name="star" size={13} /> 4.5 · 1.8 km</div>
              </div>
            </div>
            <div className="badge-round">
              <div>
                <div className="heart"><Icon name="heart" /></div>
                Salva comida<br />Reduce desperdicio
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section container">
        <h2 className="section-center-title">Categorías populares</h2>
        <div className="categories">
          {categories.map((c) => (
            <span key={c.label} className={`chip${c.active ? ' active' : ''}`}>
              <Icon name={c.icon} /> {c.label}
            </span>
          ))}
        </div>

        <div className="section-title">
          <h2>Ofertas Destacadas</h2>
          <Link to="/explorar">Ver todas las ofertas →</Link>
        </div>

        {loading && <p className="explore-status">Cargando ofertas...</p>}
        {!loading && loadError && <p className="explore-status is-error">{loadError}</p>}
        {!loading && !loadError && featuredOffers.length === 0 && (
          <p className="explore-status">Todavía no hay ofertas publicadas.</p>
        )}

        <div className="cards-grid">
          {featuredOffers.map((o) => (
            <OfferCard key={o.id} {...o} />
          ))}
        </div>

        <div className="how-strip">
          <div>
            <strong><Icon name="recycle" /> ¿Cómo funciona FoodBack?</strong>
          </div>
          <div><strong>1. Encuentra</strong>Descubre excedentes de comida cerca de ti.</div>
          <div><strong>2. Reserva</strong>Reserva y paga de forma segura desde la app.</div>
          <div><strong>3. Recoge</strong>Ve al establecimiento en el horario indicado y recoge.</div>
          <div><strong>4. Salva comida</strong>Ahorra dinero y ayuda a reducir el desperdicio de alimentos.</div>
        </div>
      </section>
    </>
  )
}
