export const successResponse = (res, message, data = {}, statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

/**
 * Trả về JSON lỗi chuẩn hóa.
 * @param {import('express').Response} res
 * @param {string} message - Thông báo lỗi thân thiện (tiếng Việt)
 * @param {Array}  errors   - Chi tiết lỗi validation (tuỳ chọn)
 * @param {number} statusCode
 * @param {string} [code]   - Mã lỗi chuẩn hóa (VD: "AI_UNAVAILABLE", "NO_API_KEY")
 */
export const errorResponse = (res, message, errors = [], statusCode = 400, code) => {
  const body = { success: false, message, errors };
  if (code) body.code = code;
  return res.status(statusCode).json(body);
};
