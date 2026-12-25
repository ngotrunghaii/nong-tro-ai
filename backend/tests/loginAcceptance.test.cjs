const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const express = require('express');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

// Read actual source files (hermetic isolation, zero .env / DB loading)
const readBackend = (relPath) => fs.readFileSync(path.join(__dirname, '../src', relPath), 'utf8');
const authRoutesSource = readBackend('routes/authRoutes.js');
const userModelSource = readBackend('models/User.js');
const generateTokenSource = readBackend('utils/generateToken.js');

const safeProcess = {
  get env() {
    throw new Error('Security Violation: Access to process.env is forbidden in acceptance tests');
  }
};

// --------------------------------------------------------------------------
// PHẦN 1: HẠN MỨC RATE LIMIT TỰ ĐỘNG HẾT HẠN (VIRTUAL CLOCK — KHÔNG DÙNG RESETKEY)
// --------------------------------------------------------------------------
test('ACCEPT-01: Hạn mức tự động hết hạn bằng virtual clock (không gọi resetKey, không đổi config)', async () => {
  // Setup virtual clock hook
  let timeOffsetMs = 0;
  const originalDateNow = Date.now;
  Date.now = () => originalDateNow() + timeOffsetMs;

  const isolated = authRoutesSource
    .replace(/^import\b[\s\S]*?;\r?\n/gm, '')
    .replace(/^export\s+default\s+router;?/gm, '');

  const mockMulter = () => ({ single: () => (req, res, next) => next() });
  mockMulter.memoryStorage = () => ({});

  let loginControllerCalls = 0;
  const mockLoginUser = (req, res) => {
    loginControllerCalls++;
    // Only failed sign-ins count, so the first ten are wrong passwords.
    const status = loginControllerCalls <= 10 ? 401 : 200;
    res.status(status).json({ success: status === 200, callNumber: loginControllerCalls });
  };

  const context = {
    express,
    rateLimit,
    multer: mockMulter,
    MAX_AVATAR_BYTES: 5 * 1024 * 1024,
    AVATAR_SIZE_MESSAGE: 'Avatar too large',
    limitImageUploads: () => (req, res, next) => next(),
    googleLogin: (req, res) => res.json({}),
    linkGoogleAccount: (req, res) => res.json({}),
    ...(await import('../src/middleware/authLimits.js?acceptance')),
    loginUser: mockLoginUser,
    registerUser: (req, res) => res.json({}),
    getUserProfile: (req, res) => res.json({}),
    updateUserProfile: (req, res) => res.json({}),
    changePassword: (req, res) => res.json({}),
    forgotPassword: (req, res) => res.json({}),
    resetPassword: (req, res) => res.json({}),
    forgotPasswordPhone: (req, res) => res.json({}),
    resetPasswordPhone: (req, res) => res.json({}),
    protect: (req, res, next) => next(),
    console: { log() {}, warn() {}, error() {} },
    process: safeProcess,
  };

  const { router } = vm.runInNewContext(`${isolated}\n;({ router });`, context);

  const app = express();
  app.use(express.json());
  app.use('/api/auth', router);

  const server = app.listen(0);
  const port = server.address().port;

  try {
    // 1. Gửi 10 request sai mật khẩu (tất cả vẫn tới controller và nhận 401)
    for (let i = 1; i <= 10; i++) {
      const res = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'farmer@example.com', password: '123' })
      });
      assert.equal(res.status, 401, `Request ${i} phải tới controller (401)`);
    }
    assert.equal(loginControllerCalls, 10, 'Controller đăng nhập được gọi đúng 10 lần');

    // 2. Request thứ 11 trong cùng cửa sổ thời gian (bị chặn 429)
    const res11 = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'farmer@example.com', password: '123' })
    });
    assert.equal(res11.status, 429, 'Request 11 phải bị chặn HTTP 429');
    assert.equal(loginControllerCalls, 10, 'Controller KHÔNG được gọi khi bị chặn');

    // 3. Request thứ 12 vẫn trong cửa sổ 15 phút (vẫn bị chặn 429)
    timeOffsetMs = 5 * 60 * 1000; // Mới trôi qua 5 phút
    const res12 = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'farmer@example.com', password: '123' })
    });
    assert.equal(res12.status, 429, 'Request ở phút thứ 5 vẫn phải bị chặn (429)');
    assert.equal(loginControllerCalls, 10);

    // 4. Dịch chuyển virtual clock qua 15 phút (16 phút = 960,000 ms)
    // TUYỆT ĐỐI KHÔNG GỌI resetKey()
    timeOffsetMs = 16 * 60 * 1000;

    // 5. Request thứ 13 sau khi cửa sổ tự nhiên hết hạn (phải được phép đi tiếp 200)
    const res13 = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'farmer@example.com', password: '123' })
    });
    assert.equal(res13.status, 200, 'Request sau 16 phút phải tự động được chấp thuận (200) mà không cần resetKey');
    assert.equal(loginControllerCalls, 11, 'Controller được gọi thêm lần thứ 11 sau khi cửa sổ tự reset');
  } finally {
    server.close();
    Date.now = originalDateNow; // Khôi phục clock gốc
  }
});

