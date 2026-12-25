/** Lower-case text without Vietnamese accents, so "lua" finds "Lúa". */
export const foldText = text => String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '')
  .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
