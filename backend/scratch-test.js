import { GoogleGenAI } from '@google/genai';
import * as dotenv from 'dotenv';
dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("No API key");
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

async function run() {
  try {
    const response = await ai.models.list();
    const models = [];
    for await (const m of response) {
      models.push(m);
    }
    console.log(JSON.stringify(models[0], null, 2));
    console.log(models.map(m => m.name).join(', '));
  } catch (e) {
    console.error(e);
  }
}
run();
