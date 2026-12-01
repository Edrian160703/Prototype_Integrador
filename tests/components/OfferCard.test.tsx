import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import OfferCard from '../../src/components/OfferCard'

afterEach(cleanup)

describe('OfferCard', () => {
  it('shows the original price struck through above the discounted price', () => {
    render(
      <MemoryRouter>
        <OfferCard
          id="offer-1"
          title="Pan del día"
          place="Panadería"
          distance="Lima, Perú"
          originalPrice="12.00"
          price="8.00"
        />
      </MemoryRouter>,
    )

    expect(screen.getByText(/S\/\s*12\.00/)).toHaveProperty('tagName', 'DEL')
    expect(screen.getByText(/S\/\s*8\.00/)).toHaveProperty('tagName', 'STRONG')
  })
})
