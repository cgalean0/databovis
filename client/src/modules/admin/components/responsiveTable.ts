// Below `lg` (phones and tablets) each table row becomes a card: the header hides and every cell
// shows its own label from `data-label`, so nothing scrolls sideways on a phone.
export const tableClass = "w-full text-sm max-lg:block";
export const theadClass = "border-b border-border max-lg:hidden";
export const tbodyClass = "divide-y divide-border max-lg:block";
export const trClass = "max-lg:block max-lg:space-y-1.5 max-lg:px-4 max-lg:py-3";
export const tdClass = "px-3 py-2.5 align-top max-lg:p-0";
/** A value cell: label on the left, value on the right, on phones and tablets. */
export const valueCell = `${tdClass} max-lg:flex max-lg:items-baseline max-lg:justify-between max-lg:gap-3 max-lg:text-right max-lg:before:content-[attr(data-label)] max-lg:before:shrink-0 max-lg:before:text-left max-lg:before:font-sans max-lg:before:text-xs max-lg:before:text-muted-foreground`;
/** The row title: full width, no label. */
export const titleCell = `${tdClass} max-lg:block max-lg:min-w-0`;
/** Long text (sources): label above, text below. */
export const blockCell = `${tdClass} max-lg:block max-lg:min-w-0 max-lg:before:block max-lg:before:content-[attr(data-label)] max-lg:before:text-xs max-lg:before:text-muted-foreground`;
/** Row buttons: below `lg`, a row of buttons at the bottom of the card. */
export const actionsCell = `${tdClass} max-lg:block max-lg:pt-1.5`;
