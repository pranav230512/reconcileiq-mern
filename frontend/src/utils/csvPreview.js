/** Lightweight client-side CSV parser for wizard previews only. The backend parses authoritatively. */
export function parseCsvPreview(text) {
  const rows = []; let row = []; let field = ''; let inQuotes = false;
  const src = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i += 1) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i += 1; }
      else if (c === '"') inQuotes = false;
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); if (row.some((f) => f.trim())) rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  row.push(field); if (row.some((f) => f.trim())) rows.push(row);
  if (rows.length === 0) return { headers: [], rows: [], error: 'File contains no data' };
  const headers = rows[0].map((h, i) => h.trim() || `column_${i + 1}`);
  const data = rows.slice(1).map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? ''])));
  return { headers, rows: data, error: null, total: data.length };
}
