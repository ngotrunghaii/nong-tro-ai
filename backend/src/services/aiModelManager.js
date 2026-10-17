import { GoogleGenAI } from '@google/genai';

class AiModelManager {
  constructor() {
    this.availableModels = [];
    this.fetchPromise = null;
    this.lastFetchTime = 0;
    this.cacheDuration = 60 * 60 * 1000; // 1 hour
  }

  async fetchModels(apiKey) {
    if (!apiKey) {
      throw new Error('Missing API Key for fetching models.');
    }

    const now = Date.now();
    if (this.availableModels.length > 0 && (now - this.lastFetchTime < this.cacheDuration)) {
      return [...this.availableModels];
    }

    if (!this.fetchPromise) {
      this.fetchPromise = this._doFetchWithRetry(apiKey)
        .finally(() => {
          this.fetchPromise = null;
        });
    }

    const models = await this.fetchPromise;
    return [...models];
  }

  async _doFetchWithRetry(apiKey) {
    const ai = new GoogleGenAI({ apiKey });
    let attempt = 0;
    const maxAttempts = 2; // 1 try + 1 retry

    while (attempt < maxAttempts) {
      try {
        const rawModels = [];
        const response = await ai.models.list();
        for await (const m of response) {
          rawModels.push(m);
        }

        // Lọc các model hợp lệ
        const validModels = rawModels.filter(m => {
          const name = (m.name || '').toLowerCase();

          // Phải hỗ trợ generateContent
          const actions = m.supportedActions || [];
          if (!actions.includes('generateContent')) return false;

          // Bỏ qua embedding, tts, image gen, experimental/preview
          if (name.includes('embedding') || name.includes('aqa')) return false;
          if (name.includes('imagen') || name.includes('veo') || name.includes('image')) return false;
          if (name.includes('preview') || name.includes('exp')) return false;
          if (name.includes('tts') || name.includes('live')) return false;
          if (name.includes('audio')) return false;

          return true;
        });

        // Rút trích tên model (bỏ prefix 'models/')
        let modelNames = validModels.map(m => m.name.replace(/^models\//, ''));

        // Sắp xếp ưu tiên
        const scoreModel = (name) => {
          if (name === 'gemini-2.5-flash') return 100;
          if (name === 'gemini-2.5-pro') return 90;
          if (name === 'gemini-2.0-flash') return 80;
          if (name.includes('flash')) return 70;
          if (name.includes('pro')) return 60;
          return 0; // fallback default
        };

        modelNames.sort((a, b) => scoreModel(b) - scoreModel(a));

        this.availableModels = modelNames;
        this.lastFetchTime = Date.now();

        console.log(`[ModelManager] Available models: ${this.availableModels.join(', ')}`);

        return this.availableModels;
      } catch (error) {
        attempt++;
        const errCode = error.status ?? error.statusCode ?? error.code;
        const msg = (error.message || '').toUpperCase();

        const isRetryable =
          errCode === 429 || errCode === 503 ||
          msg.includes('ETIMEDOUT') || msg.includes('ECONNRESET');

        if (attempt < maxAttempts && isRetryable) {
          const backoff = Math.pow(2, attempt) * 1000;
          console.warn(`[ModelManager] Fetch failed (${Number(errCode) || 'unknown'}). Retrying in ${backoff}ms...`);
          await new Promise(resolve => setTimeout(resolve, backoff));
        } else {
          console.error(`[ModelManager] Error fetching models:`, { status: Number(errCode) || 500, attempt });
          // Fallback tĩnh nếu gọi API list lỗi
          if (this.availableModels.length === 0) {
            this.availableModels = ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'];
          }
          return this.availableModels;
        }
      }
    }
  }

  async getModels(apiKey) {
    return await this.fetchModels(apiKey);
  }

  markModelFailed(modelName, errorStatus) {
    // Nếu lỗi 404 (Not found), loại bỏ khỏi list tạm thời
    if (errorStatus === 404) {
      console.log(`[ModelManager] Switching to: next model (removed ${modelName} due to 404)`);
      this.availableModels = this.availableModels.filter(m => m !== modelName);
    } else {
      console.log(`[ModelManager] Switching to: next model (after ${modelName} error [${errorStatus}])`);
    }
  }
}

export const aiModelManager = new AiModelManager();
