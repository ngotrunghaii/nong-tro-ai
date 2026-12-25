export const OPTIONS_PAGE_SIZE = 50; // the largest page the list APIs return

/**
 * Read every page of a paginated list, for selectors that must offer all records.
 * `getPage(page)` resolves to `{ items, pagination }`. Returns null when `isCurrent()` turns false.
 * If the list changes while it is being read, it is read again; a partial list is never returned.
 */
export async function loadAllPages(getPage, isCurrent = () => true) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const found = new Map();
    let total;
    for (let page = 1; ; page++) {
      const { items, pagination } = await getPage(page) ?? {};
      if (!isCurrent()) return null;
      if (!Array.isArray(items)) throw new Error('Invalid list response');
      items.forEach(item => found.set(String(item.id || item._id), item));
      if (!pagination) return [...found.values()];
      const { totalItems, totalPages } = pagination;
      if (!Number.isInteger(totalItems) || !Number.isInteger(totalPages)) throw new Error('Invalid list pagination');
      total ??= totalItems;
      if (totalItems !== total) break;
      if (page >= totalPages || items.length === 0) {
        if (found.size === total) return [...found.values()];
        break;
      }
    }
  }
  throw new Error('The list kept changing while it was read');
}
