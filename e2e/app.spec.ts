import { expect, test } from '@playwright/test'

test('muestra la portada y navega a explorar', async ({ page }) => {
  await page.goto('/')

  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Buena comida')
  await expect(page.getByPlaceholder('Buscar comida cerca de mí ...')).toBeVisible()

  await page.getByRole('link', { name: 'Explorar ofertas' }).click()

  await expect(page).toHaveURL(/\/explorar$/)
  await expect(
    page.getByRole('heading', { name: 'Explorar ofertas cerca de ti 📍' }),
  ).toBeVisible()
})

test('permite navegar entre las páginas informativas', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('navigation').getByRole('link', { name: '¿Cómo funciona?' }).click()
  await expect(page).toHaveURL(/\/como-funciona$/)
  await expect(
    page.getByRole('heading', { name: '¿Cómo funciona FoodBack?' }),
  ).toBeVisible()

  await page.getByRole('navigation').getByRole('link', { name: 'Para negocios' }).click()
  await expect(page).toHaveURL(/\/para-negocios$/)
  await expect(
    page.getByRole('heading', { name: 'Únete como negocio aliado de FoodBack' }),
  ).toBeVisible()
})

test('abre y cierra el modal de inicio de sesión', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', { name: 'Iniciar sesión' }).first().click()

  const loginModal = page.locator('.modal-box')
  await expect(loginModal).toBeVisible()
  await expect(loginModal.getByPlaceholder('tu@correo.com')).toBeVisible()
  await expect(loginModal.getByPlaceholder('••••••••')).toBeVisible()

  await loginModal.getByRole('button', { name: 'Cerrar' }).click()
  await expect(loginModal).toBeHidden()
})

test('redirige desde el modal al formulario de registro', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', { name: 'Iniciar sesión' }).first().click()
  await page.locator('.modal-box').getByRole('button', { name: 'Registrarse' }).click()

  await expect(page).toHaveURL(/\/registro$/)
  await expect(page.getByRole('heading', { name: 'Crea tu cuenta' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Consumidor/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Comercio/ })).toBeVisible()
})

test('cambia el tema entre claro y oscuro', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', { name: 'Cambiar a modo oscuro' }).click()

  await expect(
    page.getByRole('button', { name: 'Cambiar a modo claro' }),
  ).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('muestra el carrito vacío y permite cerrarlo', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', { name: 'Carrito de compras' }).click()

  await expect(page.getByText('Todavía no agregaste ninguna reserva.')).toBeVisible()
  await page.locator('.cart-panel').getByRole('button', { name: 'Cerrar' }).click()
  await expect(page.locator('.cart-panel')).toBeHidden()
})

test('envía el formulario visual de registro de negocio', async ({ page }) => {
  await page.goto('/para-negocios')

  await page.getByRole('link', { name: 'Registrar mi negocio' }).first().click()
  await expect(page).toHaveURL(/\/registro-negocio$/)

  await expect(
    page.getByRole('heading', { name: 'Registra tu negocio 🌱' }),
  ).toBeVisible()

  await page.getByPlaceholder('Ej. Panadería El Trigo').fill('Panadería Prueba')
  await page.getByRole('combobox').selectOption({ label: 'Panadería' })
  await page.getByPlaceholder('Av. Principal 123').fill('Av. Principal 123')
  await page.getByPlaceholder('Miraflores').fill('San Juan de Lurigancho')
  await page.getByPlaceholder('+51 999 000 111').first().fill('+51 999 000 111')
  await page.getByPlaceholder('hola@tunegocio.pe').fill('negocio@example.com')
  await page.getByPlaceholder('Nombre').fill('Ana')
  await page.getByPlaceholder('Apellidos').fill('García')
  await page.getByPlaceholder('+51 999 000 111').nth(1).fill('+51 999 000 222')
  await page.getByPlaceholder('responsable@correo.pe').fill('ana@example.com')

  await page.getByRole('button', { name: 'Registrar negocio' }).click()
  await expect(
    page.getByRole('heading', { name: 'Solicitud enviada correctamente' }),
  ).toBeVisible()
})
