import Feedback from '../models/Feedback.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { feedbackBodyError } from '../utils/feedbackValidation.js';

// Only the authenticated sender and contact email are authoritative.
export const createFeedback = async (req, res, next) => {
  try {
    const error = feedbackBodyError(req.body);
    if (error) return errorResponse(res, error, [], 400);
    const { category, subject, message } = req.body;
    const feedback = await Feedback.create({
      user: req.user._id, category, subject: subject.trim(), message: message.trim(),
      contactEmail: req.user.email,
      seenByAdmins: [],
    });
    return successResponse(res, 'Phản hồi đã được gửi thành công', feedback, 201);
  } catch (error) { return next(error); }
};

export const getMyFeedback = async (req, res, next) => {
  try {
    const feedbacks = await Feedback.find({ user: req.user._id }).sort({ createdAt: -1, _id: -1 });
    return successResponse(res, 'Lấy danh sách phản hồi thành công', feedbacks);
  } catch (error) { return next(error); }
};
