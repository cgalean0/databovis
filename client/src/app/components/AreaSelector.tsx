interface AreaSelectorOption<T extends string> {
  id: T;
  label: string;
}

interface AreaSelectorProps<T extends string> {
  options: AreaSelectorOption<T>[];
  value: T;
  onChange: (id: T) => void;
}

/** Segmented control to switch between the areas a vet is in charge of (R-04). */
export default function AreaSelector<T extends string>({
  options,
  value,
  onChange,
}: AreaSelectorProps<T>) {
  return (
    <div className="flex shrink-0 items-center gap-3 border-b border-border bg-card px-4 py-2 sm:px-6">
      <span
        id="vet-area-label"
        className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground"
      >
        Área
      </span>
      <div role="group" aria-labelledby="vet-area-label" className="inline-flex rounded-lg bg-muted p-1">
        {options.map((option) => {
          const active = option.id === value;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option.id)}
              className={`min-h-[40px] touch-manipulation rounded-md px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
