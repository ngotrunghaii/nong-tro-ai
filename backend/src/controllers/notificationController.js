import Feedback from '../models/Feedback.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { feedbackIdValid } from '../utils/feedbackValidation.js';
import { AUTH_ERROR_CODES } from '../utils/authErrorCodes.js';

const LIMIT = 20;

/**
 * Notifications are read from the feedback records. Each source is limited to what this account may see;
 * `unread` and `markRead` apply to this account only.
 */
const sources = {
  // An admin replied to feedback sent by this account.
  FEEDBACK_REPLY: {
    dateField: 'repliedAt',
    scope: (user) => ({ user: user._id, repliedAt: { $ne: null } }),
    unread: () => ({ replySeenAt: null }),
    markRead: () => ({ $set: { replySeenAt: new Date() } }),
    isRead: (row) => !!row.replySeenAt,
  },
  // Someone else sent feedback. Admins only.
  FEEDBACK_NEW: {
    adminOnly: true,
    dateField: 'createdAt',
    scope: (user) => ({ user: { $ne: user._id }, seenByAdmins: { $exists: true } }),
    unread: (user) => ({ seenByAdmins: { $exists: true, $ne: user._id } }),
    markRead: (user) => ({ $addToSet: { seenByAdmins: user._id } }),
    isRead: (row, user) => row.seenByAdmins.some((id) => id.equals(user._id)),
  },
};

const sourcesFor = (user) => Object.entries(sources).filter(([, source]) => !source.adminOnly || user.role === 'admin');

export const getNotifications = async (req, res, next) => {
  try {
    const { user } = req;
    const results = await Promise.all(sourcesFor(user).map(async ([type, source]) => {
      const [rows, unread] = await Promise.all([
        Feedback.find(source.scope(user))
          .select('subject user createdAt repliedAt replySeenAt seenByAdmins')
          .populate('user', 'fullName')
          .sort({ [source.dateField]: -1, _id: -1 }).limit(LIMIT).lean(),
        Feedback.countDocuments({ ...source.scope(user), ...source.unread(user) }),
      ]);
      return {
        unread,
        items: rows.map((row) => ({
          type,
          feedbackId: row._id,
          subject: row.subject,
          ...(source.adminOnly ? { senderName: row.user?.fullName || null } : {}),
          at: row[source.dateField],
          read: source.isRead(row, user),
        })),
      };
    }));
    return successResponse(res, 'Lấy thông báo thành công.', {
      items: results.flatMap((result) => result.items).sort((a, b) => b.at - a.at).slice(0, LIMIT),
      unread: results.reduce((sum, result) => sum + result.unread, 0),
    });
  } catch (error) { return next(error); }
};

export const markRead = async (req, res, next) => {
  try {
    const { type, feedbackId } = req.body || {};
    const source = typeof type === 'string' && Object.hasOwn(sources, type) ? sources[type] : null;
    if (!source || !feedbackIdValid(feedbackId)) return errorResponse(res, 'Thông báo không hợp lệ.', [], 400);
    if (source.adminOnly && req.user.role !== 'admin') {
      return errorResponse(res, 'Không có quyền truy cập, yêu cầu quyền quản trị.', [], 403, AUTH_ERROR_CODES.FORBIDDEN);
    }
    // Matches nothing when the feedback is not this account's, is already read, or never had a notification.
    // Reading is not a change to the feedback, so its updatedAt stays the same.
    await Feedback.updateOne(
      { _id: feedbackId, ...source.scope(req.user), ...source.unread(req.user) },
      source.markRead(req.user),
      { timestamps: false },
    );
    return successResponse(res, 'Đã đánh dấu đã đọc.');
  } catch (error) { return next(error); }
};

/** `before` is the newest notification the reader has seen; anything newer stays unread. */
export const markAllRead = async (req, res, next) => {
  try {
    const before = typeof req.body?.before === 'string' ? new Date(req.body.before) : null;
    if (!before || Number.isNaN(before.getTime())) return errorResponse(res, 'Thời điểm không hợp lệ.', [], 400);
    await Promise.all(sourcesFor(req.user).map(([, source]) => Feedback.updateMany(
      { $and: [source.scope(req.user), source.unread(req.user), { [source.dateField]: { $lte: before } }] },
      source.markRead(req.user),
      { timestamps: false },
    )));
    return successResponse(res, 'Đã đánh dấu đọc tất cả.');
  } catch (error) { return next(error); }
};
