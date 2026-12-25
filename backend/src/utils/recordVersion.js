// Optimistic concurrency for records edited from more than one session.
// The client sends back the `version` it loaded; the models use Mongoose
// `optimisticConcurrency`, so save() writes with { _id, __v } in one operation.
export const RECORD_CONFLICT_MESSAGE =
  'Dữ liệu đã được cập nhật ở phiên khác. Vui lòng tải dữ liệu mới nhất trước khi tiếp tục chỉnh sửa.';

// Multipart forms send numbers as text.
const parseVersion = (value) => {
  const version = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  return Number.isSafeInteger(version) && version >= 0 ? version : null;
};

/**
 * Compare the version sent by the client with the loaded document and make the
 * following save() conditional on that version.
 * @returns {{ statusCode: number, message: string } | null} null when the save may proceed
 */
export const checkRecordVersion = (doc, value) => {
  const version = parseVersion(value);
  if (version === null) {
    return { statusCode: 400, message: 'Thiếu hoặc sai phiên bản dữ liệu. Vui lòng tải lại trang trước khi lưu.' };
  }
  if (version !== (doc.__v ?? 0)) return { statusCode: 409, message: RECORD_CONFLICT_MESSAGE };

  // Mongoose leaves the version out of the filter when an old record has no __v.
  // { __v: null } matches the missing field; the first save then sets __v to 1.
  if (doc.__v == null) doc.$where = { ...doc.$where, __v: null };
  return null;
};

/**
 * A delete confirmed from an old list must not remove what another session has just changed.
 * Clients released before this check send no version and keep the previous behaviour.
 */
export const checkArchiveVersion = (doc, body) =>
  body?.version === undefined ? null : checkRecordVersion(doc, body.version);

/** Another session wrote between this request's read and its save(). */
export const isRecordConflict = (error) =>
  error?.name === 'VersionError' || error?.name === 'DocumentNotFoundError';
