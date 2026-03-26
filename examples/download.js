/**
 * Download files from AlienDrive
 *
 * Usage:
 *   node examples/download.js "Photos/photo.jpg"
 *   node examples/download.js "Photos/photo.jpg" ./local-photo.jpg
 */

const { AlienDrive } = require('aliendrive-sdk');
const path = require('path');

const drive = new AlienDrive({
    endpoint: process.env.ALIENDRIVE_ENDPOINT || 'https://drive.moltenalien.com',
    apiKey: process.env.ALIENDRIVE_API_KEY,
});

async function main() {
    const remotePath = process.argv[2];
    const localPath = process.argv[3] || path.basename(remotePath);

    if (!remotePath) {
        console.log('Usage: node examples/download.js <remote-key> [local-path]');
        process.exit(1);
    }

    console.log(`Downloading ${remotePath} → ${localPath}`);

    const result = await drive.downloadFile(remotePath, localPath);
    console.log(`Done! ${(result.size / 1024).toFixed(1)} KB saved to ${result.path}`);
}

main().catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
});
