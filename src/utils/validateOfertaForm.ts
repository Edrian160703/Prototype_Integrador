import { esFechaValida } from './ofertaDate'
import { isValidDateOnly } from './dateOnly'
import { isValidDecimal } from './ofertaNumber'
import type { FieldErrors, OfertaFormValidationContext, OfertaFormValues } from './ofertaFormTypes'

export const NOMBRE_MAX = 150
export const DESCRIPCION_MAX = 255
export const HORARIO_MAX = 100
export const IMAGEN_URL_MAX = 255
export const PRECIO_ORIGINAL_MAX = 100
export const PRECIO_OFERTA_MIN = 5
export const PRECIO_OFERTA_MAX = 50
export const EXPIRED_PRODUCT_DATE_ERROR = 'Fecha de Vencimiento Invalida - Producto Vencido'
export const DEADLINE_AFTER_EXPIRATION_ERROR = 'La fecha límite debe ser anterior a la fecha de vencimiento.'
export const DEADLINE_NOT_FUTURE_ERROR = 'La fecha límite debe ser posterior al momento actual.'

function isValidInteger(value: string): boolean {
  return /^\d+$/.test(value.trim())
}

export function validateOfertaForm(
  values: OfertaFormValues,
  context: OfertaFormValidationContext,
): FieldErrors {
  const nextErrors: FieldErrors = {}

  if (!values.nombre_producto.trim()) {
    nextErrors.nombre_producto = 'Ingresa el nombre del producto.'
  } else if (values.nombre_producto.length > NOMBRE_MAX) {
    nextErrors.nombre_producto = `Máximo ${NOMBRE_MAX} caracteres.`
  }

  if (!values.id_categoria) {
    nextErrors.id_categoria = 'Selecciona una categoría.'
  }

  if (!values.descripcion.trim()) {
    nextErrors.descripcion = 'Agrega una breve descripción del producto.'
  } else if (values.descripcion.length > DESCRIPCION_MAX) {
    nextErrors.descripcion = `Máximo ${DESCRIPCION_MAX} caracteres.`
  }

  if (!values.precio_original.trim()) {
    nextErrors.precio_original = 'Ingresa el precio original.'
  } else if (!isValidDecimal(values.precio_original) || Number(values.precio_original) <= 0) {
    nextErrors.precio_original = 'Ingresa un precio válido (ej. 25.90).'
  } else if (Number(values.precio_original) > PRECIO_ORIGINAL_MAX) {
    nextErrors.precio_original = `El precio original no puede superar S/ ${PRECIO_ORIGINAL_MAX}.`
  }

  if (!values.precio_oferta.trim()) {
    nextErrors.precio_oferta = 'Ingresa el precio de oferta.'
  } else if (!isValidDecimal(values.precio_oferta) || Number(values.precio_oferta) <= 0) {
    nextErrors.precio_oferta = 'Ingresa un precio válido (ej. 12.90).'
  } else if (
    Number(values.precio_oferta) < PRECIO_OFERTA_MIN ||
    Number(values.precio_oferta) > PRECIO_OFERTA_MAX
  ) {
    nextErrors.precio_oferta = `El precio de oferta debe estar entre S/ ${PRECIO_OFERTA_MIN} y S/ ${PRECIO_OFERTA_MAX}.`
  } else if (
    isValidDecimal(values.precio_original) &&
    Number(values.precio_oferta) >= Number(values.precio_original)
  ) {
    nextErrors.precio_oferta = 'Debe ser menor al precio original.'
  }

  if (!values.cantidad_disponible.trim()) {
    nextErrors.cantidad_disponible = 'Ingresa la cantidad disponible.'
  } else if (!isValidInteger(values.cantidad_disponible) || Number(values.cantidad_disponible) < 1) {
    nextErrors.cantidad_disponible = 'Ingresa un número entero mayor a 0.'
  }

  if (!context.horarioInicio || !context.horarioFin) {
    nextErrors.horario_recojo = 'Selecciona la hora de inicio y fin del recojo.'
  } else if (context.horarioInicio >= context.horarioFin) {
    nextErrors.horario_recojo = 'La hora de fin debe ser posterior a la de inicio.'
  } else if (values.horario_recojo.length > HORARIO_MAX) {
    nextErrors.horario_recojo = `Máximo ${HORARIO_MAX} caracteres.`
  }

  if (!values.imagen_url.trim()) {
    nextErrors.imagen_url = 'Sube la foto del producto y espera a que la IA la verifique.'
  } else if (context.imageMode === 'url' && values.imagen_url.length > IMAGEN_URL_MAX) {
    nextErrors.imagen_url = `La URL no debe superar los ${IMAGEN_URL_MAX} caracteres.`
  }

  if (!values.fecha_vencimiento) {
    nextErrors.fecha_vencimiento = 'Ingresa la fecha de vencimiento del producto.'
  } else if (!isValidDateOnly(values.fecha_vencimiento)) {
    nextErrors.fecha_vencimiento = 'Ingresa una fecha de vencimiento válida.'
  } else if (values.fecha_vencimiento < context.ahoraLocal.slice(0, 10)) {
    nextErrors.fecha_vencimiento = EXPIRED_PRODUCT_DATE_ERROR
  }

  if (!context.fechaDia || !context.fechaMes || !context.fechaAnio || !context.fechaHora) {
    nextErrors.fecha_limite = 'Completa la fecha y hora límite.'
  } else if (!esFechaValida(context.fechaDia, context.fechaMes, context.fechaAnio)) {
    nextErrors.fecha_limite = 'Ingresa una fecha válida.'
  } else if (
    isValidDateOnly(values.fecha_vencimiento)
    && values.fecha_limite.slice(0, 10) >= values.fecha_vencimiento
  ) {
    nextErrors.fecha_limite = DEADLINE_AFTER_EXPIRATION_ERROR
  } else if (values.fecha_limite <= context.ahoraLocal) {
    nextErrors.fecha_limite = DEADLINE_NOT_FUTURE_ERROR
  }

  return nextErrors
}

/**
 * Avisos inmediatos mientras se escribe, sin esperar a "Publicar".
 * El mínimo del precio de oferta solo se avisa al salir del campo para no molestar a mitad de escritura.
 */
export function getPriceWarnings(
  precioOriginal: string,
  precioOferta: string,
  ofertaTouched: boolean,
): Pick<FieldErrors, 'precio_original' | 'precio_oferta'> {
  const warnings: Pick<FieldErrors, 'precio_original' | 'precio_oferta'> = {}
  const original = precioOriginal.trim() && isValidDecimal(precioOriginal) ? Number(precioOriginal) : null
  const oferta = precioOferta.trim() && isValidDecimal(precioOferta) ? Number(precioOferta) : null

  if (original !== null && original > PRECIO_ORIGINAL_MAX) {
    warnings.precio_original = `El precio original no puede superar S/ ${PRECIO_ORIGINAL_MAX}.`
  }

  if (oferta !== null) {
    if (oferta > PRECIO_OFERTA_MAX || (ofertaTouched && oferta < PRECIO_OFERTA_MIN)) {
      warnings.precio_oferta = `El precio de oferta debe estar entre S/ ${PRECIO_OFERTA_MIN} y S/ ${PRECIO_OFERTA_MAX}.`
    } else if (ofertaTouched && original !== null && oferta >= original) {
      warnings.precio_oferta = 'Debe ser menor al precio original.'
    }
  }

  return warnings
}
