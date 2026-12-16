import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const PKAPI = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv';
const DIR = '.cache/pokeapi';

// CSV minimal : guillemets, "" échappés, virgules et retours ligne dans les champs. Renvoie les lignes sans l'en-tête.
export function parseCsv(txt) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) {
      if (c !== '"') cell += c;
      else if (txt[i + 1] === '"') { cell += '"'; i++; }
      else q = false;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.slice(1);
}

export async function loadTable(name) {
  const file = `${DIR}/${name}.csv`;
  if (!existsSync(file)) {
    await mkdir(DIR, { recursive: true });
    const res = await fetch(`${PKAPI}/${name}.csv`);
    if (!res.ok) throw new Error(`PokéAPI ${name} : HTTP ${res.status}`);
    await writeFile(file, await res.text());
  }
  return parseCsv(await readFile(file, 'utf8'));
}
