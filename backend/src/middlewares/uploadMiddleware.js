import multer from 'multer';

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (
    file.mimetype === 'image/jpeg' ||
    file.mimetype === 'image/png' ||
    file.mimetype === 'image/webp'
  ) {
    cb(null, true);
  } else {
    cb(new Error('Chỉ hỗ trợ ảnh JPG, PNG hoặc WEBP.'), false);
  }
};

const upload = multer({
  storage,
  limits: {
  fieldNameSize: 100, fieldNestingDepth: 8, fieldArrayIndexLimit: 1000,
    fileSize: 5 * 1024 * 1024, // 5MB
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
      return res.status(400).json({ success: false, message: err.message });
    } else if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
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
      return res.status(400).json({ success: false, message: err.message });
    } else if (err) {
      return res.status(400).json({ success: false, message: err.message });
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
      err.code === 'LIMIT_FILE_SIZE' ? 'Maximum: 5 MiB (5.242.880 byte).' : 'Invalid image or multipart input (maximum 3 images).' });
    next();
  });
};
