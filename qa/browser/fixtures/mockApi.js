// @ts-check

/**
 * Fixture Mock API và Cô lập Mạng cho Playwright Browser QA
 * - Chặn 100% request ra backend thật cổng 5000
 * - Chặn 100% request ra internet hoặc dịch vụ bên ngoài
 * - Tự động ghi nhận các request không nằm trong danh mục mock
 */
class MockApiManager {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page, options = {}) {
    this.frontendOrigin = options.frontendOrigin;
    this.apiOrigin = options.apiOrigin;
    this.usersByToken = new Map();
    this.page = page;
    this.loginRequestCount = 0;
    this.interceptedRequests = [];
    this.unexpectedBlockedRequests = [];

    // Cấu hình mock mặc định cho /api/auth/login
    this.loginHandler = async (route) => {
      this.loginRequestCount++;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          message: 'Đăng nhập thành công!',
          data: {
            user: {
              id: 'mock_farmer_001',
              fullName: 'Nông dân Nguyễn Văn A',
              email: 'farmer@example.com',
              role: 'farmer',
              isActive: true,
            },
            token: 'mock_jwt_token_farmer_safe',
          },
        }),
      });
    };
  }

  /**
   * Đăng ký bộ lọc và chặn toàn bộ mạng trước khi điều hướng trang
   */
  async setupNetworkIsolation() {
    await this.page.context().routeWebSocket('**', ws => ws.close());
    await this.page.context().route('**', async (route) => {
      const request = route.request();
      const url = request.url();
      const method = request.method();

      this.interceptedRequests.push({ url, method });

      // 1. Cho phép tài nguyên frontend cục bộ (HTML, JS, CSS, fonts, images) trên port 5173
      if (
        (this.frontendOrigin && new URL(url).origin === this.frontendOrigin) ||
        url.startsWith('http://localhost:5173/') ||
        url.startsWith('http://127.0.0.1:5173/')
      ) {
        // Nếu là request API thông qua vite rewrite (nếu có)
        if (url.includes('/api/')) {
          return this.handleApiRoute(route, request);
        }
        return route.continue();
      }

      // 2. Chặn và xử lý toàn bộ request tới backend (cổng 5000 hoặc đường dẫn /api/)
      if (['http://localhost:5000', 'http://127.0.0.1:5000', this.apiOrigin].includes(new URL(url).origin) && new URL(url).pathname.startsWith('/api/')) {
        return this.handleApiRoute(route, request);
      }

      // 3. Mọi request bên ngoài hoặc WebSocket không mong muốn đều bị chặn và ghi nhận
      this.unexpectedBlockedRequests.push({ url, method, reason: 'Chặn kết nối ngoài danh mục an toàn' });
      return route.abort('blockedbyclient');
    });
  }

  /**
   * @param {import('@playwright/test').Route} route
   * @param {import('@playwright/test').Request} request
   */
  async handleApiRoute(route, request) {
    const url = request.url();
    const endpoint = request.method() + ' ' + new URL(url).pathname;

    // Route: Đăng nhập
    if (endpoint === 'POST /api/auth/login') {
      return this.loginHandler({
        fulfill: (options) => {
          const payload = JSON.parse(options.body);
          if (payload.success && payload.data?.token) this.usersByToken.set(payload.data.token, payload.data.user);
          return route.fulfill(options);
        },
        abort: (...args) => route.abort(...args),
      });
    }

    // /me models the server response; it never reads a role from storage.
    if (endpoint === 'GET /api/auth/me') {
      const token = request.headers().authorization?.replace('Bearer ', '');
      const adminSeed = ['mock_admin_token_active', 'token_admin'].includes(token);
      const user = this.usersByToken.get(token) || (adminSeed ? {
        id: 'admin_qa_99', fullName: 'Quản trị viên QA', email: 'admin@nongtroai.vn', role: 'admin', isActive: true,
      } : null);
      return route.fulfill({
        status: user ? 200 : 401, contentType: 'application/json',
        body: JSON.stringify(user ? { success: true, data: { user } } : { success: false, code: 'SESSION_INVALID' }),
      });
    }

    // Route: Dashboard nông hộ đích (/overview)
    if (endpoint === 'GET /api/dashboard/overview') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            stats: { totalAreas: 3, totalCost: 15000000, totalHarvest: 45000000, totalHarvestQuantity: 0, harvestQuantities: [], estimatedProfit: 30000000 },
            areasCount: 3,
            activeSeasonsCount: 2,
            totalExpenses: 15000000,
            totalHarvests: 45000000,
            recentActivities: [],
          },
        }),
      });
    }

    // Route: Thời tiết nông hộ
    if (endpoint === 'GET /api/weather/overview') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            temp: 29,
            description: 'Trời nắng đẹp',
            humidity: 70,
            windSpeed: 3.5,
            alerts: [],
          },
        }),
      });
    }

    // Route: Dashboard admin đích (/admin)
    if (endpoint === 'GET /api/notifications') {
      return route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({ success: true, data: { items: [], unread: 0 } }),
      });
    }
    if (endpoint === 'GET /api/admin/dashboard') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            users: { total: 150, active: 140, locked: 10 },
            cultivationAreas: 420, expenses: 0, harvests: 0,
            farmingLogs: 0, diagnoses: 0, recentUsers: [],
          },
        }),
      });
    }

    // Ghi nhận API chưa khai báo mock và chặn
    this.unexpectedBlockedRequests.push({ url, method: request.method(), reason: 'API chưa khai báo mock' });
    return route.abort('blockedbyclient');
  }

  /**
   * Cấu hình mock cho nông hộ đăng nhập thành công
   */
  setMockLoginFarmer() {
    this.loginHandler = async (route) => {
      this.loginRequestCount++;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          message: 'Đăng nhập thành công!',
          data: {
            user: {
              id: 'farmer_qa_01',
              fullName: 'Nông dân Nguyễn Văn Test',
              email: 'farmer@nongtroai.vn',
              role: 'farmer',
              isActive: true,
            },
            token: 'mock_jwt_token_farmer_2026',
          },
        }),
      });
    };
  }

  /**
   * Cấu hình mock cho admin đăng nhập thành công
   */
  setMockLoginAdmin() {
    this.loginHandler = async (route) => {
      this.loginRequestCount++;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          message: 'Đăng nhập thành công!',
          data: {
            user: {
              id: 'admin_qa_99',
              fullName: 'Quản trị viên QA',
              email: 'admin@nongtroai.vn',
              role: 'admin',
              isActive: true,
            },
            token: 'mock_jwt_token_admin_2026',
          },
        }),
      });
    };
  }

  /**
   * Cấu hình mock trả về lỗi tùy chọn
   * @param {number} status
   * @param {string} message
   */
  setMockLoginError(status, message) {
    this.loginHandler = async (route) => {
      this.loginRequestCount++;
      await route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          message,
        }),
      });
    };
  }

  /**
   * Cấu hình mock lỗi mất mạng (abort request)
   */
  setMockLoginNetworkFailure() {
    this.loginHandler = async (route) => {
      this.loginRequestCount++;
      await route.abort('failed');
    };
  }

  /**
   * Cấu hình mock trì hoãn phản hồi để test double-submit
   * @param {number} delayMs
   */
  setMockLoginDelayed(delayMs) {
    this.loginHandler = async (route) => {
      this.loginRequestCount++;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          message: 'Đăng nhập thành công!',
          data: {
            user: { id: 'f1', fullName: 'Nông dân', role: 'farmer' },
            token: 'tok_delay',
          },
        }),
      });
    };
  }
}

module.exports = { MockApiManager };
