import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const tasks = [
  // Public logos
  {
    src: path.join(rootDir, 'public/logo-nth.png'),
    maxWidth: 512,
    webpOut: path.join(rootDir, 'public/logo-nth.webp'),
    pngOut: path.join(rootDir, 'public/logo-nth.png'),
    quality: 85,
  },
  {
    src: path.join(rootDir, 'public/logo-nth-icon.png'),
    maxWidth: 256,
    webpOut: path.join(rootDir, 'public/logo-nth-icon.webp'),
    pngOut: path.join(rootDir, 'public/logo-nth-icon.png'),
    quality: 85,
  },
  // Overview Hero
  {
    src: path.join(rootDir, 'src/assets/images/overview-hero-bg.png'),
    maxWidth: 1600,
    webpOut: path.join(rootDir, 'src/assets/images/overview-hero-bg.webp'),
    pngOut: path.join(rootDir, 'src/assets/images/overview-hero-bg.png'),
    quality: 80,
  },
  // Costs-Harvests Hero
  {
    src: path.join(rootDir, 'src/assets/images/costs-harvests-hero.png'),
    maxWidth: 1600,
    webpOut: path.join(rootDir, 'src/assets/images/costs-harvests-hero.webp'),
    pngOut: path.join(rootDir, 'src/assets/images/costs-harvests-hero.png'),
    quality: 80,
  },
  // Cultivation Hero
  {
    src: path.join(rootDir, 'src/assets/images/cultivation/cultivation-hero-bg.png'),
    maxWidth: 1600,
    webpOut: path.join(rootDir, 'src/assets/images/cultivation/cultivation-hero-bg.webp'),
    pngOut: path.join(rootDir, 'src/assets/images/cultivation/cultivation-hero-bg.png'),
    quality: 80,
  },
  // Cultivation Crop Fields
  {
    src: path.join(rootDir, 'src/assets/images/cultivation/durian-field.png'),
    maxWidth: 1000,
    webpOut: path.join(rootDir, 'src/assets/images/cultivation/durian-field.webp'),
    pngOut: path.join(rootDir, 'src/assets/images/cultivation/durian-field.png'),
    quality: 80,
  },
  {
    src: path.join(rootDir, 'src/assets/images/cultivation/rice-field.png'),
    maxWidth: 1000,
    webpOut: path.join(rootDir, 'src/assets/images/cultivation/rice-field.webp'),
    pngOut: path.join(rootDir, 'src/assets/images/cultivation/rice-field.png'),
    quality: 80,
  },
  {
    src: path.join(rootDir, 'src/assets/images/cultivation/cassava-field.png'),
    maxWidth: 1000,
    webpOut: path.join(rootDir, 'src/assets/images/cultivation/cassava-field.webp'),
    pngOut: path.join(rootDir, 'src/assets/images/cultivation/cassava-field.png'),
    quality: 80,
  },
  // Chatbot Avatar
  {
    src: path.join(rootDir, 'src/assets/chatbot/nongtro-ai-assistant.png'),
    maxWidth: 400,
    webpOut: path.join(rootDir, 'src/assets/chatbot/nongtro-ai-assistant.webp'),
    pngOut: path.join(rootDir, 'src/assets/chatbot/nongtro-ai-assistant.png'),
    quality: 85,
  },
];

async function run() {
  console.log('Optimizing images...');
  for (const t of tasks) {
    if (!fs.existsSync(t.src)) {
      console.warn(`Skipping missing file: ${t.src}`);
      continue;
    }

    const inputBuffer = fs.readFileSync(t.src);
    const originalSize = (inputBuffer.length / 1024).toFixed(1);

    // 1. Generate WebP
    if (t.webpOut) {
      await sharp(inputBuffer)
        .resize({ width: t.maxWidth, withoutEnlargement: true })
        .webp({ quality: t.quality, effort: 6 })
        .toFile(t.webpOut);

      const webpSize = (fs.statSync(t.webpOut).size / 1024).toFixed(1);
      console.log(`✓ WebP: ${path.basename(t.webpOut)} (${originalSize}KB -> ${webpSize}KB)`);
    }

    // 2. Overwrite / Save optimized PNG
    if (t.pngOut) {
      const tempPng = `${t.pngOut}.tmp.png`;
      await sharp(inputBuffer)
        .resize({ width: t.maxWidth, withoutEnlargement: true })
        .png({ quality: t.quality, compressionLevel: 9, effort: 7 })
        .toFile(tempPng);

      fs.renameSync(tempPng, t.pngOut);
      const pngSize = (fs.statSync(t.pngOut).size / 1024).toFixed(1);
      console.log(`✓ PNG:  ${path.basename(t.pngOut)} (${originalSize}KB -> ${pngSize}KB)`);
    }
  }

  // Check duplicate in src/assets
  const dupCost = path.join(rootDir, 'src/assets/costs-harvests-hero.png');
  if (fs.existsSync(dupCost)) {
    const inputBuffer = fs.readFileSync(dupCost);
    const tempPng = `${dupCost}.tmp.png`;
    await sharp(inputBuffer)
      .resize({ width: 1600, withoutEnlargement: true })
      .png({ quality: 80, compressionLevel: 9 })
      .toFile(tempPng);
    fs.renameSync(tempPng, dupCost);
    console.log(`✓ PNG:  ${path.basename(dupCost)} optimized`);
  }

  console.log('Done optimizing images!');
}

run().catch(err => {
  console.error('Error optimizing assets:', err);
  process.exit(1);
});
