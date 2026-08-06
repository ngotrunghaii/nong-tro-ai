import { checkAiHealth } from './src/services/aiDiagnosisService.js';
import { askChatbot } from './src/services/chatbotService.js';
import * as dotenv from 'dotenv';
dotenv.config();

async function run() {
  try {
    console.log("Checking AI Health...");
    const health = await checkAiHealth();
    console.log("Health:", health);

    console.log("\nTesting Chatbot...");
    const reply = await askChatbot("Xin chào, bạn có thể giúp gì cho tôi?");
    console.log("Chatbot reply:", reply);

  } catch (err) {
    console.error("Test failed:", err);
  }
}

run();
