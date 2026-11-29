import { useState } from "react";
import useOfertaImage from "./useOfertaImage";
import useExpirationEvidenceImage from "./useExpirationEvidenceImage";
import useOfertaSchedule from "./useOfertaSchedule";
import useOfertaSubmission from "./useOfertaSubmission";
import { DESCRIPCION_MAX, getPriceWarnings } from "../utils/ofertaForm";
import { calculateOfertaDiscount } from "../utils/ofertaDiscount";
import type {
  OfertaFormValidationContext,
  OfertaFormValues,
} from "../utils/ofertaFormTypes";

const INITIAL_VALUES: OfertaFormValues = {
  nombre_producto: "",
  id_categoria: "",
  descripcion: "",
  precio_original: "",
  precio_oferta: "",
  cantidad_disponible: "",
  horario_recojo: "",
  fecha_limite: "",
  fecha_vencimiento: "",
  imagen_url: "",
  imagen_verificacion_url: "",
};

export default function usePublicarOfertaForm() {
  const [form, setForm] = useState<OfertaFormValues>(INITIAL_VALUES);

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
    onHorarioChange: (value) => updateField("horario_recojo", value),
    onFechaChange: (value) => updateField("fecha_limite", value),
  });

  const {
    imageMode,
    imagePreview,
    imageError,
    urlInput,
    scanning: imageScanning,
    fileInputRef,
    handleFileChange,
    handleUrlChange,
    handlePreviewError,
    switchImageMode,
    removeImage,
    resetImage,
  } = useOfertaImage((value) => updateField("imagen_url", value));
  const {
    imageMode: verificationImageMode,
    imagePreview: verificationImagePreview,
    imageError: verificationImageError,
    fileInputRef: verificationFileInputRef,
    handleFileChange: handleVerificationFileChange,
    handleUrlChange: handleVerificationUrlChange,
    handlePreviewError: handleVerificationPreviewError,
    switchImageMode: switchVerificationImageMode,
    removeImage: removeVerificationImage,
    resetImage: resetVerificationImage,
  } = useOfertaImage((value) => updateField("imagen_verificacion_url", value));
  const expirationEvidence = useExpirationEvidenceImage(form.fecha_vencimiento);

  const getValidationContext = (): OfertaFormValidationContext => {
    const now = new Date();
    const ahoraLocal = new Date(
      now.getTime() - now.getTimezoneOffset() * 60_000,
    )
      .toISOString()
      .slice(0, 16);

    return {
      horarioInicio,
      horarioFin,
      fechaDia,
      fechaMes,
      fechaAnio,
      fechaHora,
      imageMode,
      verificationImageMode,
      ahoraLocal,
    };
  };

  const submission = useOfertaSubmission({
    getValues: () => form,
    getValidationContext,
    isExpirationVerified: (expectedDate) =>
      expirationEvidence.isValidated &&
      expirationEvidence.recognizedDate === expectedDate,
    onPublished: resetForm,
  });

  const [ofertaTouched, setOfertaTouched] = useState(false);
  const priceWarnings = getPriceWarnings(
    form.precio_original,
    form.precio_oferta,
    ofertaTouched,
  );
  const errors = {
    ...submission.errors,
    precio_original:
      submission.errors.precio_original ?? priceWarnings.precio_original,
    precio_oferta:
      submission.errors.precio_oferta ?? priceWarnings.precio_oferta,
  };

  const descripcionRestante = DESCRIPCION_MAX - form.descripcion.length;
  const { valid: descuentoValido, percentage: porcentajeDescuento } =
    calculateOfertaDiscount(form.precio_original, form.precio_oferta);

  function clearFieldError(field: keyof OfertaFormValues) {
    submission.clearErrorsFor(field);
  }

  function updateField<K extends keyof OfertaFormValues>(
    field: K,
    value: OfertaFormValues[K],
  ) {
    setForm((current) => ({ ...current, [field]: value }));
    clearFieldError(field);
    submission.clearStatus();
  }

  function resetForm() {
    setForm(INITIAL_VALUES);
    setOfertaTouched(false);
    resetSchedule();
    resetImage();
    resetVerificationImage();
    expirationEvidence.removeImage();
    submission.clearErrors();
    submission.clearStatus();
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
    verificationImageMode,
    verificationImagePreview,
    verificationImageError,
    verificationFileInputRef,
    descripcionRestante,
    descuentoValido:
      descuentoValido &&
      !priceWarnings.precio_original &&
      !priceWarnings.precio_oferta,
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
    handleVerificationFileChange,
    handleVerificationUrlChange,
    handleVerificationPreviewError,
    switchVerificationImageMode,
    removeVerificationImage,
    removeExpirationImage: expirationEvidence.removeImage,
    resetForm,
    handleSubmit: submission.handleSubmit,
  };
}
