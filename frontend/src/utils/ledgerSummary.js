const isMoney = value => Number.isFinite(value) && value >= 0;
const invalid = () => { throw new Error('Invalid ledger summary'); };

function readMonths(rows) {
  if (!Array.isArray(rows) || rows.length !== 6) invalid();
  let previous;
  return rows.map(row => {
    if (typeof row?.month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(row.month)
        || !isMoney(row.expenses) || !isMoney(row.revenue)) invalid();
    const [year, month] = row.month.split('-');
    const index = Number(year) * 12 + Number(month);
    if (previous !== undefined && index !== previous + 1) invalid();
    previous = index;
    return { month: month + '/' + year.slice(-2), cost: row.expenses, revenue: row.revenue };
  });
}

// The area selector supplies names and ordering. Never join by display name or array position.
export function readLedgerSummary(response, areas) {
  const rows = response?.data?.areas;
  if (response?.success !== true || !Array.isArray(rows) || rows.length !== areas.length) invalid();
  const byId = new Map(rows.map(row => [row?.id, row]));
  const firstMonth = rows[0]?.monthlyComparison?.[0]?.month;
  return areas.map(area => {
    const id = area.id || area._id;
    const row = byId.get(id);
    if (!id || !row || !isMoney(row.totalExpenses) || !isMoney(row.totalRevenue)
        || row.monthlyComparison?.[0]?.month !== firstMonth) invalid();
    byId.delete(id);
    const { totalExpenses: cost, totalRevenue: revenue } = row;
    const profit = revenue - cost;
    const margin = revenue > 0 ? (profit / revenue) * 100 : null;
    return {
      id, name: area.name, cost, revenue, profit,
      rate: Number.isFinite(margin) ? margin : null,
      months: readMonths(row.monthlyComparison),
    };
  });
}
