// The backend refuses (409) an edit based on data that another session has already changed.
export const RECORD_CONFLICT_MESSAGE =
  'Dữ liệu đã được cập nhật ở phiên khác. Vui lòng tải dữ liệu mới nhất trước khi tiếp tục chỉnh sửa.';

const KEPT = 'Nội dung đang nhập vẫn được giữ lại trên màn hình.';
export const RECORD_GONE_MESSAGE =
  `Bản ghi này đã bị xóa hoặc lưu trữ ở phiên khác nên không thể sửa tiếp. ${KEPT}`;

export const isRecordConflict = (error) => error?.response?.status === 409;

// The request left but no answer from the application came back (connection lost, timeout,
// gateway error): the server may or may not have written the data.
export const isUnconfirmedSave = (error) =>
  Boolean(error?.request && !error.response) || [502, 504].includes(error?.response?.status);

export const UNCONFIRMED_CREATE_MESSAGE =
  `Chưa xác nhận được kết quả lưu do mất kết nối hoặc máy chủ phản hồi chậm. ${KEPT} Lưu lại đúng nội dung này sẽ không tạo thêm bản ghi trùng.`;

/**
 * Tell what happened to an edit whose answer was lost, from a fresh copy of the record.
 * @returns {'not-saved' | 'saved' | 'conflict'}
 */
export const reconcileSave = (form, latest, fields = Object.keys(latest)) => {
  if ((latest.version ?? 0) === (form.version ?? 0)) return 'not-saved';
  // An amount left blank is stored as 0.
  const text = (value) => String(value || '').trim().replace(/^0$/, '');
  return fields.every((key) => key === 'version' || text(form[key]) === text(latest[key])) ? 'saved' : 'conflict';
};

const STALE_DELETE_MESSAGE =
  'Bản ghi đã được thay đổi ở phiên khác nên chưa bị xóa. Danh sách đã được tải lại, hãy kiểm tra nội dung mới trước khi xóa.';
// The list on screen is out of date: reload it before the user decides again.
/**
 * Put the record returned by a save into the list on screen. Until the list has reloaded, editing the
 * same row again must start from what was just saved, not report a conflict with the user's own change.
 */
export const applySavedRecord = (items, saved) => {
  if (!saved?.id) return items;
  return items.map(item => {
    if (String(item.id) !== String(saved.id)) return item;
    // Lists carry the season's name, a save answers with its id only.
    const sameSeason = item.season?.id && String(item.season.id) === String(saved.season?.id || saved.season);
    return { ...item, ...saved, season: sameSeason ? item.season : saved.season };
  });
};

export const isStaleDelete = (error) => [404, 409].includes(error?.response?.status);
export const deleteErrorMessage = (error, fallback) =>
  isRecordConflict(error) ? STALE_DELETE_MESSAGE : error?.response?.data?.message || fallback;

export const reloadErrorMessage = (error) =>
  [400, 404].includes(error?.response?.status)
    ? RECORD_GONE_MESSAGE
    : `Không thể tải dữ liệu mới nhất. ${KEPT} Vui lòng thử lại.`;
