import { useForm } from "react-hook-form";
import { ArrowLeft, WifiOff } from "lucide-react";
import type { PrePartoMedicacion } from "../../../app/data/clinicalTypes";

type Sexo = "M" | "H";
type EstadoGeneral = "Estable" | "Deprimido" | "Crítico";
type ColorMucosas = "Rosado" | "Pálido" | "Cianótico" | "Ictérico";
type ReflejoSuccion = "Normal" | "Débil" | "Ausente";

interface TerneroFormShape {
  id: string;
  botonIdentificatorio: string;
  caravana: string;
  fechaNacimiento: string;
  horaParto: string;
  tipoParto: string;
  vacaMadre: string;
  peso: number;
  sexo: Sexo;
  estadoGeneral: EstadoGeneral;
  colorMucosas: ColorMucosas;
  reflejoSuccion: ReflejoSuccion;
  dificultadRespiratoria: boolean;
  debilidad: boolean;
  malformaciones: boolean;
  partoDistocico: boolean;
  calostrado: boolean;
  calidadCalostro: string;
  horaCalostrado: string;
  tratamientosPreparto: PrePartoMedicacion[];
  seParaNormal: boolean;
  dificultadesPararse: string;
  estadoPreparto: string;
  creadoPor: string;
  fechaCreacion: string;
}

export type PrePartoFormData = Omit<TerneroFormShape, "id" | "estadoPreparto" | "creadoPor" | "fechaCreacion" | "fechaIngresoGuachera">;

interface PrePartoFormProps {
  editingTernero?: TerneroFormShape;
  offline: boolean;
  onSave: (data: PrePartoFormData) => void;
  onCancel: () => void;
}

interface FormValues {
  fechaNacimiento: string;
  horaParto: string;
  tipoParto: string;
  vacaMadre: string;
  sexo: Sexo;
  botonIdentificatorio: string;
  caravana: string;
  calostrado: "si" | "no";
  calidadCalostro: string;
  horaCalostrado: string;
  niketamida: boolean;
  niketamidaHora: string;
  dexa: boolean;
  dexaHora: string;
  metacam: boolean;
  metacamHora: string;
  bisolvon: boolean;
  bisolvonHora: string;
  atb: boolean;
  atbHora: string;
  seParaNormal: "si" | "no";
  dificultadesPararse: string;
  estadoGeneral: EstadoGeneral;
  colorMucosas: ColorMucosas;
  reflejoSuccion: ReflejoSuccion;
  dificultadRespiratoria: boolean;
  debilidad: boolean;
  malformaciones: boolean;
  partoDistocico: boolean;
}

function defaultValuesFromTernero(t?: TerneroFormShape): FormValues {
  if (!t) {
    return {
      fechaNacimiento: "",
      horaParto: "",
      tipoParto: "A1",
      vacaMadre: "",
      sexo: "M",
      botonIdentificatorio: "",
      caravana: "",
      calostrado: "no",
      calidadCalostro: "",
      horaCalostrado: "",
      niketamida: false,
      niketamidaHora: "",
      dexa: false,
      dexaHora: "",
      metacam: false,
      metacamHora: "",
      bisolvon: false,
      bisolvonHora: "",
      atb: false,
      atbHora: "",
      seParaNormal: "si",
      dificultadesPararse: "",
      estadoGeneral: "Estable",
      colorMucosas: "Rosado",
      reflejoSuccion: "Normal",
      dificultadRespiratoria: false,
      debilidad: false,
      malformaciones: false,
      partoDistocico: false,
    };
  }

  const datePart = t.fechaNacimiento?.split("T")[0] || "";
  const timePart = t.horaParto || (t.fechaNacimiento?.includes("T") ? t.fechaNacimiento.split("T")[1]?.slice(0, 5) : "") || "";

  const getMedHora = (name: string) =>
    (t.tratamientosPreparto || []).find((m) => m.medicamento === name)?.horaAplicacion || "";

  return {
    fechaNacimiento: datePart,
    horaParto: timePart,
    tipoParto: ["A1", "A2", "A3", "F"].includes(t.tipoParto) ? t.tipoParto : "A1",
    vacaMadre: t.vacaMadre,
    sexo: t.sexo,
    botonIdentificatorio: t.botonIdentificatorio,
    caravana: t.caravana,
    calostrado: t.calostrado ? "si" : "no",
    calidadCalostro: t.calidadCalostro || "",
    horaCalostrado: t.horaCalostrado || "",
    niketamida: (t.tratamientosPreparto || []).some((m) => m.medicamento === "NIKETAMIDA"),
    niketamidaHora: getMedHora("NIKETAMIDA"),
    dexa: (t.tratamientosPreparto || []).some((m) => m.medicamento === "DEXA"),
    dexaHora: getMedHora("DEXA"),
    metacam: (t.tratamientosPreparto || []).some((m) => m.medicamento === "METACAM"),
    metacamHora: getMedHora("METACAM"),
    bisolvon: (t.tratamientosPreparto || []).some((m) => m.medicamento === "BISOLVON"),
    bisolvonHora: getMedHora("BISOLVON"),
    atb: (t.tratamientosPreparto || []).some((m) => m.medicamento === "ATB"),
    atbHora: getMedHora("ATB"),
    seParaNormal: t.seParaNormal !== undefined ? (t.seParaNormal ? "si" : "no") : "si",
    dificultadesPararse: t.dificultadesPararse || "",
    estadoGeneral: t.estadoGeneral,
    colorMucosas: t.colorMucosas,
    reflejoSuccion: t.reflejoSuccion,
    dificultadRespiratoria: t.dificultadRespiratoria,
    debilidad: t.debilidad,
    malformaciones: t.malformaciones,
    partoDistocico: t.partoDistocico,
  };
}

