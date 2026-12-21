import { Sun, Sunset } from "lucide-react";
import type { MilkOrder } from "../domain/milkOrder.ts";

const formatLiters = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(1));

function OrderCard({ title, liters, icon, tone }: {
  title: string;
  liters: number;
  icon: React.ReactNode;
  tone: string;
}) {
  return (
    <div className={`min-w-0 rounded-xl border-2 p-4 sm:p-5 ${tone}`}>
      <p className="mb-2 flex items-center gap-2 text-sm font-medium">
        {icon} {title}
      </p>
      <p className="font-serif text-4xl font-bold">
        Pedir {formatLiters(liters)} <span className="text-2xl">L</span>
      </p>
    </div>
  );
}

/** Liters to ask the dairy for each toma; at the end of the vet overview (feature 026 S3). */
export default function MilkOrderCards({ order }: { order: MilkOrder }) {
  return (
    <section aria-labelledby="milk-order-title" className="mx-auto mb-4 max-w-5xl">
      <h3 id="milk-order-title" className="mb-3 font-serif text-[26px] font-bold text-foreground">
        Pedido al tambo
      </h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
        <OrderCard
          title="Toma de la mañana"
          liters={order.perToma}
          icon={<Sun size={16} aria-hidden="true" />}
          tone="border-amber-200 bg-amber-50 text-amber-900"
        />
        <OrderCard
          title="Toma de la tarde"
          liters={order.perToma}
          icon={<Sunset size={16} aria-hidden="true" />}
          tone="border-blue-200 bg-blue-50 text-blue-900"
        />
      </div>
    </section>
  );
}
