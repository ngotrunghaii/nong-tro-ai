// Only publish a complete list for the session that started the request.
export async function loadWeatherAreas(apiClient, userId, isCurrent) {
  const areas = new Map();
  let firstPage;

  for (let page = 1; ; page++) {
    if (!isCurrent()) return null;
    const { data } = await apiClient.get('/cultivation-areas', { params: { page } });
    if (!isCurrent()) return null;

    const { items, pagination } = data?.data || {};
    const { totalItems, totalPages, limit, hasNextPage } = pagination || {};
    if (!data?.success || !Array.isArray(items) || pagination?.page !== page ||
        !Number.isSafeInteger(limit) || limit < 1 ||
        !Number.isSafeInteger(totalItems) || totalItems < 0 ||
        totalPages !== Math.ceil(totalItems / limit) || hasNextPage !== (page < totalPages)) {
      throw new Error('Invalid cultivation area page');
    }

    firstPage ??= pagination;
    if (totalItems !== firstPage.totalItems || limit !== firstPage.limit ||
        items.length !== Math.min(limit, totalItems - (page - 1) * limit)) {
      throw new Error('Cultivation area list changed during loading');
    }

    for (const area of items) {
      const id = area?.id || area?._id;
      if (!id || (area.user != null && area.user !== userId) || areas.has(id)) {
        throw new Error('Unexpected cultivation area');
      }
      areas.set(id, area);
    }

    if (!hasNextPage) return Array.from(areas.values());
  }
}