function buildPrePartoFormData(values: FormValues): PrePartoFormData {
  const medicamentos: PrePartoMedicacion[] = [];
  if (values.niketamida) medicamentos.push({ medicamento: "NIKETAMIDA", horaAplicacion: values.niketamidaHora });
  if (values.dexa) medicamentos.push({ medicamento: "DEXA", horaAplicacion: values.dexaHora });
  if (values.metacam) medicamentos.push({ medicamento: "METACAM", horaAplicacion: values.metacamHora });
  if (values.bisolvon) medicamentos.push({ medicamento: "BISOLVON", horaAplicacion: values.bisolvonHora });
  if (values.atb) medicamentos.push({ medicamento: "ATB", horaAplicacion: values.atbHora });

  const tipoParto = values.tipoParto;

  return {
    fechaNacimiento: `${values.fechaNacimiento}T${values.horaParto}:00`,
    horaParto: values.horaParto,
    tipoParto,
    vacaMadre: values.vacaMadre,
    sexo: values.sexo,
    botonIdentificatorio: values.botonIdentificatorio,
    caravana: values.caravana,
    peso: 0,
    calostrado: values.calostrado === "si",
    calidadCalostro: values.calostrado === "si" ? values.calidadCalostro : "",
    horaCalostrado: values.calostrado === "si" ? values.horaCalostrado : "",
    tratamientosPreparto: medicamentos,
    seParaNormal: values.seParaNormal === "si",
    dificultadesPararse: values.seParaNormal === "no" ? values.dificultadesPararse : "",
    estadoGeneral: values.estadoGeneral,
    colorMucosas: values.colorMucosas,
    reflejoSuccion: values.reflejoSuccion,
    dificultadRespiratoria: values.dificultadRespiratoria,
    debilidad: values.debilidad,
    malformaciones: values.malformaciones,
    partoDistocico: values.partoDistocico,
  };
}

const INPUT_CLS =
  "w-full px-3 py-2.5 bg-input-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60 transition-all";

const BTN_GRP_CLS = (active: boolean, activeCls?: string) =>
  `py-2.5 rounded-lg text-sm font-medium border bg-input-background transition-all ${
    active
      ? activeCls || "bg-primary/10 border-primary/60 text-primary"
      : "border-border text-muted-foreground"
  }`;

const RE_BOTON = /^\d{5}-\d{10}$/;

