/**
 * Upload files to AlienDrive
 *
 * Usage:
 *   node examples/upload.js photo.jpg
 *   node examples/upload.js photo.jpg "Photos/vacation/photo.jpg"
 */

const { AlienDrive } = require('aliendrive-sdk');
const fs = require('fs');
const path = require('path');

const drive = new AlienDrive({
    endpoint: process.env.ALIENDRIVE_ENDPOINT || 'https://drive.moltenalien.com',
    apiKey: process.env.ALIENDRIVE_API_KEY,
});

async function main() {
    const localPath = process.argv[2];
    const remotePath = process.argv[3];

    if (!localPath) {
        console.log('Usage: node examples/upload.js <file> [remote-path]');
        console.log('  node examples/upload.js photo.jpg');
        console.log('  node examples/upload.js photo.jpg "Photos/vacation/photo.jpg"');
        process.exit(1);
    }

    if (!fs.existsSync(localPath)) {
        console.error(`File not found: ${localPath}`);
        process.exit(1);
    }

    const key = remotePath || path.basename(localPath);
    const stats = fs.statSync(localPath);

    console.log(`Uploading ${localPath} (${(stats.size / 1024).toFixed(1)} KB) → ${key}`);

    const result = await drive.uploadFile(localPath, key);
    console.log(`Done! ETag: ${result.ETag}`);
}

main().catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
});
