function csvField(value: string | number): string {
  const text = String(value);
  return /[;"\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** CSV for Spanish-locale Excel: `;` separator, UTF-8 BOM, CRLF line endings. */
export function toSpanishCsv(rows: (string | number)[][]): string {
  return "\uFEFF" + rows.map((row) => row.map(csvField).join(";") + "\r\n").join("");
}
