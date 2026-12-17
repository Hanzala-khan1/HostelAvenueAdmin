// Client-side instant preview (FR-50) with SheetJS, loaded only when a file is chosen.
// The server re-parses and validates every row; this is only "is this the right file?".

export type LocalPreview = { sheet: string; totalRows: number; rows: string[][] };

const PREVIEW_ROWS = 8;

export async function readLocalPreview(file: File): Promise<LocalPreview> {
  const XLSX = await import('xlsx');
  const data = await file.arrayBuffer();
  const wb = XLSX.read(data, { type: 'array', raw: file.name.toLowerCase().endsWith('.csv') });
  const sheet = wb.SheetNames[0];
  if (!sheet) throw new Error('empty workbook');
  const all = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheet]!, {
    header: 1,
    blankrows: false,
    raw: false,
  });
  const rows = all.map((r) => r.map((c) => (c === null || c === undefined ? '' : String(c))));
  return { sheet, totalRows: Math.max(rows.length - 1, 0), rows: rows.slice(0, PREVIEW_ROWS + 1) };
}