// --------------------------------------------------------------------------
// PHẦN 2: THỰC THI THẬT HÀM matchPassword VỚI THƯ VIỆN BĂM BCRYPTJS
// --------------------------------------------------------------------------
test('ACCEPT-02: matchPassword thực thi thật bằng thư viện bcryptjs với mật khẩu giả', async () => {
  // Tạo hash thật bằng bcryptjs thật với mật khẩu giả
  const syntheticPassword = 'MockPassword@2026_Thesis';
  const wrongPassword = 'WrongPassword@999';
  const realSalt = await bcrypt.genSalt(10);
  const realHashedPassword = await bcrypt.hash(syntheticPassword, realSalt);

  // Lấy phương thức matchPassword trực tiếp từ source User.js
  const isolated = userModelSource
    .replace(/^import\b[\s\S]*?;\r?\n/gm, '')
    .replace(/^export\s+default\s+\w+;?/gm, '');

  const context = {
    mongoose,
    bcrypt,
    crypto: require('crypto'),
    console: { log() {}, warn() {} }
  };

  // Nạp schema vào context để lấy userSchema.methods.matchPassword thật
  const script = `${isolated}\n;User;`;
  const UserModel = vm.runInNewContext(script, context);

  const fakeUserInstance = new UserModel({
    name: 'Nông Dân Test',
    email: 'test@synthetic.vn',
    password: realHashedPassword,
    role: 'farmer'
  });

  // 1. Kiểm tra mật khẩu đúng -> trả về true
  const isMatchCorrect = await fakeUserInstance.matchPassword(syntheticPassword);
  assert.equal(isMatchCorrect, true, 'matchPassword phải trả về true khi mật khẩu khớp hash Bcrypt thật');

  // 2. Kiểm tra mật khẩu sai -> trả về false
  const isMatchWrong = await fakeUserInstance.matchPassword(wrongPassword);
  assert.equal(isMatchWrong, false, 'matchPassword phải trả về false khi mật khẩu sai');

  // 3. Kiểm tra mật khẩu rỗng -> trả về false
  const isMatchEmpty = await fakeUserInstance.matchPassword('');
  assert.equal(isMatchEmpty, false, 'matchPassword phải trả về false khi mật khẩu rỗng');

  // 4. Tài khoản không có mật khẩu (Google) hoặc không tồn tại -> luôn false, nhưng vẫn so với hash cùng chi phí
  const compared = [];
  context.bcrypt = { ...bcrypt, compare: (...args) => { compared.push(args[1]); return Promise.resolve(true); } };
  assert.equal(await new UserModel().matchPassword(syntheticPassword), false);
  assert.equal(compared.length, 1);
  assert.equal(bcrypt.getRounds(compared[0]), bcrypt.getRounds(realHashedPassword));
});

// --------------------------------------------------------------------------
// PHẦN 3: THỰC THI THẬT HÀM generateToken VỚI THƯ VIỆN JSONWEBTOKEN
// --------------------------------------------------------------------------
test('ACCEPT-03: generateToken thực thi thật bằng thư viện jsonwebtoken với khóa giả lập', () => {
  const syntheticSecret = 'synthetic_test_jwt_secret_key_minimum_32_characters_for_hmac_sha256';

  const isolated = generateTokenSource
    .replace(/^import\b[\s\S]*?;\r?\n/gm, '')
    .replace(/^export\s+default\s+generateToken;?/gm, '');

  const context = {
    jwt,
    env: { jwtSecret: syntheticSecret },
    console: { log() {}, warn() {} }
  };

  const generateTokenFn = vm.runInNewContext(`${isolated}\n;generateToken;`, context);

  const userId = '507f1f77bcf86cd799439011';
  const userRole = 'farmer';

  // 1. Sinh token thật
  const token = generateTokenFn(userId, userRole);
  assert.equal(typeof token, 'string', 'Token sinh ra phải là chuỗi JWT');

  // 2. Xác thực token bằng jwt.verify thật với secret giả
  const decoded = jwt.verify(token, syntheticSecret);
  assert.equal(decoded.id, userId, 'Payload token phải chứa đúng ID người dùng');
  assert.equal(decoded.role, userRole, 'Payload token phải chứa đúng role');

  // 3. Xác minh thời hạn hết hạn thực tế: 30 ngày = 30 * 24 * 3600 = 2,592,000 giây
  const expiresInSeconds = decoded.exp - decoded.iat;
  const thirtyDaysInSeconds = 30 * 24 * 60 * 60;
  assert.equal(expiresInSeconds, thirtyDaysInSeconds, 'Cấu hình hết hạn thực tế phải chính xác là 30 ngày (2592000s)');

  // 4. Xác minh sai secret key bị từ chối
  assert.throws(
    () => jwt.verify(token, 'wrong_secret_key_should_fail'),
    { name: 'JsonWebTokenError', message: 'invalid signature' }
  );
});

