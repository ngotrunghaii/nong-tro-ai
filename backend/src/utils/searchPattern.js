const MAX_LENGTH = 100;
const MARKS = '[\u0300-\u036f]*';

// Plain letter -> every lower-case Latin letter that is this letter with accents: a -> aàáảãạăằ…
const variants = new Map();
for (const [first, last] of [[0x61, 0x7a], [0xc0, 0x24f], [0x1e00, 0x1eff]]) {
  for (let code = first; code <= last; code += 1) {
    const char = String.fromCharCode(code).toLowerCase();
    const base = plainLetter(char);
    if (base) variants.set(base, new Set(variants.get(base)).add(char));
  }
}

function plainLetter(char) {
  if (char === 'đ' || char === 'Đ') return 'd';
  const base = char.normalize('NFD')[0].toLowerCase();
  return base >= 'a' && base <= 'z' ? base : '';
}

/**
 * Turns what a person typed into a literal, accent-insensitive pattern, so the database can search
 * all matching rows without a stored unaccented copy. Nothing typed is ever read as regex syntax.
 * Returns null when there is nothing to search for.
 */
export function searchPattern(value) {
  if (typeof value !== 'string') return null;
  const typed = Array.from(value.normalize('NFC')).slice(0, MAX_LENGTH).join('');
  const words = typed.split(/[\s\u0000-\u001f\u007f]+/).map(word => Array.from(word).map(char => {
    if (/\p{M}/u.test(char)) return '';
    const base = plainLetter(char);
    if (base) return '[' + [...variants.get(base)].join('') + ']' + MARKS;
    return char.replace(/[\\^$.*+?()[\]{}|/-]/g, '\\$&');
  }).join('')).filter(Boolean);
  return words.length ? new RegExp(words.join('[\\s\u00a0]+'), 'i') : null;
}

/** MongoDB condition: any of the fields contains the text. An empty object when there is no text. */
export function searchFilter(value, fields) {
  const pattern = searchPattern(value);
  return pattern ? { $or: fields.map(field => ({ [field]: pattern })) } : {};
}
