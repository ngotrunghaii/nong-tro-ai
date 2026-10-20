import Feedback from '../models/Feedback.js';

const objectBody = body => body && typeof body === 'object' && !Array.isArray(body);
const categories = Feedback.schema.path('category').enumValues;
const statuses = Feedback.schema.path('status').enumValues;

export function feedbackBodyError(body, update = false) {
  if (!objectBody(body)) return 'Dữ liệu phản hồi không hợp lệ.';
  if (update) {
    if (typeof body.status !== 'string' || !statuses.includes(body.status)) return 'Trạng thái phản hồi không hợp lệ.';
    if (body.adminNote !== undefined && body.adminNote !== null &&
        (typeof body.adminNote !== 'string' || body.adminNote.length > 1000)) return 'Ghi chú phải là chuỗi tối đa 1000 ký tự.';
    return null;
  }
  if (typeof body.category !== 'string' || !categories.includes(body.category)) return 'Vui lòng chọn loại vấn đề hợp lệ.';
  if (typeof body.subject !== 'string' || !body.subject.trim() || body.subject.trim().length > 100) return 'Tiêu đề phải có từ 1 đến 100 ký tự.';
  if (typeof body.message !== 'string' || body.message.trim().length < 10 || body.message.trim().length > 1000) return 'Nội dung phản hồi phải có từ 10 đến 1000 ký tự.';
  return null;
}

export function feedbackQuery(query) {
  const number = (key, fallback) => {
    if (query[key] === undefined) return fallback;
    if (typeof query[key] !== 'string' || !/^[1-9]\d*$/.test(query[key])) return NaN;
    const n = Number(query[key]);
    return Number.isSafeInteger(n) ? n : NaN;
  };
  const page = number('page', 1), limit = number('limit', 10);
  if (!Number.isFinite(page) || !Number.isFinite(limit) || limit > 2147483647 ||
      !Number.isSafeInteger((page - 1) * limit)) return { error: 'Phân trang không hợp lệ.' };
  for (const key of ['search', 'status', 'category', 'sort']) {
    if (query[key] !== undefined && typeof query[key] !== 'string') return { error: 'Bộ lọc phản hồi không hợp lệ.' };
  }
  const { search = '', status = '', category = '', sort = '-createdAt' } = query;
  if (status && !statuses.includes(status) || category && !categories.includes(category)) return { error: 'Bộ lọc phản hồi không hợp lệ.' };
  const fields = sort.split(/ +/);
  if (!sort || fields.some(field => !/^-?[a-zA-Z_]\w*$/.test(field) || !Feedback.schema.path(field.replace(/^-/, '')))) return { error: 'Sắp xếp phản hồi không hợp lệ.' };
  return { page, limit, search, status, category, sort: fields.includes('_id') || fields.includes('-_id') ? sort : sort + ' -_id' };
}

// A populated lean User can contain schema-selected authentication metadata.
// Serialize only the contact fields the feedback UI actually uses.
export function publicFeedback(row, detail = false) {
  return { ...row, user: row.user ? {
    _id: row.user._id, fullName: row.user.fullName, email: row.user.email,
    ...(detail ? { phone: row.user.phone } : {}),
  } : null };
}

export const feedbackIdValid = id => typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id);
export const escapeFeedbackSearch = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
