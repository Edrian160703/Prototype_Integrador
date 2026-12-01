import { useState, type FormEvent } from 'react'
import useOfertaImage from './useOfertaImage'
import useExpirationEvidenceImage from './useExpirationEvidenceImage'
import useOfertaSchedule from './useOfertaSchedule'
import useOfertaSubmission from './useOfertaSubmission'
import { DESCRIPCION_MAX, getPriceWarnings } from '../utils/ofertaForm'
import { calculateOfertaDiscount } from '../utils/ofertaDiscount'
import {
  currentDateOnly,
  currentLocalDateTime,
  isValidDateOnly,
} from '../utils/dateOnly'
import {
  DEADLINE_AFTER_EXPIRATION_ERROR,
  DEADLINE_NOT_FUTURE_ERROR,
  EXPIRED_PRODUCT_DATE_ERROR,
} from '../utils/validateOfertaForm'
import type {
  OfertaFormValidationContext,
  OfertaFormValues,
} from '../utils/ofertaFormTypes'

const INITIAL_VALUES: OfertaFormValues = {
  nombre_producto: '',
  id_categoria: '',
  descripcion: '',
  precio_original: '',
  precio_oferta: '',
  cantidad_disponible: '',
  horario_recojo: '',
  fecha_limite: '',
  fecha_vencimiento: '',
  imagen_url: '',
}

export default function usePublicarOfertaForm() {
  const [form, setForm] = useState<OfertaFormValues>(INITIAL_VALUES)

  const {
    horarioInicio,
    horarioFin,
    fechaDia,
    fechaMes,
    fechaAnio,
    fechaHora,
    handleHorarioInicioChange,
    handleHorarioFinChange,
    handleFechaChange,
    resetSchedule,
  } = useOfertaSchedule({
    onHorarioChange: (value) => updateField('horario_recojo', value),
    onFechaChange: (value) => updateField('fecha_limite', value),
  })

  const {
    imageMode,
    imagePreview,
    selectedImage: foodImage,
    imageError,
    urlInput,
    scanning: imageScanning,
    fileInputRef,
    handleFileChange,
    handleUrlChange,
    handlePreviewError,
    verifyProductName,
    switchImageMode,
    removeImage,
    resetImage,
  } = useOfertaImage(
    (value) => updateField('imagen_url', value),
    undefined,
    form.nombre_producto,
  )
  const expirationEvidence = useExpirationEvidenceImage(form.fecha_vencimiento)

  const getValidationContext = (): OfertaFormValidationContext => {
    return {
      horarioInicio,
      horarioFin,
      fechaDia,
      fechaMes,
      fechaAnio,
      fechaHora,
      imageMode,
      ahoraLocal: currentLocalDateTime(),
    }
  }

  const submission = useOfertaSubmission({
    getValues: () => form,
    getValidationContext,
    isExpirationVerified: (expectedDate) =>
      expirationEvidence.isValidated && expirationEvidence.recognizedDate === expectedDate,
    onPublished: resetForm,
  })
  const todayDateOnly = currentDateOnly()
  const expirationDateError = isValidDateOnly(form.fecha_vencimiento)
    && form.fecha_vencimiento < todayDateOnly
    ? EXPIRED_PRODUCT_DATE_ERROR
    : submission.errors.fecha_vencimiento
  const deadlineDate = form.fecha_limite.slice(0, 10)
  const deadlineDateError = isValidDateOnly(form.fecha_vencimiento)
    && isValidDateOnly(deadlineDate)
    && deadlineDate >= form.fecha_vencimiento
    ? DEADLINE_AFTER_EXPIRATION_ERROR
    : form.fecha_limite && form.fecha_limite <= currentLocalDateTime()
      ? DEADLINE_NOT_FUTURE_ERROR
      : submission.errors.fecha_limite

  const [ofertaTouched, setOfertaTouched] = useState(false)
  const priceWarnings = getPriceWarnings(form.precio_original, form.precio_oferta, ofertaTouched)
  const errors = {
    ...submission.errors,
    fecha_limite: deadlineDateError,
    fecha_vencimiento: expirationDateError,
    precio_original: submission.errors.precio_original ?? priceWarnings.precio_original,
    precio_oferta: submission.errors.precio_oferta ?? priceWarnings.precio_oferta,
  }

  const descripcionRestante = DESCRIPCION_MAX - form.descripcion.length
  const { valid: descuentoValido, percentage: porcentajeDescuento } = calculateOfertaDiscount(
    form.precio_original,
    form.precio_oferta,
  )

  function clearFieldError(field: keyof OfertaFormValues) {
    submission.clearErrorsFor(field)
  }

  function updateField<K extends keyof OfertaFormValues>(
    field: K,
    value: OfertaFormValues[K],
  ) {
    setForm((current) => ({ ...current, [field]: value }))
    clearFieldError(field)
    submission.clearStatus()
  }

  function resetForm() {
    setForm(INITIAL_VALUES)
    setOfertaTouched(false)
    resetSchedule()
    resetImage()
    expirationEvidence.removeImage()
    submission.clearErrors()
    submission.clearStatus()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const productName = form.nombre_producto.trim()
    if (foodImage && productName && !(await verifyProductName(productName))) return
    await submission.handleSubmit(event)
  }

  return {
    form,
    horarioInicio,
    horarioFin,
    fechaDia,
    fechaMes,
    fechaAnio,
    fechaHora,
    errors,
    markOfertaTouched: () => setOfertaTouched(true),
    todayDateOnly,
    imageMode,
    imagePreview,
    imageError,
    urlInput,
    imageScanning,
    expirationImagePreview: expirationEvidence.preview,
    expirationImageError: expirationEvidence.message,
    expirationImageAnalyzing: expirationEvidence.isAnalyzing,
    expirationImageValidated: expirationEvidence.isValidated,
    expirationImageInputRef: expirationEvidence.inputRef,
    fileInputRef,
    descripcionRestante,
    descuentoValido: descuentoValido && !priceWarnings.precio_original && !priceWarnings.precio_oferta,
    porcentajeDescuento,
    status: submission.status,
    statusMessage: submission.statusMessage,
    saving: submission.saving,
    updateField,
    handleHorarioInicioChange,
    handleHorarioFinChange,
    handleFechaChange,
    handleFileChange,
    handleExpirationImageChange: expirationEvidence.handleFileChange,
    handleUrlChange,
    handlePreviewError,
    switchImageMode,
    removeImage,
    removeExpirationImage: expirationEvidence.removeImage,
    resetForm,
    handleSubmit,
  }
}
