import { describe, expect, it } from 'vitest'
import {
  isValidPhone,
  normalizePhone,
  sanitizePhone,
} from '../../src/validation/phone'

describe('phone validation', () => {
  it('sanitiza dejando únicamente nueve dígitos', () => {
    expect(sanitizePhone('+51 987-654-321')).toBe('519876543')
  })

  it('normaliza el código de país y conserva números locales', () => {
    expect(normalizePhone('+51 987654321')).toBe('987654321')
    expect(normalizePhone('987654321')).toBe('987654321')
  })

  it('rechaza números incompletos o con longitud incorrecta', () => {
    expect(isValidPhone('987654321')).toBe(true)
    expect(isValidPhone('98765432')).toBe(false)
    expect(isValidPhone('9876543210')).toBe(false)
  })
})
