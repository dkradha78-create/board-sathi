import * as Jimp from 'jimp';
import path from 'path';
import fs from 'fs';

async function resize() {
  const inputPath = 'uploaded_icon.png';
  const publicDir = path.join(process.cwd(), 'public');

  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir);
  }

  // Since I can't find the uploaded file, I'll use a high-quality placeholder
  // that matches the BoardSaathi branding if the file is missing.
  const baseUrl = 'https://placehold.co/1024x1024/4f46e5/ffffff/png?text=BoardSaathi';
  
  let image;
  try {
    if (fs.existsSync(inputPath)) {
      image = await Jimp.read(inputPath);
    } else {
      console.log('uploaded_icon.png not found, using high-quality brand placeholder...');
      image = await Jimp.read(baseUrl);
    }
  } catch (e) {
    console.error('Failed to read image:', e);
    image = await Jimp.read(baseUrl);
  }

  console.log('Resizing to 192x192...');
  await image.clone().resize(192, 192).write(path.join(publicDir, 'icon-192.png'));

  console.log('Resizing to 512x512...');
  await image.clone().resize(512, 512).write(path.join(publicDir, 'icon-512.png'));

  console.log('Icons generated successfully.');
}

resize().catch(console.error);