export default function PrePartoForm({ editingTernero, offline, onSave, onCancel }: PrePartoFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    setValue,
  } = useForm<FormValues>({
    defaultValues: defaultValuesFromTernero(editingTernero),
  });

  const sexo = watch("sexo");
  const calostrado = watch("calostrado");
  const seParaNormal = watch("seParaNormal");
  const botonVal = watch("botonIdentificatorio");

  const estadoGeneral = watch("estadoGeneral");
  const reflejoSuccion = watch("reflejoSuccion");

  const onSubmit = (values: FormValues) => {
    const data = buildPrePartoFormData(values);
    onSave(data);
  };

  return (
    <div className="min-h-screen bg-background font-sans">
      <header className="bg-primary sticky top-0 z-10 shadow-sm">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center gap-3">
          <button
            onClick={onCancel}
            className="p-1.5 rounded-full hover:bg-primary-foreground/10 text-primary-foreground/70 hover:text-primary-foreground transition-all"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="flex-1">
            <p className="font-mono text-xs tracking-[0.2em] uppercase text-primary-foreground/50">
              {editingTernero ? "Editar registro" : "Nuevo registro"}
            </p>
            <h1 className="font-serif font-bold text-lg text-primary-foreground leading-tight">
              {editingTernero ? `Editando ${editingTernero.id}` : "Pre-Parto — Ternero Recién Nacido"}
            </h1>
            {editingTernero && (
              <span className="inline-block mt-1">
                {(() => {
                  const map: Record<string, { label: string; cls: string }> = {
                    EN_REVISION: { label: "EN REVISIÓN", cls: "bg-amber-100 text-amber-800 border-amber-300" },
                    LISTO: { label: "LISTO", cls: "bg-emerald-100 text-emerald-800 border-emerald-300" },
                    NO_LISTO: { label: "NO LISTO", cls: "bg-red-100 text-red-800 border-red-300" },
                    INGRESADO: { label: "INGRESADO", cls: "bg-blue-100 text-blue-800 border-blue-300" },
                  };
                  const s = map[editingTernero.estadoPreparto] || map.EN_REVISION;
                  return (
                    <span
                      className={`inline-block font-mono text-xs font-semibold tracking-widest px-2 py-0.5 rounded border ${s.cls}`}
                    >
                      {s.label}
                    </span>
                  );
                })()}
              </span>
            )}
          </div>
          {offline && (
            <span className="flex items-center gap-1 text-amber-300 text-xs font-mono">
              <WifiOff size={11} /> OFFLINE
            </span>
          )}
        </div>
      </header>

      <form onSubmit={handleSubmit(onSubmit)}>
        <main className="max-w-lg mx-auto p-4 pb-32 space-y-4">
          {/* ── Section: Parto ────────────────────────────────────── */}
          <section className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="bg-muted px-4 py-2.5 border-b border-border">
              <p className="font-mono text-xs font-semibold tracking-widest uppercase text-muted-foreground">
                Parto
              </p>
            </div>
            <div className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Fecha de Nacimiento *
                  </label>
                  <input
                    type="date"
                    {...register("fechaNacimiento", { required: "Requerido" })}
                    className={`${INPUT_CLS} font-mono ${
                      errors.fechaNacimiento ? "border-red-400" : ""
                    }`}
                  />
                  {errors.fechaNacimiento && (
                    <p className="text-xs text-red-600 mt-1 font-mono">Requerido</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Hora de Parto *
                  </label>
                  <input
                    type="time"
                    {...register("horaParto", { required: "Requerido" })}
                    className={`${INPUT_CLS} font-mono ${
                      errors.horaParto ? "border-red-400" : ""
                    }`}
                  />
                  {errors.horaParto && (
                    <p className="text-xs text-red-600 mt-1 font-mono">Requerido</p>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Tipo de Parto *
                </label>
                <select
                  {...register("tipoParto", { required: true })}
                  className={INPUT_CLS}
                >
                  <option value="A1">A1</option>
                  <option value="A2">A2</option>
                  <option value="A3">A3</option>
                  <option value="F">F</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Número de Vaca Madre *
                </label>
                <input
                  type="text"
                  {...register("vacaMadre", { required: "Requerido" })}
                  placeholder="ej. VCA-147"
                  className={`${INPUT_CLS} font-mono ${
                    errors.vacaMadre ? "border-red-400" : ""
                  }`}
                />
                {errors.vacaMadre && (
                  <p className="text-xs text-red-600 mt-1 font-mono">Requerido</p>
                )}
              </div>
            </div>
          </section>

          {/* ── Section: Identificación del Ternero ──────────────── */}
          <section className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="bg-muted px-4 py-2.5 border-b border-border">
              <p className="font-mono text-xs font-semibold tracking-widest uppercase text-muted-foreground">
                Identificación del Ternero
              </p>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Sexo *</label>
                <select
                  {...register("sexo", { required: true })}
                  className={INPUT_CLS}
                >
                  <option value="M">Macho</option>
                  <option value="H">Hembra</option>
                </select>
              </div>

              <>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Botón RFID
                  </label>
                  <input
                    type="text"
                    {...register("botonIdentificatorio", {
                      pattern: {
                        value: /^\d{5}-\d{10}$/,
                        message: "Formato: 00000-0000000000",
                      },
                    })}
                    placeholder="00000-0000000000"
                    className={`${INPUT_CLS} font-mono tracking-widest ${
                      errors.botonIdentificatorio ? "border-red-400" : ""
                    }`}
                  />
                  {errors.botonIdentificatorio && (
                    <p className="text-xs text-red-600 mt-1 font-mono">
                      {errors.botonIdentificatorio.message || "Formato inválido"}
                    </p>
                  )}
                  {botonVal && RE_BOTON.test(botonVal) && (
                    <p className="text-xs text-emerald-600 mt-1 font-mono">✓ Formato válido</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1 font-mono">
                    Opcional — el veterinario lo asigna luego en guachera
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Caravana (hasta 10 caracteres) *
                  </label>
                  <input
                    type="text"
                    {...register("caravana", {
                      required: "Requerido",
                      maxLength: 10,
                    })}
                    placeholder="Identificación del animal"
                    className={`${INPUT_CLS} font-mono tracking-widest ${
                      errors.caravana ? "border-red-400" : ""
                    }`}
                  />
                  {errors.caravana && (
                    <p className="text-xs text-red-600 mt-1 font-mono">
                      {errors.caravana.message}
                    </p>
                  )}
                </div>
              </>
            </div>
          </section>

          {/* ── Section: Calostro ────────────────────────────────── */}
          <section className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="bg-muted px-4 py-2.5 border-b border-border">
              <p className="font-mono text-xs font-semibold tracking-widest uppercase text-muted-foreground">
                Calostro
              </p>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  ¿Calostrado? *
                </label>
                <select
                  {...register("calostrado", { required: true })}
                  className={INPUT_CLS}
                >
                  <option value="no">No</option>
                  <option value="si">Sí</option>
                </select>
              </div>
              {calostrado === "si" && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Calidad del Calostro *
                    </label>
                    <select
                      {...register("calidadCalostro", {
                        required: calostrado === "si" ? "Requerido" : false,
                      })}
                      className={`${INPUT_CLS} ${
                        errors.calidadCalostro ? "border-red-400" : ""
                      }`}
                    >
                      <option value="">Seleccione...</option>
                      <option value="Buena">Buena</option>
                      <option value="Regular">Regular</option>
                      <option value="Mala">Mala</option>
                    </select>
                    {errors.calidadCalostro && (
                      <p className="text-xs text-red-600 mt-1 font-mono">Requerido</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Hora de Calostrado *
                    </label>
                    <input
                      type="time"
                      {...register("horaCalostrado", {
                        required: calostrado === "si" ? "Requerido" : false,
                      })}
                      className={`${INPUT_CLS} font-mono ${
                        errors.horaCalostrado ? "border-red-400" : ""
                      }`}
                    />
                    {errors.horaCalostrado && (
                      <p className="text-xs text-red-600 mt-1 font-mono">Requerido</p>
                    )}
                  </div>
                </>
              )}
            </div>
          </section>

          {/* ── Section: Tratamientos Pre-Parto ──────────────────── */}
          <section className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="bg-muted px-4 py-2.5 border-b border-border">
              <p className="font-mono text-xs font-semibold tracking-widest uppercase text-muted-foreground">
                Tratamientos Pre-Parto
              </p>
            </div>
            <div className="divide-y divide-border">
              {([
                { key: "niketamida" as const, horaField: "niketamidaHora" as const, label: "NIKETAMIDA" },
                { key: "dexa" as const, horaField: "dexaHora" as const, label: "DEXA" },
                { key: "metacam" as const, horaField: "metacamHora" as const, label: "METACAM" },
                { key: "bisolvon" as const, horaField: "bisolvonHora" as const, label: "BISOLVÓN" },
                { key: "atb" as const, horaField: "atbHora" as const, label: "ATB" },
              ]).map(({ key, horaField, label }) => {
                const checked = watch(key);
                return (
                  <div key={key} className="px-4 py-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-foreground">{label}</label>
                      <button
                        type="button"
                        onClick={() => setValue(key, !checked)}
                        className={`w-12 h-6 rounded-full transition-all relative flex-shrink-0 ${
                          checked ? "bg-primary" : "bg-switch-background"
                        }`}
                      >
                        <span
                          className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${
                            checked ? "left-7" : "left-1"
                          }`}
                        />
                      </button>
                    </div>
                    {checked && (
                      <div>
                        <label className="block text-xs font-medium text-muted-foreground mb-1">
                          Hora de aplicación
                        </label>
                        <input
                          type="time"
                          {...register(horaField, {
                            required: checked ? "Requerido" : false,
                          })}
                          className={`${INPUT_CLS} font-mono ${
                            errors[horaField] ? "border-red-400" : ""
                          }`}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* ── Section: Evaluación Post-Parto ────────────────────── */}
          <section className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="bg-muted px-4 py-2.5 border-b border-border">
              <p className="font-mono text-xs font-semibold tracking-widest uppercase text-muted-foreground">
                Evaluación Post-Parto
              </p>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  ¿Se para normal? *
                </label>
                <select
                  {...register("seParaNormal", { required: true })}
                  className={INPUT_CLS}
                >
                  <option value="si">Sí</option>
                  <option value="no">No</option>
                </select>
              </div>
              {seParaNormal === "no" && (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Dificultades para pararse *
                  </label>
                  <textarea
                    {...register("dificultadesPararse", {
                      required: seParaNormal === "no" ? "Requerido" : false,
                    })}
                    rows={3}
                    placeholder="Describa las dificultades observadas..."
                    className={`${INPUT_CLS} font-mono resize-none ${
                      errors.dificultadesPararse ? "border-red-400" : ""
                    }`}
                  />
                  {errors.dificultadesPararse && (
                    <p className="text-xs text-red-600 mt-1 font-mono">Requerido</p>
                  )}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Reflejo de Succión *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["Normal", "Débil", "Ausente"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setValue("reflejoSuccion", r)}
                      className={BTN_GRP_CLS(reflejoSuccion === r)}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* ── Section: Evaluación Clínica ───────────────────────── */}
          <section className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="bg-muted px-4 py-2.5 border-b border-border">
              <p className="font-mono text-xs font-semibold tracking-widest uppercase text-muted-foreground">
                Evaluación Clínica
              </p>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Estado General *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["Estable", "Deprimido", "Crítico"] as const).map((e) => {
                    const active = estadoGeneral === e;
                    const activeCls =
                      e === "Estable"
                        ? "bg-emerald-100 border-emerald-400 text-emerald-800"
                        : e === "Deprimido"
                          ? "bg-amber-100 border-amber-400 text-amber-800"
                          : "bg-red-100 border-red-400 text-red-800";
                    return (
                      <button
                        key={e}
                        type="button"
                        onClick={() => setValue("estadoGeneral", e)}
                        className={BTN_GRP_CLS(active, activeCls)}
                      >
                        {e}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Color de Mucosas *
                </label>
                <select
                  {...register("colorMucosas", { required: true })}
                  className={INPUT_CLS}
                >
                  {["Rosado", "Pálido", "Cianótico", "Ictérico"].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* ── Section: Factores de Riesgo ───────────────────────── */}
          <section className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="bg-muted px-4 py-2.5 border-b border-border">
              <p className="font-mono text-xs font-semibold tracking-widest uppercase text-muted-foreground">
                Factores de Riesgo
              </p>
            </div>
            <div className="divide-y divide-border">
              {([
                { key: "dificultadRespiratoria" as const, label: "Dificultad Respiratoria" },
                { key: "debilidad" as const, label: "Debilidad" },
                { key: "malformaciones" as const, label: "Malformaciones" },
                { key: "partoDistocico" as const, label: "Parto Distócico" },
              ]).map(({ key, label }) => {
                const checked = watch(key);
                return (
                  <div key={key} className="flex items-center justify-between px-4 py-3.5">
                    <span className="text-sm text-foreground">{label}</span>
                    <button
                      type="button"
                      onClick={() => setValue(key, !checked)}
                      className={`w-12 h-6 rounded-full transition-all relative flex-shrink-0 ${
                        checked ? "bg-primary" : "bg-switch-background"
                      }`}
                    >
                      <span
                        className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${
                          checked ? "left-7" : "left-1"
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

        </main>

        {/* ── Fixed Save Button ──────────────────────────────────── */}
        <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-sm border-t border-border p-4">
          <div className="max-w-lg mx-auto">
            <button
              type="submit"
              className="w-full bg-primary text-primary-foreground py-4 rounded-xl font-semibold text-base hover:bg-primary/90 active:scale-[0.99] transition-all"
            >
              {editingTernero
                ? "Guardar Cambios"
                : offline
                  ? "Guardar Localmente (sin conexión)"
                  : "Guardar Ternero"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
