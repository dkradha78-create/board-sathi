import http from 'https';
import fs from 'fs';
import path from 'path';

const download = (url: string, dest: string) => {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    http.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to get '${url}' (${response.statusCode})`));
        return;
      }
      
      // Check if it's actually an image
      const contentType = response.headers['content-type'];
      if (!contentType || !contentType.includes('image')) {
        reject(new Error(`Invalid content type: ${contentType}`));
        return;
      }

      response.pipe(file);
      file.on('finish', () => {
        file.close();
        const stats = fs.statSync(dest);
        if (stats.size === 0) {
          reject(new Error(`Downloaded file is empty: ${dest}`));
        } else {
          console.log(`Successfully downloaded ${dest} (${stats.size} bytes)`);
          resolve(true);
        }
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
};

async function run() {
  const publicDir = path.join(process.cwd(), 'public');
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir);
  }

  // Using placehold.co - very reliable for simple PNGs
  const icon192Url = 'https://placehold.co/192x192/4f46e5/ffffff/png?text=BS';
  const icon512Url = 'https://placehold.co/512x512/4f46e5/ffffff/png?text=BS';

  try {
    console.log('Downloading icon-192.png...');
    await download(icon192Url, path.join(publicDir, 'icon-192.png'));
    
    console.log('Downloading icon-512.png...');
    await download(icon512Url, path.join(publicDir, 'icon-512.png'));
    
    console.log('All icons updated successfully!');
  } catch (err) {
    console.error('Error updating icons:', err);
    process.exit(1);
  }
}

run();
