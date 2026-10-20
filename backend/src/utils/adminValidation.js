import User from '../models/User.js';
import CultivationArea from '../models/CultivationArea.js';
import ActivityLog from '../models/ActivityLog.js';
import { parseLedgerDate } from './ledgerValidation.js';
export const adminUserFields = 'fullName email phone role isActive avatar createdAt updatedAt';
export const adminIdValid = value => typeof value === 'string' && /^[a-f0-9]{24}$/i.test(value);
export const adminBodyValid = body => body !== null && typeof body === 'object' && !Array.isArray(body);
export const escapeAdminSearch = value => value.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
export function publicAdminOwner(value, detail = false) {
 if (!value) return null;
 const result = { _id: value._id, fullName: value.fullName, email: value.email };
 if (detail && value.phone !== undefined) result.phone = value.phone;
 return result;
}
export function adminDay(value, end = false) {
 if (!parseLedgerDate(value)) return null;
 if (value.length !== 10) return new Date(value);
 const date = new Date(value + 'T00:00:00+07:00');
 if (end) date.setTime(date.getTime() + 86400000 - 1);
 return date;
}
export function adminQuery(query, kind) {
 const model = kind === 'users' ? User : kind === 'areas' ? CultivationArea : ActivityLog;
 const fields = ['page', 'limit', 'search', 'sort', ...(kind === 'users' ? ['status', 'role'] : kind === 'areas' ? ['status', 'cropType', 'owner'] : ['action', 'actor', 'dateFrom', 'dateTo'])];
 const error = { error: 'D\u1eef li\u1ec7u b\u1ed9 l\u1ecdc kh\u00f4ng h\u1ee3p l\u1ec7.' };
 for (const [key, value] of Object.entries(query)) if (!fields.includes(key) || typeof value !== 'string') return error;
 const result = { page: 1, limit: kind === 'activities' ? 20 : 10, search: '', sort: '-createdAt', ...query };
 for (const key of ['page', 'limit']) {
  if (query[key] !== undefined && !/^[1-9]\d*$/.test(query[key])) return error;
  result[key] = Number(result[key]);
  if (!Number.isSafeInteger(result[key]) || result[key] < 1) return error;
 }
 if (result.limit > 2147483647 || !Number.isSafeInteger((result.page - 1) * result.limit)) return error;
 const enums = kind === 'users' ? { status: ['active', 'locked'], role: User.schema.path('role').enumValues } : kind === 'areas' ? { status: CultivationArea.schema.path('status').enumValues, cropType: CultivationArea.schema.path('cropType').enumValues } : { action: ActivityLog.schema.path('action').enumValues };
 for (const [key, values] of Object.entries(enums)) if (result[key] && !values.includes(result[key])) return error;
 for (const key of ['owner', 'actor']) if (result[key] && !adminIdValid(result[key])) return error;
 for (const key of ['dateFrom', 'dateTo']) if (result[key] && !adminDay(result[key], key === 'dateTo')) return error;
 if (result.dateFrom && result.dateTo && adminDay(result.dateFrom) > adminDay(result.dateTo, true)) return error;
 const privateFields = new Set(['password', 'avatarPublicId', 'authVersion', 'passwordChangedAt']);
 const sort = result.sort.trim().split(/\s+/);
 if (!result.sort.trim() || sort.some(field => { const name = field.replace(/^-/, ''); return !model.schema.path(name) || privateFields.has(name) || name.startsWith('reset'); })) return error;
 if (!sort.some(field => field.replace(/^-/, '') === '_id')) sort.push('-_id');
 result.sort = sort.join(' ');
 return result;
}

export function publicAdminUser(value) {
 const result = { _id: value._id };
 for (const field of adminUserFields.split(' ')) if (value[field] !== undefined) result[field] = value[field];
 return result;
}
