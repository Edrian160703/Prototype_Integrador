import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon'
import { formatPEN } from '../utils/currency'

interface OfferCardProps {
  id: string
  image?: string
  discount?: string
  title: string
  place: string
  rating?: string
  reviews?: number
  distance: string
  originalPrice: string
  price: string
}

export default function OfferCard({
  id,
  image,
  discount,
  title,
  place,
  rating,
  reviews,
  distance,
  originalPrice,
  price,
}: OfferCardProps) {
  const [fav, setFav] = useState(false)

  return (
    <article className="offer-card">
      <div className="offer-card-imgwrap">
        {discount && <span className="discount-badge">{discount}</span>}
        <button
          className={`fav-badge${fav ? ' is-favorite' : ''}`}
          aria-label={fav ? 'Quitar de favoritos' : 'Agregar a favoritos'}
          aria-pressed={fav}
          onClick={() => setFav((v) => !v)}
        >
          <Icon name="heart" className={fav ? 'is-favorite' : undefined} />
        </button>
        {image ? (
          <img className="offer-card-img" src={image} alt={title} />
        ) : (
          <div className="offer-card-img img-placeholder">{/* //Insertar Imagen */}</div>
        )}
      </div>
      <div className="offer-card-body">
        <div className="offer-card-title">
          <span>{title}</span>
          {rating && (
            <span className="offer-card-rating"><Icon name="star" size={14} /> {rating}{reviews ? ` (${reviews})` : ''}</span>
          )}
        </div>
        <div className="offer-card-place">{place}</div>
        <div className="offer-card-bottom">
          <span className="offer-card-dist"><Icon name="location" size={15} /> {distance}</span>
          <div className="offer-card-pricing">
            {Number(originalPrice) > Number(price) && (
              <del className="offer-card-original-price">{formatPEN(Number(originalPrice))}</del>
            )}
            <strong className="offer-card-price">{formatPEN(Number(price))}</strong>
          </div>
        </div>
        <Link to={`/reserva/${id}`} className="btn btn-primary btn-block offer-card-reserve">
          Reservar
        </Link>
      </div>
    </article>
  )
}
