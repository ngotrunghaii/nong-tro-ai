import Season from '../models/Season.js';
import { parseLedgerDate } from './ledgerValidation.js';
export const seasonInputError = message => Object.assign(new Error(message || 'D\u1eef li\u1ec7u m\u00f9a v\u1ee5 kh\u00f4ng h\u1ee3p l\u1ec7.'), {
  seasonPublic: true,
  status: 400
});
export function seasonBody(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw seasonInputError();
  const result = {};
  for (const [field, max, min] of [['name', 120, 2], ['seasonCode', 50, 0], ['note', 1000, 0]]) {
    if (body[field] === undefined) {
      if (!partial && field === 'name') throw seasonInputError();
      continue;
    }
    if (body[field] === null && field !== 'name') {
      result[field] = '';
      continue;
    }
    if (typeof body[field] !== 'string' || body[field].trim().length < min || body[field].trim().length > max) throw seasonInputError();
    result[field] = body[field].trim();
  }
  for (const field of ['cropType', 'status', 'yieldUnit']) if (body[field] !== undefined) {
    if (typeof body[field] !== 'string' || !Season.schema.path(field).enumValues.includes(body[field])) throw seasonInputError();
    result[field] = body[field];
  }
  if (!partial && result.status && !['planned', 'active'].includes(result.status)) throw seasonInputError('Ch\u1ec9 \u0111\u01b0\u1ee3c t\u1ea1o v\u1ee5 planned ho\u1eb7c active.');
  for (const field of ['startDate', 'expectedEndDate', 'actualEndDate']) {
    if (body[field] === undefined) {
      if (!partial && field !== 'actualEndDate') throw seasonInputError();
      continue;
    }
    if (field === 'actualEndDate' && (body[field] === null || body[field] === '')) {
      result[field] = null;
      continue;
    }
    const date = parseLedgerDate(body[field]);
    if (!date) throw seasonInputError('Ng\u00e0y m\u00f9a v\u1ee5 kh\u00f4ng h\u1ee3p l\u1ec7.');
    result[field] = date;
  }
  for (const field of ['expectedYield', 'estimatedBudget']) if (body[field] !== undefined) {
    const v = body[field];
    if (v === null) {
      result[field] = null;
      continue;
    }
    if (!['number', 'string'].includes(typeof v) || typeof v === 'string' && !v.trim() || !Number.isFinite(Number(v)) || Number(v) < 0) throw seasonInputError();
    result[field] = Number(v);
  }
  return result;
}
export function seasonQuery(query) {
  for (const key of ['search', 'status', 'cropType', 'page', 'limit', 'sort']) if (query[key] !== undefined && typeof query[key] !== 'string') throw seasonInputError();
  for (const field of ['status', 'cropType']) if (query[field] && !Season.schema.path(field).enumValues.includes(query[field])) throw seasonInputError();
  for (const field of ['page', 'limit']) if (query[field] !== undefined && (!/^[1-9][0-9]*$/.test(query[field]) || !Number.isSafeInteger(Number(query[field])))) throw seasonInputError();
  const page = Number(query.page || 1),
    limit = Math.min(Number(query.limit || 10), 50);
  if (!Number.isSafeInteger((page - 1) * limit)) throw seasonInputError();
  const sorts = {
      newest: {
        createdAt: -1
      },
      updated: {
        updatedAt: -1
      },
      start_desc: {
        startDate: -1
      },
      start_asc: {
        startDate: 1
      },
      name_asc: {
        name: 1
      }
    },
    sort = query.sort || 'newest';
  if (!Object.hasOwn(sorts, sort)) throw seasonInputError();
  return {
    page,
    limit,
    sort: {
      ...sorts[sort],
      _id: 1
    }
  };
}
