import type { ComercioSummary } from "./comercio";

export type OfertaEstado =
  | "disponible"
  | "suspendida"
  | "agotada"
  | "eliminada";

export interface CreateOfertaParams {
  uid: string;
  payload: OfertaPayload;
}

export interface OwnedOferta {
  id: string;
  data: OfertaDocument;
}

export interface OfertaConComercio {
  id: string;
  data: OfertaDocument;
  comercio: ComercioSummary | null;
}

export interface OfertaPayload {
  nombre_producto: string;
  id_categoria: string;
  descripcion: string;
  precio_original: number;
  precio_oferta: number;
  cantidad_disponible: number;
  horario_recojo: string;
  estado: "disponible";
  fecha_limite: string;
  imagen_url: string;
  /** Fecha de vencimiento del producto (YYYY-MM-DD), verificada con IA contra la foto de la etiqueta. */
  fecha_vencimiento?: string;
  imagen_verificacion_url?: string;
}

export interface OfertaDocument {
  id_producto: string;
  id_comercio: string;
  id_categoria: string;
  nombre_producto: string;
  descripcion: string;
  precio_original: number;
  precio_oferta: number;
  cantidad_disponible: number;
  horario_recojo: string;
  estado: string;
  fecha_limite: Date;
  imagen_url: string | null;
  fecha_vencimiento?: string;
  imagen_verificacion_url?: string | null;
  createdAt?: Date;
}
