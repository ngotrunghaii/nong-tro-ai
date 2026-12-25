const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const express = require('express');
const rateLimit = require('express-rate-limit');

// 1. Read actual source files from disk (Never import files that trigger env.js or DB)
const readBackend = (relPath) => fs.readFileSync(path.join(__dirname, '../src', relPath), 'utf8');
const readFrontend = (relPath) => fs.readFileSync(path.join(__dirname, '../../frontend/src', relPath), 'utf8');

const authControllerSource = readBackend('controllers/authController.js');
const authRoutesSource = readBackend('routes/authRoutes.js');
const rootRedirectSource = readFrontend('routes/RootRedirect.jsx');
const authStorageSource = readFrontend('utils/authStorage.js');
const authServiceSource = readFrontend('services/authService.js');

// Security assertion: strictly forbid process.env access in isolated tests
const safeProcess = {
  get env() {
    throw new Error('Security Violation: Access to process.env is strictly forbidden in isolated tests');
  }
};

// --------------------------------------------------------------------------
// SUITE 1: BUG-LOGIN-01 Verification — Rate Limiting on Actual authRoutes.js
// --------------------------------------------------------------------------
// The real limits with empty counters: each query string gives a new module instance.
let limitsInstance = 0;
const freshLimits = () => import(`../src/middleware/authLimits.js?isolated=${++limitsInstance}`);
const rejectPassword = (res) => res.status(401).json({ success: false });

async function loadActualAuthRoutes(mocks) {
  // Strip import statements and export default, keeping router logic intact
  const isolated = authRoutesSource
    .replace(/^import\b[\s\S]*?;\r?\n/gm, '')
    .replace(/^export\s+default\s+router;?/gm, '');

  const mockMulter = () => ({ single: () => (req, res, next) => next() });
  mockMulter.memoryStorage = () => ({});

  const context = {
    express,
    rateLimit,
    multer: mockMulter,
    MAX_AVATAR_BYTES: 5 * 1024 * 1024,
    AVATAR_SIZE_MESSAGE: 'Avatar too large',
    limitImageUploads: () => (req, res, next) => next(),
    googleLogin: (req, res) => res.json({}),
    linkGoogleAccount: (req, res) => res.json({}),
    ...(await freshLimits()),
    ...mocks,
    console: { log() {}, warn() {}, error() {} },
    process: safeProcess,
  };

  const script = `${isolated}\n;({ router, authLimiter });`;
  return vm.runInNewContext(script, context);
}

test('BUG-11: 20 lần đăng nhập đúng liên tiếp đều đi tới controller', async () => {
  let loginCalls = 0;
  const mockLoginUser = (req, res) => {
    loginCalls++;
    res.status(200).json({ success: true });
  };

  const { router } = await loadActualAuthRoutes({
    registerUser: (req, res) => res.json({}),
    loginUser: mockLoginUser,
    getUserProfile: (req, res) => res.json({}),
    updateUserProfile: (req, res) => res.json({}),
    changePassword: (req, res) => res.json({}),
    forgotPassword: (req, res) => res.json({}),
    resetPassword: (req, res) => res.json({}),
    forgotPasswordPhone: (req, res) => res.json({}),
    resetPasswordPhone: (req, res) => res.json({}),
    protect: (req, res, next) => next(),
  });

  const app = express();
  app.use(express.json());
  app.use('/api/auth', router);

  const server = app.listen(0);
  const port = server.address().port;

  try {
    for (let i = 1; i <= 20; i++) {
      const res = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'test@example.com', password: '123' })
      });
      assert.equal(res.status, 200, `Request ${i} should be allowed (status 200)`);
    }
    assert.equal(loginCalls, 20, 'Controller loginUser must be called for every successful login');
  } finally {
    server.close();
  }
});

