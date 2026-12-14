import { useForm } from "react-hook-form";
import { ArrowLeft } from "lucide-react";
import type { CalfRequest } from "../../../api/calves";

type Sexo = "M" | "H";
type EstadoGeneral = "ESTABLE" | "DEPRIMIDO" | "CRITICO";
type ColorMucosas = "ROSADO" | "PALIDO" | "CIANOTICO" | "ICTERICO";
type ReflejoSuccion = "NORMAL" | "DEBIL" | "AUSENTE";
type BirthType = CalfRequest["birthType"];

export type PrePartoFormData = Omit<CalfRequest, "createdBy">;

interface PrePartoFormProps {
  offline: boolean;
  submitting?: boolean;
  submitError?: string | null;
  onSave: (data: PrePartoFormData) => void | Promise<void>;
  onCancel: () => void;
}

interface FormValues {
  fechaNacimiento: string;
  horaParto: string;
  birthType: BirthType;
  motherCow: string;
  sex: Sexo;
  senasaId: string;
  caravana: string;
  weightKg: string;
  calostrado: "si" | "no";
  colostrumBrix: string;
  horaCalostrado: string;
  niketamida: boolean;
  niketamidaHora: string;
  niketamidaDosis: string;
  dexa: boolean;
  dexaHora: string;
  dexaDosis: string;
  metacam: boolean;
  metacamHora: string;
  metacamDosis: string;
  bisolvon: boolean;
  bisolvonHora: string;
  bisolvonDosis: string;
  atb: boolean;
  atbHora: string;
  atbDosis: string;
  estadoGeneral: EstadoGeneral;
  colorMucosas: ColorMucosas;
  reflejoSuccion: ReflejoSuccion;
  stands: boolean;
  breathingDifficulty: boolean;
  weakness: boolean;
  malformations: boolean;
  dystocicBirth: boolean;
}

const RE_SENASA = /^[0-9]{10}$/;

const padCow = (v?: string) => {
  if (!v) return v;
  const digits = v.trim().replace(/\D/g, ""); //solo dígitos
  return digits ? digits.padStart(10, "0").slice(-10) : v;
};

function normalizeTime(value: string): string {
  return value.length === 5 ? `${value}:00` : value;
}

function buildRequest(values: FormValues): PrePartoFormData {
  const treatments: CalfRequest["treatments"] = [];
  if (values.niketamida)
    treatments.push({
      drug: "NIKETAMIDA",
      dose: values.niketamidaDosis.trim(),
      appliedAt: normalizeTime(values.niketamidaHora),
    });
  if (values.dexa)
    treatments.push({
      drug: "DEXA",
      dose: values.dexaDosis.trim(),
      appliedAt: normalizeTime(values.dexaHora),
    });
  if (values.metacam)
    treatments.push({
      drug: "METACAM",
      dose: values.metacamDosis.trim(),
      appliedAt: normalizeTime(values.metacamHora),
    });
  if (values.bisolvon)
    treatments.push({
      drug: "BISOLVON",
      dose: values.bisolvonDosis.trim(),
      appliedAt: normalizeTime(values.bisolvonHora),
    });
  if (values.atb)
    treatments.push({
      drug: "ATB",
      dose: values.atbDosis.trim(),
      appliedAt: normalizeTime(values.atbHora),
    });

  const weight = values.weightKg.trim();
  const payload: PrePartoFormData = {
    senasaId: values.senasaId.trim().toUpperCase(),
    birthDateTime: `${values.fechaNacimiento}T${values.horaParto}:00`,
    birthType: values.birthType,
    sex: values.sex,
    motherCow: values.motherCow.trim().toUpperCase(),
    colostrumGiven: values.calostrado === "si",
    generalState: values.estadoGeneral,
    mucousColor: values.colorMucosas,
    suctionReflex: values.reflejoSuccion,
    stands: values.stands,
    breathingDifficulty: values.breathingDifficulty,
    weakness: values.weakness,
    malformations: values.malformations,
    dystocicBirth: values.dystocicBirth,
    treatments,
  };

  const caravana = values.caravana.trim();
  if (caravana) payload.caravana = caravana;
  if (weight) payload.weightKg = Number(weight);
  if (values.calostrado === "si") {
    payload.colostrumTime = normalizeTime(values.horaCalostrado);
    payload.colostrumBrix = Number(values.colostrumBrix);
  }

  return payload;
}

const INPUT_CLS =
  "w-full px-3 py-2.5 bg-input-background border border-border rounded-lg text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60 transition-all";

