/** @deprecated The milk temperature now lives on the server (spec 024 S9); kept only because types/index.ts still re-exports it. */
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
