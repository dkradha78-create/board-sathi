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
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve(true);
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

  // Using ui-avatars to generate a "BS" logo with the app's theme color (#4f46e5)
  const baseUrl = 'https://ui-avatars.com/api/?name=BS&background=4f46e5&color=fff&bold=true&format=png';

  console.log('Generating icon-192.png...');
  await download(`${baseUrl}&size=192`, path.join(publicDir, 'icon-192.png'));
  
  console.log('Generating icon-512.png...');
  await download(`${baseUrl}&size=512`, path.join(publicDir, 'icon-512.png'));
  
  console.log('Icons generated successfully!');
}

run().catch(console.error);
