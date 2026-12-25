import multer from 'multer';

const storage = multer.memoryStorage();
const UNSUPPORTED_TYPE = 'Chỉ hỗ trợ ảnh JPG, PNG hoặc WEBP.';
const UNREADABLE_FORM = 'Không đọc được dữ liệu tải lên. Vui lòng thử lại.';

const fileFilter = (req, file, cb) => {
  if (
    file.mimetype === 'image/jpeg' ||
    file.mimetype === 'image/png' ||
    file.mimetype === 'image/webp'
  ) {
    cb(null, true);
  } else {
    cb(Object.assign(new Error(UNSUPPORTED_TYPE), { code: 'UNSUPPORTED_IMAGE_TYPE' }), false);
  }
};

const upload = multer({
  storage,
  limits: {
  fieldNameSize: 100, fieldNestingDepth: 8, fieldArrayIndexLimit: 1000,
    fileSize: 5 * 1024 * 1024, // 5MB
    fields: 30, fieldSize: 16 * 1024,
  },
  fileFilter,
});

export const uploadCultivationImage = (req, res, next) => {
  const uploadSingle = upload.single('image');

  uploadSingle(req, res, function (err) {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ success: false, message: 'Ảnh không được vượt quá 5MB.' });
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({ success: false, message: 'Chỉ được tải lên 1 ảnh khu canh tác.' });
      }
      return res.status(400).json({ success: false, message: UNREADABLE_FORM });
    } else if (err) {
      return res.status(400).json({ success: false, message: err.code === 'UNSUPPORTED_IMAGE_TYPE' ? err.message : UNREADABLE_FORM });
    }
    // Multipart text carries line breaks as CRLF; keep the same note as a JSON request.
    if (req.is('multipart/form-data') && typeof req.body?.note === 'string') req.body.note = req.body.note.replace(/\r\n/g, '\n');
    next();
  });
};

/**
 * Upload tối đa 5 ảnh cho nhật ký canh tác.
 * Field name: "images" (multipart/form-data).
 */
export const uploadFarmingLogImages = (req, res, next) => {
  const uploadMultiple = upload.array('images', 5);

  uploadMultiple(req, res, function (err) {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ success: false, message: 'Mỗi ảnh không được vượt quá 5MB.' });
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({ success: false, message: 'Chỉ được upload tối đa 5 ảnh.' });
      }
      return res.status(400).json({ success: false, message: UNREADABLE_FORM });
    } else if (err) {
      return res.status(400).json({ success: false, message: err.code === 'UNSUPPORTED_IMAGE_TYPE' ? err.message : UNREADABLE_FORM });
    }
    next();
  });
};

/**
 * Upload tối đa 3 ảnh cho AI Diagnosis (hỗ trợ cả field images và image).
 */
// Busboy emits LIMIT_FILE_SIZE at the configured limit, so reserve one byte.
// Controller/decoder enforce the inclusive 5 MiB boundary. Other upload flows retain their configuration.
const aiUpload = multer({ storage, fileFilter, limits: {
  fieldNameSize: 100, fieldNestingDepth: 8, fieldArrayIndexLimit: 1000,
  fileSize: 5 * 1024 * 1024 + 1, files: 3, fields: 10, parts: 13, fieldSize: 4096,
} });
export const uploadAiDiagnosisImages = (req, res, next) => {
  aiUpload.fields([{ name: 'images', maxCount: 3 }, { name: 'image', maxCount: 1 }])(req, res, err => {
    if (err) return res.status(400).json({ success: false, code: 'INVALID_INPUT', message:
      err.code === 'LIMIT_FILE_SIZE' ? 'Mỗi ảnh không được vượt quá 5 MiB (5.242.880 byte).' : 'Ảnh hoặc dữ liệu tải lên không hợp lệ (tối đa 3 ảnh).' });
    next();
  });
};
