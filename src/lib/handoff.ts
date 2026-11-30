// A file the visitor opened on one page, handed to the next page in memory ("Open in the editor"). It never
// leaves the tab and is taken once.
let pending: File | null = null;

export function handOff(file: File) {
  pending = file;
}

export function takeHandOff(): File | null {
  const f = pending;
  pending = null;
  return f;
}
