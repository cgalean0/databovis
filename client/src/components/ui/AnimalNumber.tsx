import { animalNumber, animalNumberKind, formatAnimalId } from "../../utils/ids";

interface AnimalNumberProps {
  /** A single raw identifier (caravana, button or mother's number). */
  value?: string | null;
  /** Or the animal itself: shows its caravana, else its button. */
  animal?: { caravana?: string | null; senasaId?: string | null };
  /** Shows "Caravana" or "Botón" above the number. */
  showKind?: boolean;
  className?: string;
}

/** Every animal number in the app: significant digits, monospaced, 32px, readable in the field. */
export const ANIMAL_NUMBER_CLASS = "font-mono text-[32px] leading-none font-bold tabular-nums whitespace-nowrap";

export default function AnimalNumber({ value, animal, showKind = false, className = "" }: AnimalNumberProps) {
  const text = animal ? animalNumber(animal) : formatAnimalId(value);
  return (
    <span className={`inline-flex flex-col ${className}`}>
      {showKind && animal ? (
        <span className="font-mono text-xs font-medium uppercase tracking-widest text-muted-foreground">
          {animalNumberKind(animal)}
        </span>
      ) : null}
      <span className={ANIMAL_NUMBER_CLASS}>{text}</span>
    </span>
  );
}
