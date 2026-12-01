import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ReservaModal from '../../src/components/ReservaModal'

afterEach(cleanup)

describe('ReservaModal', () => {
  it('no renderiza nada cuando está cerrada', () => {
    const { container } = render(
      <ReservaModal open={false} onClose={vi.fn()} title="Pan" place="Centro" distance="1 km" price="5" />,
    )
    expect(container.firstChild).toBeNull()
  })

  it('muestra los datos de la oferta y una imagen con texto alternativo', () => {
    render(
      <ReservaModal
        open
        onClose={vi.fn()}
        image="/pan.jpg"
        title="Pan integral"
        place="Panadería Central"
        distance="800 m"
        price="5.50"
      />,
    )

    expect(screen.getByRole('img', { name: 'Pan integral' }).getAttribute('src')).toBe('/pan.jpg')
    expect(screen.getByRole('heading', { name: 'Pan integral' })).toBeTruthy()
    expect(screen.getByText('Panadería Central')).toBeTruthy()
    expect(screen.getByText('📍 800 m')).toBeTruthy()
    expect(screen.getByText('S/ 5.50')).toBeTruthy()
  })

  it('se cierra desde el botón o al pulsar el fondo', () => {
    const onClose = vi.fn()
    render(
      <ReservaModal open onClose={onClose} title="Pan" place="Centro" distance="1 km" price="5" />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(onClose).toHaveBeenCalledOnce()

    fireEvent.click(document.querySelector('.modal-overlay') as HTMLElement)
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
