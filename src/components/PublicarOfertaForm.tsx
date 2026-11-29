import usePublicarOfertaForm from "../hooks/usePublicarOfertaForm";
import { CATEGORIAS_VISUALES } from "../config/ofertaCategories";
import {
  DESCRIPCION_MAX,
  IMAGEN_URL_MAX,
  normalizeDecimalOnBlur,
  sanitizeDecimalInput,
  NOMBRE_MAX,
} from "../utils/ofertaForm";

export default function PublicarOfertaForm() {
  const {
    form,
    horarioInicio,
    horarioFin,
    fechaDia,
    fechaMes,
    fechaAnio,
    fechaHora,
    errors,
    markOfertaTouched,
    imageMode,
    imagePreview,
    imageError,
    urlInput,
    imageScanning,
    expirationImagePreview,
    expirationImageError,
    expirationImageAnalyzing,
    expirationImageValidated,
    expirationImageInputRef,
    fileInputRef,
    verificationImageMode,
    verificationImagePreview,
    verificationImageError,
    verificationFileInputRef,
    descripcionRestante,
    descuentoValido,
    porcentajeDescuento,
    status,
    statusMessage,
    saving,
    updateField,
    handleHorarioInicioChange,
    handleHorarioFinChange,
    handleFechaChange,
    handleFileChange,
    handleExpirationImageChange,
    handleUrlChange,
    handlePreviewError,
    switchImageMode,
    removeImage,
    removeExpirationImage,
    handleVerificationFileChange,
    handleVerificationUrlChange,
    handleVerificationPreviewError,
    switchVerificationImageMode,
    removeVerificationImage,
    resetForm,
    handleSubmit,
  } = usePublicarOfertaForm();

  // Todo es obligatorio: foto del producto (verificada por IA), fecha de vencimiento y foto de la
  // etiqueta que coincida con esa fecha.
  const missingRequirements = [
    !form.imagen_url && "foto del producto verificada por IA",
    !form.fecha_vencimiento && "fecha de vencimiento",
    !expirationImageValidated &&
      "foto de la etiqueta que coincida con la fecha",
  ].filter(Boolean) as string[];
  const canPublish =
    !imageScanning &&
    !expirationImageAnalyzing &&
    missingRequirements.length === 0;

  return (
    <form className="oferta-form" onSubmit={handleSubmit} noValidate>
      {/* ---------- Datos del producto ---------- */}
      <section
        className="profile-section"
        aria-labelledby="oferta-producto-title"
      >
        <header className="profile-section-head">
          <span className="profile-section-icon" aria-hidden="true">
            🥐
          </span>
          <div>
            <h2 id="oferta-producto-title">Datos del producto</h2>
            <p>Describe el excedente que quieres ofrecer a tu comunidad.</p>
          </div>
        </header>

        <div className="field">
          <label htmlFor="oferta-nombre">Nombre del producto</label>
          <input
            id="oferta-nombre"
            value={form.nombre_producto}
            maxLength={NOMBRE_MAX}
            onChange={(event) =>
              updateField("nombre_producto", event.target.value)
            }
            placeholder="Ej. Caja sorpresa de panadería"
            aria-invalid={Boolean(errors.nombre_producto)}
          />
          <div className="field-label-row">
            {errors.nombre_producto ? (
              <span className="field-error">{errors.nombre_producto}</span>
            ) : (
              <span />
            )}
            <small className="field-hint">
              {form.nombre_producto.length}/{NOMBRE_MAX}
            </small>
          </div>
        </div>

        <div className="field">
          <label htmlFor="oferta-categoria">Categoría</label>
          <select
            id="oferta-categoria"
            value={form.id_categoria}
            onChange={(event) =>
              updateField("id_categoria", event.target.value)
            }
            aria-invalid={Boolean(errors.id_categoria)}
          >
            <option value="" disabled>
              Selecciona una categoría
            </option>
            {CATEGORIAS_VISUALES.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.label}
              </option>
            ))}
          </select>
          {errors.id_categoria && (
            <span className="field-error">{errors.id_categoria}</span>
          )}
        </div>

        <div className="field">
          <label htmlFor="oferta-descripcion">Descripción</label>
          <textarea
            id="oferta-descripcion"
            value={form.descripcion}
            maxLength={DESCRIPCION_MAX}
            onChange={(event) => updateField("descripcion", event.target.value)}
            placeholder="Cuenta qué incluye el producto, ingredientes o detalles útiles para el consumidor."
            aria-invalid={Boolean(errors.descripcion)}
          />
          <div className="field-label-row">
            {errors.descripcion ? (
              <span className="field-error">{errors.descripcion}</span>
            ) : (
              <span />
            )}
            <small
              className={`field-hint${descripcionRestante <= 20 ? " is-low" : ""}`}
            >
              {descripcionRestante} caracteres restantes
            </small>
          </div>
        </div>
      </section>

      {/* ---------- Precio y disponibilidad ---------- */}
      <section
        className="profile-section"
        aria-labelledby="oferta-precio-title"
      >
        <header className="profile-section-head">
          <span className="profile-section-icon" aria-hidden="true">
            💰
          </span>
          <div>
            <h2 id="oferta-precio-title">Precio y disponibilidad</h2>
            <p>Define el descuento y cuántas unidades tienes para ofrecer.</p>
          </div>
        </header>

        <div className="field-row">
          <div className="field">
            <label htmlFor="oferta-precio-original">Precio original (S/)</label>
            <input
              id="oferta-precio-original"
              type="text"
              inputMode="decimal"
              value={form.precio_original}
              onChange={(event) =>
                updateField(
                  "precio_original",
                  sanitizeDecimalInput(event.target.value),
                )
              }
              onBlur={(event) =>
                updateField(
                  "precio_original",
                  normalizeDecimalOnBlur(event.target.value),
                )
              }
              maxLength={6}
              placeholder="Ej. 25.90"
              aria-invalid={Boolean(errors.precio_original)}
            />
            {errors.precio_original && (
              <span className="field-error">{errors.precio_original}</span>
            )}
          </div>
          <div className="field">
            <label htmlFor="oferta-precio-oferta">Precio de oferta (S/)</label>
            <input
              id="oferta-precio-oferta"
              type="text"
              inputMode="decimal"
              value={form.precio_oferta}
              onChange={(event) =>
                updateField(
                  "precio_oferta",
                  sanitizeDecimalInput(event.target.value),
                )
              }
              onBlur={(event) => {
                markOfertaTouched();
                updateField(
                  "precio_oferta",
                  normalizeDecimalOnBlur(event.target.value),
                );
              }}
              maxLength={5}
              placeholder="Ej. 12.90"
              aria-invalid={Boolean(errors.precio_oferta)}
            />
            {errors.precio_oferta && (
              <span className="field-error">{errors.precio_oferta}</span>
            )}
          </div>
        </div>

        {descuentoValido && (
          <p className="oferta-descuento-tag">
            🏷️ {porcentajeDescuento}% de descuento
          </p>
        )}

        <div className="field-row">
          <div className="field">
            <label htmlFor="oferta-cantidad">Cantidad disponible</label>
            <input
              id="oferta-cantidad"
              type="text"
              inputMode="numeric"
              value={form.cantidad_disponible}
              onChange={(event) =>
                updateField(
                  "cantidad_disponible",
                  event.target.value.replace(/[^\d]/g, ""),
                )
              }
              maxLength={4}
              placeholder="Ej. 8"
              aria-invalid={Boolean(errors.cantidad_disponible)}
            />
            {errors.cantidad_disponible && (
              <span className="field-error">{errors.cantidad_disponible}</span>
            )}
          </div>
          <div className="field">
            <label htmlFor="oferta-estado">Estado de la publicación</label>
            <div className="oferta-estado-badge" id="oferta-estado">
              <span className="oferta-estado-dot" aria-hidden="true" />{" "}
              Disponible
            </div>
            <small className="field-hint">
              Se activa automáticamente al publicar.
            </small>
          </div>
        </div>
      </section>

      {/* ---------- Imagen de verificación ---------- */}
      <section
        className="profile-section"
        aria-labelledby="oferta-verificacion-title"
      >
        <header className="profile-section-head">
          <span className="profile-section-icon" aria-hidden="true">
            🔎
          </span>
          <div>
            <h2 id="oferta-verificacion-title">Validación de vencimiento</h2>
            <p>
              Anexa una segunda imagen para verificar la disponibilidad de tu
              producto.
            </p>
          </div>
        </header>

        <div className="tabs oferta-image-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            className={`tab${verificationImageMode === "upload" ? " active" : ""}`}
            aria-selected={verificationImageMode === "upload"}
            onClick={() => switchVerificationImageMode("upload")}
          >
            Subir imagen
          </button>
          <button
            type="button"
            role="tab"
            className={`tab${verificationImageMode === "url" ? " active" : ""}`}
            aria-selected={verificationImageMode === "url"}
            onClick={() => switchVerificationImageMode("url")}
          >
            Usar una URL
          </button>
        </div>

        {verificationImageMode === "upload" ? (
          <div className="field oferta-image-field">
            <label htmlFor="oferta-verificacion-file">
              Segunda imagen (JPG, PNG o WEBP, máx. 5 MB)
            </label>
            <input
              id="oferta-verificacion-file"
              type="file"
              accept="image/*"
              ref={verificationFileInputRef}
              onChange={handleVerificationFileChange}
            />
          </div>
        ) : (
          <div className="field oferta-image-field">
            <label htmlFor="oferta-verificacion-url">
              URL de la segunda imagen
            </label>
            <input
              id="oferta-verificacion-url"
              type="url"
              maxLength={IMAGEN_URL_MAX}
              value={form.imagen_verificacion_url ?? ""}
              onChange={(event) =>
                handleVerificationUrlChange(event.target.value)
              }
              placeholder="https://misitio.com/imagenes/producto.jpg"
              aria-invalid={Boolean(errors.imagen_verificacion_url)}
            />
            {errors.imagen_verificacion_url && (
              <span className="field-error">
                {errors.imagen_verificacion_url}
              </span>
            )}
          </div>
        )}
        {verificationImageError && (
          <span className="field-error">{verificationImageError}</span>
        )}

        {verificationImagePreview && (
          <div className="oferta-image-preview">
            <img
              src={verificationImagePreview}
              alt="Vista previa de la segunda imagen"
              onError={handleVerificationPreviewError}
            />
            <button
              type="button"
              className="oferta-image-remove"
              onClick={removeVerificationImage}
              aria-label="Quitar segunda imagen"
            >
              ×
            </button>
          </div>
        )}
      </section>

      {/* ---------- Recojo ---------- */}
      <section
        className="profile-section"
        aria-labelledby="oferta-recojo-title"
      >
        <header className="profile-section-head">
          <span className="profile-section-icon" aria-hidden="true">
            🕒
          </span>
          <div>
            <h2 id="oferta-recojo-title">Recojo del pedido</h2>
            <p>
              Indica cuándo y hasta qué momento estará disponible esta oferta.
            </p>
          </div>
        </header>

        <div className="field-row">
          <div className="field">
            <label htmlFor="oferta-horario-inicio">Horario de recojo</label>
            <div className="oferta-horario-row">
              <input
                id="oferta-horario-inicio"
                type="time"
                value={horarioInicio}
                onChange={(event) =>
                  handleHorarioInicioChange(event.target.value)
                }
                aria-label="Hora de inicio del recojo"
                aria-invalid={Boolean(errors.horario_recojo)}
              />
              <span className="oferta-horario-separador">a</span>
              <input
                id="oferta-horario-fin"
                type="time"
                value={horarioFin}
                onChange={(event) => handleHorarioFinChange(event.target.value)}
                aria-label="Hora de fin del recojo"
                aria-invalid={Boolean(errors.horario_recojo)}
              />
            </div>
            {errors.horario_recojo && (
              <span className="field-error">{errors.horario_recojo}</span>
            )}
          </div>
          <div className="field">
            <label htmlFor="oferta-fecha-dia">Fecha y hora límite</label>
            <div className="oferta-fecha-row">
              <input
                id="oferta-fecha-dia"
                type="number"
                inputMode="numeric"
                min={1}
                max={31}
                placeholder="DD"
                value={fechaDia}
                onChange={(event) =>
                  handleFechaChange(
                    "dia",
                    event.target.value.replace(/[^\d]/g, "").slice(0, 2),
                  )
                }
                aria-label="Día"
                aria-invalid={Boolean(errors.fecha_limite)}
              />
              <span className="oferta-fecha-separador">/</span>
              <input
                id="oferta-fecha-mes"
                type="number"
                inputMode="numeric"
                min={1}
                max={12}
                placeholder="MM"
                value={fechaMes}
                onChange={(event) =>
                  handleFechaChange(
                    "mes",
                    event.target.value.replace(/[^\d]/g, "").slice(0, 2),
                  )
                }
                aria-label="Mes"
                aria-invalid={Boolean(errors.fecha_limite)}
              />
              <span className="oferta-fecha-separador">/</span>
              <input
                id="oferta-fecha-anio"
                type="number"
                inputMode="numeric"
                placeholder="AAAA"
                value={fechaAnio}
                onChange={(event) =>
                  handleFechaChange(
                    "anio",
                    event.target.value.replace(/[^\d]/g, "").slice(0, 4),
                  )
                }
                aria-label="Año"
                aria-invalid={Boolean(errors.fecha_limite)}
              />
              <input
                id="oferta-fecha-hora"
                type="time"
                value={fechaHora}
                onChange={(event) =>
                  handleFechaChange("hora", event.target.value)
                }
                aria-label="Hora límite"
                aria-invalid={Boolean(errors.fecha_limite)}
              />
            </div>
            {errors.fecha_limite && (
              <span className="field-error">{errors.fecha_limite}</span>
            )}
          </div>
        </div>
      </section>

      {/* ---------- Vencimiento ---------- */}
      <section
        className="profile-section"
        aria-labelledby="oferta-vencimiento-title"
      >
        <header className="profile-section-head">
          <span className="profile-section-icon" aria-hidden="true">
            📅
          </span>
          <div>
            <h2 id="oferta-vencimiento-title">Vencimiento del producto</h2>
            <p>
              La fecha y la foto de la etiqueta son obligatorias y deben
              coincidir.
            </p>
          </div>
        </header>

        <div className="field">
          <label htmlFor="oferta-fecha-vencimiento">
            Fecha de vencimiento del producto
          </label>
          <input
            id="oferta-fecha-vencimiento"
            type="date"
            required
            value={form.fecha_vencimiento}
            onChange={(event) =>
              updateField("fecha_vencimiento", event.target.value)
            }
            aria-invalid={Boolean(errors.fecha_vencimiento)}
          />
          {errors.fecha_vencimiento && (
            <span className="field-error">{errors.fecha_vencimiento}</span>
          )}
        </div>

        <div className="field oferta-image-field">
          <label htmlFor="oferta-evidencia-vencimiento">
            Foto de la etiqueta de vencimiento (JPG, PNG o WEBP, máx. 5 MB)
          </label>
          <input
            id="oferta-evidencia-vencimiento"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            ref={expirationImageInputRef}
            onChange={handleExpirationImageChange}
          />
        </div>

        {expirationImageAnalyzing && (
          <span className="field-hint" role="status" aria-live="polite">
            Verificando fecha de vencimiento con IA…
          </span>
        )}
        {expirationImageValidated && (
          <span className="field-hint" role="status" aria-live="polite">
            ✓ La fecha de la etiqueta coincide.
          </span>
        )}
        {expirationImageError && (
          <span className="field-error" role="alert">
            {expirationImageError}
          </span>
        )}

        {expirationImagePreview && (
          <div className="oferta-image-preview">
            <img
              src={expirationImagePreview}
              alt="Vista previa de la etiqueta de vencimiento"
            />
            <button
              type="button"
              className="oferta-image-remove"
              onClick={removeExpirationImage}
              aria-label="Quitar foto de vencimiento"
            >
              ×
            </button>
          </div>
        )}
      </section>

      {/* ---------- Imagen ---------- */}
      <section
        className="profile-section"
        aria-labelledby="oferta-imagen-title"
      >
        <header className="profile-section-head">
          <span className="profile-section-icon" aria-hidden="true">
            🖼️
          </span>
          <div>
            <h2 id="oferta-imagen-title">Imagen del producto</h2>
            <p>
              Una buena foto aumenta las probabilidades de que reserven tu
              oferta.
            </p>
          </div>
        </header>

        <div className="tabs oferta-image-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            className={`tab${imageMode === "upload" ? " active" : ""}`}
            aria-selected={imageMode === "upload"}
            onClick={() => switchImageMode("upload")}
          >
            Subir imagen
          </button>
          <button
            type="button"
            role="tab"
            className={`tab${imageMode === "url" ? " active" : ""}`}
            aria-selected={imageMode === "url"}
            onClick={() => switchImageMode("url")}
          >
            Usar una URL
          </button>
        </div>

        {imageMode === "upload" ? (
          <div className="field oferta-image-field">
            <label htmlFor="oferta-imagen-file">
              Archivo de imagen (JPG, PNG o WEBP, máx. 5 MB)
            </label>
            <input
              id="oferta-imagen-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              ref={fileInputRef}
              onChange={handleFileChange}
            />
          </div>
        ) : (
          <div className="field oferta-image-field">
            <label htmlFor="oferta-imagen-url">URL de la imagen</label>
            <input
              id="oferta-imagen-url"
              type="url"
              maxLength={IMAGEN_URL_MAX}
              value={urlInput}
              onChange={(event) => handleUrlChange(event.target.value)}
              placeholder="https://misitio.com/imagenes/producto.jpg"
              aria-invalid={Boolean(errors.imagen_url)}
            />
            {errors.imagen_url && (
              <span className="field-error">{errors.imagen_url}</span>
            )}
          </div>
        )}

        {imageScanning && (
          <span className="field-hint" role="status" aria-live="polite">
            Analizando imagen con IA…
          </span>
        )}
        {imageError && <span className="field-error">{imageError}</span>}
        {imageMode === "upload" && errors.imagen_url && !imageError && (
          <span className="field-error">{errors.imagen_url}</span>
        )}

        {imagePreview && (
          <div className="oferta-image-preview">
            <img
              src={imagePreview}
              alt="Vista previa del producto"
              onError={handlePreviewError}
            />
            <button
              type="button"
              className="oferta-image-remove"
              onClick={removeImage}
              aria-label="Quitar imagen"
            >
              ×
            </button>
          </div>
        )}
      </section>

      <div className="profile-actions oferta-actions">
        {missingRequirements.length > 0 && (
          <p className="field-hint" role="status" aria-live="polite">
            Para publicar falta: {missingRequirements.join(", ")}.
          </p>
        )}
        <p
          className={`profile-status${status === "error" ? " is-error" : status === "saved" ? " is-saved" : ""}`}
          role="status"
          aria-live="polite"
        >
          {statusMessage}
        </p>
        <div className="profile-actions-buttons">
          <button
            type="button"
            className="btn btn-outline"
            onClick={resetForm}
            disabled={saving}
          >
            Limpiar formulario
          </button>
          <button
            type="submit"
            className="btn btn-primary btn-publish"
            disabled={saving || !canPublish}
          >
            {saving ? "Publicando..." : "Publicar oferta"}
          </button>
        </div>
      </div>
    </form>
  );
}
