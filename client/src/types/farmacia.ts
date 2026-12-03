export type CategoriaFarmacia =
  | "Medicamentos"
  | "Insumos de aplicación"
  | "Material de curación"
  | "Equipamiento"
  | "Insumos de calostro";

export type UnidadMedida = "und" | "ml" | "mg" | "gr" | "dosis" | "comp" | "amp" | "frasco";

export type TipoMovimiento = "ENTRADA" | "SALIDA" | "AJUSTE";

export interface ProductoFarmacia {
  id: string;
  nombre: string;
  categoria: CategoriaFarmacia;
  presentacion: string;
  concentracion: string;
  unidadMedida: UnidadMedida;
  stockActual: number;
  stockMinimo: number;
  lote: string;
  fechaVencimiento: string;
  proveedor: string;
  observaciones: string;
  activo: boolean;
}

export interface MovimientoFarmacia {
  id: string;
  productoId: string;
  tipo: TipoMovimiento;
  cantidad: number;
  unidadMedida: UnidadMedida;
  stockAnterior: number;
  stockNuevo: number;
  destino: string;
  observacion: string;
  createdAt: string;
}
