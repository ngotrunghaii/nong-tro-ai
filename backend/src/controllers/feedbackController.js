import Feedback from '../models/Feedback.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';

// @desc    Create a new feedback
// @route   POST /api/feedback
// @access  Private
export const createFeedback = async (req, res) => {
  try {
    const { category, subject, message } = req.body;

    // Validation
    if (!category || !subject || !message) {
      return errorResponse(res, 'Vui lòng cung cấp đủ loại vấn đề, tiêu đề và nội dung', 400);
    }

    if (message.length < 10) {
      return errorResponse(res, 'Nội dung phản hồi quá ngắn', 400);
    }

    const feedback = await Feedback.create({
      user: req.user._id,
      category,
      subject,
      message,
      contactEmail: req.user.email
    });

    return successResponse(res, 'Phản hồi đã được gửi thành công', feedback, 201);
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

// @desc    Get logged in user's feedbacks
// @route   GET /api/feedback/my-feedback
// @access  Private
export const getMyFeedback = async (req, res) => {
  try {
    const feedbacks = await Feedback.find({ user: req.user._id })
      .sort({ createdAt: -1 });

    return successResponse(res, 'Lấy danh sách phản hồi thành công', feedbacks);
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};
