export interface RegistroLeche {
  fecha: string; // ISO date
  manana?: { temperatura: string; hora: string; brix: string };
  tarde?: { temperatura: string; hora: string; brix: string };
}

export interface PesosGuachera {
  terneroId: string;
  pesoIngreso: number;
  pesoPreDesleche: number | null;
  fechaIngreso: string;
  fechaPreDesleche: string | null;
}

export interface StockItem {
  id: string;
  categoria: "Alimentación" | "Bienestar" | "Sanitización";
  nombre: string;
  cantidad: number;
  unidad: "unidades" | "kg" | "litros";
  nivelMinimo: number;
}
