// @ts-check

/**
 * IntegrationNetworkManager:
 * - Điều hướng và chuyển tiếp toàn bộ request /api/auth/* sang backend QA thật.
 * - Chặn đứng mọi request hướng tới backend phát triển cổng 5000 hoặc các dịch vụ bên ngoài.
 * - Mock dữ liệu nhẹ cho các endpoint phụ trợ ngoài luồng xác thực (dashboard, weather, admin stats)
 *   để giao diện tải được mà không gọi dịch vụ thật bên ngoài.
 */
class IntegrationNetworkManager {
  /**
   * @param {import('@playwright/test').Page} page
   * @param {number} qaBackendPort
   */
  constructor(page, qaBackendPort, options = {}) {
    this.frontendOrigin = options.frontendOrigin;
    this.page = page;
    if (!Number.isInteger(qaBackendPort) || qaBackendPort <= 1024 || qaBackendPort === 5000) throw new Error('Invalid QA backend port');
    this.qaBackendPort = qaBackendPort;
    this.authRequestLogs = [];
    this.unexpectedBlockedRequests = [];
  }

  async setupRouting() {
    await this.page.context().routeWebSocket('**', ws => ws.close());
    await this.page.context().route('**', async (route) => {
      const request = route.request();
      const urlStr = request.url();
      const url = new URL(urlStr);

      // 1. Cho phép tài nguyên tĩnh từ frontend Vite cục bộ (localhost:5173)
      if (url.origin === this.frontendOrigin || url.origin === 'http://localhost:5173' || url.origin === 'http://127.0.0.1:5173') {
        if (!url.pathname.startsWith('/api/')) {
          return route.continue();
        }
      }

      const allowedOrigins = [this.frontendOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173',
        'http://localhost:5000', 'http://127.0.0.1:5000', `http://127.0.0.1:${this.qaBackendPort}`];
      if (!allowedOrigins.includes(url.origin)) {
        this.unexpectedBlockedRequests.push({ url: urlStr, method: request.method() });
        return route.abort('blockedbyclient');
      }

      // 2. Chuyển tiếp các API xác thực tới backend QA thật
      if (['POST /api/auth/login', 'GET /api/auth/me', 'GET /api/notifications'].includes(request.method() + ' ' + url.pathname)) {
        const targetUrl = `http://127.0.0.1:${this.qaBackendPort}${url.pathname}${url.search}`;
        const headers = {
          ...request.headers(),
          host: `127.0.0.1:${this.qaBackendPort}`,
        };

        try {
          const fetchOptions = {
            method: request.method(),
            headers,
          };
          if (request.method() !== 'GET' && request.method() !== 'HEAD') {
            fetchOptions.body = request.postDataBuffer() || undefined;
          }

          const response = await fetch(targetUrl, fetchOptions);
          const responseBody = await response.arrayBuffer();
          const responseHeaders = {};
          response.headers.forEach((val, key) => {
            responseHeaders[key] = val;
          });

          const rawText = Buffer.from(responseBody).toString('utf8');
          let parsedJson = null;
          try {
            parsedJson = JSON.parse(rawText);
          } catch (_) {}

          this.authRequestLogs.push({
            url: url.pathname,
            method: request.method(),
            status: response.status,
            bodyText: rawText,
            bodyJson: parsedJson,
          });

          return route.fulfill({
            status: response.status,
            headers: responseHeaders,
            body: Buffer.from(responseBody),
          });
        } catch (err) {
          return route.abort('failed');
        }
      }

      // 3. Mock các API phụ trợ ngoài phạm vi xác thực (không truy vấn cơ sở dữ liệu thật hay dịch vụ bên ngoài)
      if (request.method() === 'GET' && url.pathname === '/api/dashboard/overview') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: { stats: { totalAreas: 0, totalCost: 0, totalHarvest: 0, totalHarvestQuantity: 0, harvestQuantities: [], estimatedProfit: 0 }, summary: {}, activities: [] } }),
        });
      }

      if (request.method() === 'GET' && url.pathname === '/api/weather/overview') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: { current: { temp: 28, description: 'Trời nắng nhẹ' } },
          }),
        });
      }

      if (request.method() === 'GET' && url.pathname === '/api/admin/dashboard') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: { users: { total: 3, active: 2, locked: 1 }, cultivationAreas: 5, expenses: 0, harvests: 0, farmingLogs: 0, diagnoses: 0, recentUsers: [] },
          }),
        });
      }

      // 4. Mọi request khác (bao gồm cổng 5000 hoặc external internet) -> CHẶN ĐỨNG TUYỆT ĐỐI!
      this.unexpectedBlockedRequests.push({ url: urlStr, method: request.method() });
      return route.abort('blockedbyclient');
    });
  }
}

module.exports = { IntegrationNetworkManager };