// --------------------------------------------------------------------------
// PHẦN 4: SERIALIZATION TRÊN INSTANCE MODEL MONGOOSE THẬT (KHÔNG KẾT NỐI DB)
// --------------------------------------------------------------------------
test('ACCEPT-04: Serialization trên instance model Mongoose thật (loại bỏ toàn bộ dữ liệu nhạy cảm)', () => {
  const isolated = userModelSource
    .replace(/^import\b[\s\S]*?;\r?\n/gm, '')
    .replace(/^export\s+default\s+\w+;?/gm, '');

  const context = {
    mongoose,
    bcrypt,
    crypto: require('crypto'),
    console: { log() {}, warn() {} }
  };

  const UserModel = mongoose.models.User || vm.runInNewContext(`${isolated}\n;User;`, context);

  // Tạo instance model Mongoose thật với đầy đủ các trường nhạy cảm
  const userInstance = new UserModel({
    fullName: 'Lê Văn Nông',
    email: 'farmer_acceptance@nongtroai.vn',
    password: '$2a$10$hashedpasswordstringthatmustnotbeleaked',
    role: 'farmer',
    phone: '0912345678',
    isActive: true,
    resetPasswordToken: 'sha256_mock_reset_token_hash_abc123',
    resetPasswordExpire: new Date(Date.now() + 900000),
    resetOtpHash: 'sha256_mock_otp_hash_xyz789',
    resetOtpExpire: new Date(Date.now() + 300000),
    resetOtpAttempts: 2,
    resetOtpLastSentAt: new Date(),
  });

  // 1. Kiểm tra gọi trực tiếp userInstance.toJSON()
  const directSanitized = userInstance.toJSON();
  assert.equal(directSanitized.password, undefined, 'password phải bị loại bỏ');
  assert.equal(directSanitized.resetPasswordToken, undefined, 'resetPasswordToken phải bị loại bỏ');
  assert.equal(directSanitized.resetPasswordExpire, undefined, 'resetPasswordExpire phải bị loại bỏ');
  assert.equal(directSanitized.resetOtpHash, undefined, 'resetOtpHash phải bị loại bỏ');
  assert.equal(directSanitized.resetOtpExpire, undefined, 'resetOtpExpire phải bị loại bỏ');
  assert.equal(directSanitized.resetOtpAttempts, undefined, 'resetOtpAttempts phải bị loại bỏ');
  assert.equal(directSanitized.resetOtpLastSentAt, undefined, 'resetOtpLastSentAt phải bị loại bỏ');
  assert.equal(directSanitized.email, 'farmer_acceptance@nongtroai.vn');
  assert.equal(directSanitized.role, 'farmer');

  // 2. Kiểm tra Mongoose lifecycle khi Express chạy JSON.stringify(res.json)
  const jsonStringified = JSON.stringify(userInstance);
  const parsed = JSON.parse(jsonStringified);

  assert.equal(parsed.password, undefined, 'JSON.stringify(userInstance) không được chứa password');
  assert.equal(parsed.resetPasswordToken, undefined, 'JSON.stringify không được chứa resetPasswordToken');
  assert.equal(parsed.resetOtpHash, undefined, 'JSON.stringify không được chứa resetOtpHash');
  assert.equal(parsed.resetOtpExpire, undefined, 'JSON.stringify không được chứa resetOtpExpire');
  assert.equal(parsed.resetOtpAttempts, undefined, 'JSON.stringify không được chứa resetOtpAttempts');
  assert.equal(parsed.resetOtpLastSentAt, undefined, 'JSON.stringify không được chứa resetOtpLastSentAt');
  assert.equal(parsed.email, 'farmer_acceptance@nongtroai.vn');
  assert.equal(parsed.role, 'farmer');
  assert.equal(parsed.fullName, 'Lê Văn Nông');
});