const BTN_GRP_CLS = (active: boolean, activeCls?: string) =>
  `py-2.5 rounded-lg text-sm font-medium border bg-input-background transition-all ${
    active
      ? activeCls || "bg-primary/10 border-primary/60 text-primary"
      : "border-border text-muted-foreground"
  }`;

export default function PrePartoForm({
  submitting = false,
  submitError,
  onSave,
  onCancel,
}: PrePartoFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    setValue,
  } = useForm<FormValues>({
    defaultValues: {
      fechaNacimiento: "",
      horaParto: "",
      birthType: "A0",
      motherCow: "",
      sex: "M",
      senasaId: "",
      caravana: "",
      weightKg: "",
      calostrado: "no",
      colostrumBrix: "",
      horaCalostrado: "",
      niketamida: false,
      niketamidaHora: "",
      niketamidaDosis: "",
      dexa: false,
      dexaHora: "",
      dexaDosis: "",
      metacam: false,
      metacamHora: "",
      metacamDosis: "",
      bisolvon: false,
      bisolvonHora: "",
      bisolvonDosis: "",
      atb: false,
      atbHora: "",
      atbDosis: "",
      estadoGeneral: "ESTABLE",
      colorMucosas: "ROSADO",
      reflejoSuccion: "NORMAL",
      stands: true,
      breathingDifficulty: false,
      weakness: false,
      malformations: false,
      dystocicBirth: false,
    },
  });

  const calostrado = watch("calostrado");
  const estadoGeneral = watch("estadoGeneral");
  const reflejoSuccion = watch("reflejoSuccion");
  const senasaVal = watch("senasaId").trim().toUpperCase();

  const onSubmit = (values: FormValues) => {
    void onSave(buildRequest(values));
  };

  return (
    <div className="min-h-screen bg-background font-sans">
      <header className="bg-primary sticky top-0 z-10 shadow-sm">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-full hover:bg-primary-foreground/10 text-primary-foreground/70 hover:text-primary-foreground transition-all"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="flex-1">
            <p className="font-mono text-xs tracking-[0.2em] uppercase text-primary-foreground/50">
              Nuevo registro
            </p>
            <h1 className="font-serif font-bold text-lg text-primary-foreground leading-tight">
              Pre-Parto — Ternero Recién Nacido
            </h1>
          </div>
        </div>
      </header>

      <form onSubmit={handleSubmit(onSubmit)}>
        <main className="max-w-lg mx-auto p-4 pb-32 space-y-4">
          {submitError && (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl px-4 py-3 text-sm">
              {submitError}
            </div>
          )}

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
                    Fecha de nacimiento *
                  </label>
                  <input
                    type="date"
                    {...register("fechaNacimiento", { required: "Requerido" })}
                    className={`${INPUT_CLS} font-mono ${errors.fechaNacimiento ? "border-red-400" : ""}`}
                  />
                  {errors.fechaNacimiento && (
                    <p className="text-xs text-red-600 mt-1 font-mono">
                      Requerido
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Hora de parto *
                  </label>
                  <input
                    type="time"
                    {...register("horaParto", { required: "Requerido" })}
                    className={`${INPUT_CLS} font-mono ${errors.horaParto ? "border-red-400" : ""}`}
                  />
                  {errors.horaParto && (
                    <p className="text-xs text-red-600 mt-1 font-mono">
                      Requerido
                    </p>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Tipo de parto *
                </label>
                <select
                  {...register("birthType", { required: true })}
                  className={INPUT_CLS}
                >
                  {(
                    [
                      "A0",
                      "A1",
                      "A2",
                      "A3",
                      "F",
                    ] as const
                  ).map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Número de madre *
                </label>
                <input
                  type="text"
                  {...register("motherCow", {
                    required: "Requerido",
                    setValueAs: (v) => padCow(v),
                    validate: (v) =>
                      RE_SENASA.test(v.trim().toUpperCase()) ||
                      "Formato caravana inválido",
                  })}
                  placeholder="ej. 3147"
                  className={`${INPUT_CLS} font-mono ${errors.motherCow ? "border-red-400" : ""}`}
                />
                {errors.motherCow && (
                  <p className="text-xs text-red-600 mt-1 font-mono">
                    {errors.motherCow.message}
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="bg-muted px-4 py-2.5 border-b border-border">
              <p className="font-mono text-xs font-semibold tracking-widest uppercase text-muted-foreground">
                Identificación del ternero
              </p>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Número del botón*
                </label>
                <input
                  type="text"
                  {...register("senasaId", {
                    required: "Requerido",
                    setValueAs: (v) => padCow(v),
                    validate: (v) =>
                      RE_SENASA.test(v.trim().toUpperCase()) ||
                      "Formato botón inválido",
                  })}
                  placeholder="ej. 008580325"
                  className={`${INPUT_CLS} font-mono tracking-widest ${errors.senasaId ? "border-red-400" : ""}`}
                />
                {errors.senasaId && (
                  <p className="text-xs text-red-600 mt-1 font-mono">
                    {errors.senasaId.message}
                  </p>
                )}
                {!errors.senasaId && senasaVal && RE_SENASA.test(senasaVal) && (
                  <p className="text-xs text-emerald-600 mt-1 font-mono">
                    ✓ Formato válido
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Caravana interna (opcional)
                </label>
                <input
                  type="text"
                  {...register("caravana", {
                    maxLength: { value: 32, message: "Máximo 32 caracteres" },
                    setValueAs: (v) => padCow(v),
                    validate: (v) =>
                      RE_SENASA.test(v.trim().toUpperCase()) ||
                      "Formato caravana inválido",
                  })}
                  placeholder="ej. 5667"
                  className={`${INPUT_CLS} font-mono ${errors.caravana ? "border-red-400" : ""}`}
                />
                {errors.caravana && (
                  <p className="text-xs text-red-600 mt-1 font-mono">
                    {errors.caravana.message}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Sexo *
                  </label>
                  <select
                    {...register("sex", { required: true })}
                    className={INPUT_CLS}
                  >
                    <option value="M">Macho</option>
                    <option value="H">Hembra</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Peso al nacer (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    {...register("weightKg", {
                      validate: (v) =>
                        v === "" || Number(v) > 0 || "Debe ser positivo",
                    })}
                    placeholder="ej. 38.0"
                    className={`${INPUT_CLS} font-mono ${errors.weightKg ? "border-red-400" : ""}`}
                  />
                  {errors.weightKg && (
                    <p className="text-xs text-red-600 mt-1 font-mono">
                      {errors.weightKg.message}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>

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
                      Brix (0.0 - 40.0) *
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="40"
                      {...register("colostrumBrix", {
                        required: calostrado === "si" ? "Requerido" : false,
                        min: { value: 0, message: "Mínimo 0" },
                        max: { value: 40, message: "Máximo 40" },
                      })}
                      placeholder="ej. 22.5"
                      className={`${INPUT_CLS} font-mono ${errors.colostrumBrix ? "border-red-400" : ""}`}
                    />
                    {errors.colostrumBrix && (
                      <p className="text-xs text-red-600 mt-1 font-mono">
                        {errors.colostrumBrix.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Hora de calostrado *
                    </label>
                    <input
                      type="time"
                      {...register("horaCalostrado", {
                        required: calostrado === "si" ? "Requerido" : false,
                      })}
                      className={`${INPUT_CLS} font-mono ${errors.horaCalostrado ? "border-red-400" : ""}`}
                    />
                    {errors.horaCalostrado && (
                      <p className="text-xs text-red-600 mt-1 font-mono">
                        Requerido
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>
          </section>

          <section className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="bg-muted px-4 py-2.5 border-b border-border">
              <p className="font-mono text-xs font-semibold tracking-widest uppercase text-muted-foreground">
                Tratamientos pre-parto
              </p>
            </div>
            <div className="divide-y divide-border">
              {[
                {
                  key: "niketamida" as const,
                  hora: "niketamidaHora" as const,
                  dosis: "niketamidaDosis" as const,
                  label: "NIKETAMIDA",
                },
                {
                  key: "dexa" as const,
                  hora: "dexaHora" as const,
                  dosis: "dexaDosis" as const,
                  label: "DEXA",
                },
                {
                  key: "metacam" as const,
                  hora: "metacamHora" as const,
                  dosis: "metacamDosis" as const,
                  label: "METACAM",
                },
                {
                  key: "bisolvon" as const,
                  hora: "bisolvonHora" as const,
                  dosis: "bisolvonDosis" as const,
                  label: "BISOLVON",
                },
                {
                  key: "atb" as const,
                  hora: "atbHora" as const,
                  dosis: "atbDosis" as const,
                  label: "ATB",
                },
              ].map(({ key, hora, dosis, label }) => {
                const checked = watch(key);
                return (
                  <div key={key} className="px-4 py-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-foreground">
                        {label}
                      </label>
                      <button
                        type="button"
                        onClick={() => setValue(key, !checked)}
                        className={`w-12 h-6 rounded-full transition-all relative flex-shrink-0 ${checked ? "bg-primary" : "bg-switch-background"}`}
                      >
                        <span
                          className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${checked ? "left-7" : "left-1"}`}
                        />
                      </button>
                    </div>
                    {checked && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-muted-foreground mb-1">
                            Dosis *
                          </label>
                          <input
                            type="text"
                            {...register(dosis, {
                              required: checked ? "Requerido" : false,
                            })}
                            placeholder="ej. 2 ml"
                            className={`${INPUT_CLS} font-mono ${errors[dosis] ? "border-red-400" : ""}`}
                          />
                          {errors[dosis] && (
                            <p className="text-xs text-red-600 mt-1 font-mono">
                              Requerido
                            </p>
                          )}
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-muted-foreground mb-1">
                            Hora *
                          </label>
                          <input
                            type="time"
                            {...register(hora, {
                              required: checked ? "Requerido" : false,
                            })}
                            className={`${INPUT_CLS} font-mono ${errors[hora] ? "border-red-400" : ""}`}
                          />
                          {errors[hora] && (
                            <p className="text-xs text-red-600 mt-1 font-mono">
                              Requerido
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="bg-muted px-4 py-2.5 border-b border-border">
              <p className="font-mono text-xs font-semibold tracking-widest uppercase text-muted-foreground">
                Evaluación clínica
              </p>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Estado general *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      [
                        "ESTABLE",
                        "Estable",
                        "bg-emerald-100 border-emerald-400 text-emerald-800",
                      ],
                      [
                        "DEPRIMIDO",
                        "Deprimido",
                        "bg-amber-100 border-amber-400 text-amber-800",
                      ],
                      [
                        "CRITICO",
                        "Crítico",
                        "bg-red-100 border-red-400 text-red-800",
                      ],
                    ] as const
                  ).map(([value, label, activeCls]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setValue("estadoGeneral", value)}
                      className={BTN_GRP_CLS(
                        estadoGeneral === value,
                        activeCls,
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Reflejo de succión *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["NORMAL", "Normal"],
                      ["DEBIL", "Débil"],
                      ["AUSENTE", "Ausente"],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setValue("reflejoSuccion", value)}
                      className={BTN_GRP_CLS(reflejoSuccion === value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Color de mucosas *
                </label>
                <select
                  {...register("colorMucosas", { required: true })}
                  className={INPUT_CLS}
                >
                  <option value="ROSADO">Rosado</option>
                  <option value="PALIDO">Pálido</option>
                  <option value="CIANOTICO">Cianótico</option>
                  <option value="ICTERICO">Ictérico</option>
                </select>
              </div>
              <label className="flex items-center justify-between gap-4">
                <span className="text-sm text-foreground">Se para</span>
                <input
                  type="checkbox"
                  {...register("stands")}
                  className="h-5 w-5"
                />
              </label>
            </div>
          </section>

          <section className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="bg-muted px-4 py-2.5 border-b border-border">
              <p className="font-mono text-xs font-semibold tracking-widest uppercase text-muted-foreground">
                Factores de riesgo
              </p>
            </div>
            <div className="divide-y divide-border">
              {[
                {
                  key: "breathingDifficulty" as const,
                  label: "Dificultad respiratoria",
                },
                { key: "weakness" as const, label: "Debilidad" },
                { key: "malformations" as const, label: "Malformaciones" },
                { key: "dystocicBirth" as const, label: "Parto distócico" },
              ].map(({ key, label }) => {
                const checked = watch(key);
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between px-4 py-3.5"
                  >
                    <span className="text-sm text-foreground">{label}</span>
                    <button
                      type="button"
                      onClick={() => setValue(key, !checked)}
                      className={`w-12 h-6 rounded-full transition-all relative flex-shrink-0 ${checked ? "bg-primary" : "bg-switch-background"}`}
                    >
                      <span
                        className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-sm ${checked ? "left-7" : "left-1"}`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </main>

        <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-sm border-t border-border p-4">
          <div className="max-w-lg mx-auto">
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-primary text-primary-foreground py-4 rounded-xl font-semibold text-base hover:bg-primary/90 active:scale-[0.99] transition-all disabled:opacity-60"
            >
              {submitting ? "Guardando..." : "Guardar ternero"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
