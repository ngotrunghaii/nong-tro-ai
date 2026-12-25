/**
 * Areas that count as in use. Older records can carry only one of the two archive markers
 * (status "archived" without a date, or a date without the status), so both are checked.
 * Paused areas are still in use.
 */
export const LIVE_AREA = Object.freeze({ archivedAt: null, status: Object.freeze({ $ne: 'archived' }) });

export const ARCHIVED_AREA = Object.freeze({ $or: [{ status: 'archived' }, { archivedAt: { $ne: null } }] });