test('BUG-LOGIN-01: Lần sai mật khẩu thứ 11 bị chặn với HTTP 429 và controller KHÔNG được gọi', async () => {
  let loginCalls = 0;
  const mockLoginUser = (req, res) => {
    loginCalls++;
    rejectPassword(res);
  };

  const { router } = await loadActualAuthRoutes({
    registerUser: (req, res) => res.json({}),
    loginUser: mockLoginUser,
    getUserProfile: (req, res) => res.json({}),
    updateUserProfile: (req, res) => res.json({}),
    changePassword: (req, res) => res.json({}),
    forgotPassword: (req, res) => res.json({}),
    resetPassword: (req, res) => res.json({}),
    forgotPasswordPhone: (req, res) => res.json({}),
    resetPasswordPhone: (req, res) => res.json({}),
    protect: (req, res, next) => next(),
  });

  const app = express();
  app.use(express.json());
  app.use('/api/auth', router);

  const server = app.listen(0);
  const port = server.address().port;

  try {
    // 10 requests allowed
    for (let i = 1; i <= 10; i++) {
      await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'test@example.com', password: '123' })
      });
    }

    // 11th request must be blocked
    const res11 = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test@example.com', password: '123' })
    });

    const data = await res11.json();
    assert.equal(res11.status, 429, 'Request 11 must return HTTP 429 Too Many Requests');
    assert.equal(data.success, false);
    assert.equal(data.message, 'Bạn đã thử đăng nhập quá nhiều lần, vui lòng thử lại sau 15 phút.');
    assert.ok(Number(res11.headers.get('retry-after')) > 0);
    assert.equal(loginCalls, 10, 'loginUser must NOT be called on blocked request 11');
  } finally {
    server.close();
  }
});

