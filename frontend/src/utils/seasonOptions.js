export const SEASON_STATUS_LABELS = {
  planned: 'Đang kế hoạch',
  active: 'Đang thực hiện',
  completed: 'Đã hoàn thành',
  cancelled: 'Đã hủy',
};

export const seasonStatusLabel = status =>
  (Object.hasOwn(SEASON_STATUS_LABELS, status) ? SEASON_STATUS_LABELS[status] : 'Không xác định');

const idOf = season => String(season?.id || season?._id || '');
const labelOf = season => `${season.name} (${seasonStatusLabel(season.status)})`;

/**
 * Options for a season selector. The selected season always stays visible, even when the area's
 * list does not contain it: `recordSeason` is the season saved with the record being edited.
 * `loaded` means that the list is complete, so a season missing from it has been archived.
 */
export function seasonOptions(seasons, selectedId, recordSeason, loaded) {
  const options = seasons.map(season => ({ value: idOf(season), label: labelOf(season) }));
  const selected = String(selectedId || '');
  if (!selected || options.some(option => option.value === selected)) return options;
  const known = recordSeason?.name && idOf(recordSeason) === selected;
  const label = known ? labelOf(recordSeason) : 'Mùa vụ đã chọn';
  return [{ value: selected, label: loaded ? `${label} – đã lưu trữ` : label }, ...options];
}
