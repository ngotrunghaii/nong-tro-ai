const isErrorStatus = (value) => Number.isInteger(value) && value >= 400 && value <= 599;

export const errorMiddleware = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const statusCode = [err.statusCode, err.status, res.statusCode].find(isErrorStatus) || 500;
  const parserError = typeof err.type === 'string' && [
    'entity.parse.failed', 'entity.too.large', 'encoding.unsupported',
    'charset.unsupported', 'request.aborted', 'request.size.invalid',
  ].includes(err.type);
  const technicalError = ['CastError', 'ValidationError', 'MongoServerError', 'TypeError', 'SyntaxError', 'RangeError', 'URIError'].includes(err.name);
  let message = 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.';
  if (parserError) {
    message = statusCode === 413 ? 'Dữ liệu gửi lên quá lớn.' : 'Dữ liệu yêu cầu không hợp lệ.';
  } else if (technicalError && statusCode < 500) {
    message = 'Dữ liệu yêu cầu không hợp lệ.';
  } else if (!technicalError && (statusCode < 500 || (statusCode !== 500 && isErrorStatus(err.statusCode || err.status)) || err.expose === true)) {
    message = err.message || message;
  }
  return res.status(statusCode).json({ success: false, message, errors: null });
};

export const notFound = (req, res, next) => {
  const error = new Error('Không tìm thấy tài nguyên.');
  res.status(404);
  next(error);
};