test('BUG-LOGIN-01: Limiter của đăng nhập độc lập với route forgot-password (hạn mức riêng)', async () => {
  let forgotCalls = 0;
  const { router } = await loadActualAuthRoutes({
    registerUser: (req, res) => res.json({}),
    loginUser: (req, res) => rejectPassword(res),
    getUserProfile: (req, res) => res.json({}),
    updateUserProfile: (req, res) => res.json({}),
    changePassword: (req, res) => res.json({}),
    forgotPassword: (req, res) => { forgotCalls++; res.status(200).json({ success: true }); },
    resetPassword: (req, res) => res.json({}),
    forgotPasswordPhone: (req, res) => res.json({}),
    resetPasswordPhone: (req, res) => res.json({}),
    protect: (req, res, next) => next(),
  });

  const app = express();
  app.use(express.json());
  app.use('/api/auth', router);

  const server = app.listen(0);
  const port = server.address().port;

  try {
    // Consume all 10 login requests
    for (let i = 1; i <= 10; i++) {
      await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'test@example.com', password: '123' })
      });
    }

    // Verify /login is blocked
    const loginBlocked = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test@example.com', password: '123' })
    });
    assert.equal(loginBlocked.status, 429);

    // Verify /forgot-password is NOT blocked (has its own quota)
    const forgotRes = await fetch(`http://127.0.0.1:${port}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test@example.com' })
    });
    assert.equal(forgotRes.status, 200, 'forgot-password must have independent rate limit');
    assert.equal(forgotCalls, 1);
  } finally {
    server.close();
  }
});

test('BUG-LOGIN-01: Cửa sổ hạn mức đăng nhập được reset an toàn không cần chờ 15 phút', async () => {
  let loginCalls = 0;
  const { router } = await loadActualAuthRoutes({
    registerUser: (req, res) => res.json({}),
    loginUser: (req, res) => { loginCalls++; if (loginCalls <= 10) return rejectPassword(res); res.status(200).json({ success: true }); },
    getUserProfile: (req, res) => res.json({}),
    updateUserProfile: (req, res) => res.json({}),
    changePassword: (req, res) => res.json({}),
    forgotPassword: (req, res) => res.json({}),
    resetPassword: (req, res) => res.json({}),
    forgotPasswordPhone: (req, res) => res.json({}),
    resetPasswordPhone: (req, res) => res.json({}),
    protect: (req, res, next) => next(),
  });

  const app = express();
  app.use(express.json());
  app.use('/api/auth', router);

  const server = app.listen(0);
  const port = server.address().port;
  const realNow = Date.now;

  try {
    // 10 requests allowed
    for (let i = 1; i <= 10; i++) {
      await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'test@example.com', password: '123' })
      });
    }

    // 11th request is blocked
    const resBlocked = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test@example.com', password: '123' })
    });
    assert.equal(resBlocked.status, 429);

    // Move the clock past the window without waiting 15 minutes
    Date.now = () => realNow() + 15 * 60 * 1000 + 1000;

    // After reset, immediate request must succeed with 200
    const resAfterReset = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test@example.com', password: '123' })
    });
    assert.equal(resAfterReset.status, 200, 'Request after the window must succeed');
  } finally {
    Date.now = realNow;
    server.close();
  }
});

// --------------------------------------------------------------------------
// SUITE 2: BUG-LOGIN-02 Verification — Role-based Redirection in RootRedirect
// --------------------------------------------------------------------------
function loadActualRootRedirect(authContextValue) {
  // Strip import statements and export default, transpile simple JSX
  const isolated = rootRedirectSource
    .replace(/^import\b[\s\S]*?;\r?\n/gm, '')
    .replace(/^export\s+default\s+function\s+RootRedirect\b/gm, 'function RootRedirect')
    .replace(/<Navigate\s+to="([^"]+)"\s+replace\s*\/>/g, 'Navigate({ to: "$1", replace: true })')
    .replace(/<SessionStatus\s*\/>/g, '{ type: "SessionStatus" }');

  const mockNavigate = (props) => ({ type: 'Navigate', to: props.to, replace: props.replace });

  const context = {
    useAuth: () => authContextValue,
    Navigate: mockNavigate,
    console: { log() {}, warn() {} }
  };

  const script = `${isolated}\n;RootRedirect();`;
  return vm.runInNewContext(script, context);
}

test('BUG-LOGIN-02: Admin truy cập "/" được chuyển hướng chính xác sang "/admin"', () => {
  const result = loadActualRootRedirect({
    token: 'valid_admin_jwt_token',
    user: { id: 'admin_1', role: 'admin', fullName: 'Quản trị viên' },
    isLoading: false,
  });

  assert.equal(result?.type, 'Navigate');
  assert.equal(result?.to, '/admin', 'Admin must be redirected to /admin');
  assert.equal(result?.replace, true);
});

test('BUG-LOGIN-02: Farmer truy cập "/" được chuyển hướng chính xác sang "/overview"', () => {
  const result = loadActualRootRedirect({
    token: 'valid_farmer_jwt_token',
    user: { id: 'farmer_1', role: 'farmer', fullName: 'Nông dân Nguyễn Văn A' },
    isLoading: false,
  });

  assert.equal(result?.type, 'Navigate');
  assert.equal(result?.to, '/overview', 'Farmer must be redirected to /overview');
  assert.equal(result?.replace, true);
});

test('BUG-LOGIN-02: Chưa đăng nhập truy cập "/" được chuyển hướng sang "/login"', () => {
  const result = loadActualRootRedirect({
    token: null,
    user: null,
    isLoading: false,
  });

  assert.equal(result?.type, 'Navigate');
  assert.equal(result?.to, '/login', 'Unauthenticated user must be redirected to /login');
  assert.equal(result?.replace, true);
});

test('BUG-LOGIN-02: Đang tải khôi phục phiên (isLoading = true) hiển thị spinner, không điều hướng sớm', () => {
  const result = loadActualRootRedirect({
    token: 'stored_token',
    user: null,
    isLoading: true,
  });

  assert.equal(result?.type, 'SessionStatus', 'Must show session status, not navigate, while isLoading is true');
});

// --------------------------------------------------------------------------
// SUITE 3: TC-LOG-10 — Fixed Assertion for Cross-Realm Storage Verification
// --------------------------------------------------------------------------
test('TC-LOG-10: Tải lại trang và duy trì trạng thái đăng nhập qua authStorage (Sửa assertion cross-realm)', () => {
  const memoryStore = {};
  const mockLocalStorage = {
    getItem: (key) => memoryStore[key] ?? null,
    setItem: (key, val) => { memoryStore[key] = String(val); },
    removeItem: (key) => { delete memoryStore[key]; },
    clear: () => { for (const k in memoryStore) delete memoryStore[k]; }
  };

  const isolatedStorage = authStorageSource
    .replace(/^export\s+/gm, '');

  const context = {
    localStorage: mockLocalStorage,
    console: { warn() {} }
  };

  const storage = vm.runInNewContext(`${isolatedStorage}\n;authStorage;`, context);

  // 1. Initially empty
  assert.equal(storage.getToken(), null);
  assert.equal(storage.getUser(), null);

  // 2. Save on login
  const sampleUser = { id: 'u1', fullName: 'Nông dân B', role: 'farmer' };
  const sampleToken = 'jwt.token.abc';
  storage.setUser(sampleUser);
  storage.setToken(sampleToken);

  // 3. Rehydrate after simulated reload
  assert.equal(storage.getToken(), sampleToken);
  const retrievedUser = storage.getUser();
  assert.ok(retrievedUser, 'User must not be null');
  assert.equal(retrievedUser.id, sampleUser.id);
  assert.equal(retrievedUser.fullName, sampleUser.fullName);
  assert.equal(retrievedUser.role, sampleUser.role);
  // Compare normalized JSON data structure (cross-realm safe without losing strict checks)
  assert.deepEqual(JSON.parse(JSON.stringify(retrievedUser)), sampleUser);

  // 4. Test corrupted JSON in localStorage does not crash and cleans up
  memoryStore['nong_tro_ai_user'] = 'corrupted_json_string{';
  const corruptedResult = storage.getUser();
  assert.equal(corruptedResult, null);
  assert.equal(memoryStore['nong_tro_ai_user'], undefined, 'Corrupted user key must be removed');
  assert.equal(memoryStore['nong_tro_ai_token'], undefined, 'Token key must also be cleared on corrupted user');
});

// --------------------------------------------------------------------------
// SUITE 4: Regression Tests for Login Controller & Services
// --------------------------------------------------------------------------
function loadLoginUser(mocks) {
  const isolated = authControllerSource
    .replace(/^import\b[\s\S]*?;\r?\n/gm, '')
    .replace(/^export\s+(?:const|function|async function)\s+/gm, 'const ');

  const context = {
    ...mocks,
    console: { log() {}, warn() {}, error() {} },
    process: safeProcess,
  };

  const script = `${isolated}\n;({ loginUser });`;
  return vm.runInNewContext(script, context).loginUser;
}

const LOGIN_REJECTED = 'Không thể đăng nhập. Vui lòng kiểm tra thông tin hoặc liên hệ hỗ trợ.';

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; }
  };
}

test('Hồi quy: Đúng email & mật khẩu nông hộ (HTTP 200)', async () => {
  const mockUser = {
    _id: 'user_farmer_123',
    email: 'farmer@example.com',
    role: 'farmer',
    isActive: true,
    matchPassword: async (pwd) => pwd === 'password123',
    toJSON: () => ({ _id: 'user_farmer_123', email: 'farmer@example.com', role: 'farmer', isActive: true })
  };

  const loginUser = loadLoginUser({
    User: { findOne: async ({ email }) => (email === 'farmer@example.com' ? mockUser : null) },
    generateToken: (id, role) => `token_${id}_${role}`,
    successResponse: (res, msg, data) => res.status(200).json({ success: true, message: msg, data }),
    errorResponse: (res, msg, errors = [], code = 400) => res.status(code).json({ success: false, message: msg, errors })
  });

  const res = createMockRes();
  await loginUser({ body: { email: 'farmer@example.com', password: 'password123' } }, res, () => {});
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.data.user.role, 'farmer');
});

test('Hồi quy: Sai mật khẩu (HTTP 401)', async () => {
  const mockUser = {
    _id: 'user_1',
    email: 'farmer@example.com',
    role: 'farmer',
    isActive: true,
    matchPassword: async () => false
  };

  const loginUser = loadLoginUser({
    User: { findOne: async () => mockUser },
    generateToken: () => 'tok',
    successResponse: (res, msg, data) => res.status(200).json({ success: true, message: msg, data }),
    errorResponse: (res, msg, errors = [], code = 400) => res.status(code).json({ success: false, message: msg, errors })
  });

  const res = createMockRes();
  await loginUser({ body: { email: 'farmer@example.com', password: 'wrong' } }, res, () => {});
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, LOGIN_REJECTED);
});

test('Hồi quy: Email không tồn tại (HTTP 401)', async () => {
  let comparisons = 0;
  class User { static async findOne() { return null; } async matchPassword() { comparisons++; return false; } }
  const loginUser = loadLoginUser({
    User,
    generateToken: () => 'tok',
    successResponse: (res, msg, data) => res.status(200).json({ success: true, message: msg, data }),
    errorResponse: (res, msg, errors = [], code = 400) => res.status(code).json({ success: false, message: msg, errors })
  });

  const res = createMockRes();
  await loginUser({ body: { email: 'nonexistent@example.com', password: '123' } }, res, () => {});
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, LOGIN_REJECTED);
  assert.equal(comparisons, 1, 'Phải so mật khẩu như tài khoản có thật để không lộ email qua thời gian phản hồi');
});

test('Hồi quy: Thiếu trường email/mật khẩu (HTTP 400)', async () => {
  const loginUser = loadLoginUser({
    User: { findOne: async () => null },
    generateToken: () => 'tok',
    successResponse: (res, msg, data) => res.status(200).json({ success: true, message: msg, data }),
    errorResponse: (res, msg, errors = [], code = 400) => res.status(code).json({ success: false, message: msg, errors })
  });

  const res = createMockRes();
  await loginUser({ body: { email: '', password: '' } }, res, () => {});
  assert.equal(res.statusCode, 400);
});

// APP-04: a locked account gets the same public response as a wrong password (docs/qa/codex/APP04_DANG_NHAP.md).
test('Hồi quy: Tài khoản bị khóa isActive = false (HTTP 401 thống nhất)', async () => {
  let comparisons = 0;
  const mockUser = {
    _id: 'user_locked',
    email: 'locked@example.com',
    role: 'farmer',
    isActive: false,
    matchPassword: async () => { comparisons++; return true; }
  };

  const loginUser = loadLoginUser({
    User: { findOne: async () => mockUser },
    generateToken: () => 'tok',
    successResponse: (res, msg, data) => res.status(200).json({ success: true, message: msg, data }),
    errorResponse: (res, msg, errors = [], code = 400) => res.status(code).json({ success: false, message: msg, errors })
  });

  const res = createMockRes();
  await loginUser({ body: { email: 'locked@example.com', password: '123' } }, res, () => {});
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, LOGIN_REJECTED);
  assert.equal(comparisons, 1);
});

test('Hồi quy: Lỗi 500 hoặc mất mạng trong authService', async () => {
  const isolatedService = authServiceSource
    .replace(/^import\b[\s\S]*?;\r?\n/gm, '')
    .replace(/^export\s+/gm, '');

  const createAuthService = (client) => vm.runInNewContext(`${isolatedService}\n;authService;`, {
    apiClient: client,
    Error,
    console: { log() {}, error() {} }
  });

  // Mất mạng
  const netClient = { post: async () => { const e = new Error('Net'); e.response = undefined; throw e; } };
  await assert.rejects(
    async () => await createAuthService(netClient).login({ email: 'a@b.com', password: '1' }),
    { message: 'Không thể kết nối đến server.' }
  );

  // Server 500
  const s500Client = { post: async () => { const e = new Error('500'); e.response = { status: 500, data: {} }; throw e; } };
  await assert.rejects(
    async () => await createAuthService(s500Client).login({ email: 'a@b.com', password: '1' }),
    { message: 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.' }
  );
});
