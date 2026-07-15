import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const inputImage = path.join(__dirname, '../public/logo-nth-icon.png');
const outputDir = path.join(__dirname, '../public/pwa');

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

async function generateIcons() {
  try {
    console.log('Generating PWA icons...');
    
    // 192x192
    await sharp(inputImage)
      .resize(192, 192, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
      .toFile(path.join(outputDir, 'icon-192x192.png'));
      
    // 512x512
    await sharp(inputImage)
      .resize(512, 512, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
      .toFile(path.join(outputDir, 'icon-512x512.png'));

    // 512x512 maskable (with padding, assuming logo looks good on white)
    await sharp(inputImage)
      .resize(400, 400, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
      .extend({
        top: 56,
        bottom: 56,
        left: 56,
        right: 56,
        background: { r: 255, g: 255, b: 255, alpha: 1 }
      })
      .toFile(path.join(outputDir, 'icon-512x512-maskable.png'));

    console.log('PWA icons generated successfully in public/pwa/');
  } catch (error) {
    console.error('Error generating icons:', error);
  }
}

generateIcons();
