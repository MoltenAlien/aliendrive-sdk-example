/**
 * Backup a local folder to AlienDrive
 *
 * Usage:
 *   node examples/backup-folder.js ./my-project
 *   node examples/backup-folder.js ./my-project "backups/my-project"
 */

const { AlienDrive } = require('aliendrive-sdk');
const fs = require('fs');
const path = require('path');

const drive = new AlienDrive({
    endpoint: process.env.ALIENDRIVE_ENDPOINT || 'https://drive.moltenalien.com',
    apiKey: process.env.ALIENDRIVE_API_KEY,
});

const IGNORE = ['.git', 'node_modules', '.DS_Store', '.env', 'dist', '.next'];

function getFiles(dir, base = '') {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const files = [];

    for (const entry of entries) {
        if (IGNORE.includes(entry.name)) continue;

        const fullPath = path.join(dir, entry.name);
        const remotePath = base ? `${base}/${entry.name}` : entry.name;

        if (entry.isDirectory()) {
            files.push(...getFiles(fullPath, remotePath));
        } else {
            files.push({ localPath: fullPath, remotePath });
        }
    }

    return files;
}

async function main() {
    const localDir = process.argv[2];
    const remotePrefix = process.argv[3] || path.basename(path.resolve(localDir));

    if (!localDir || !fs.existsSync(localDir)) {
        console.log('Usage: node examples/backup-folder.js <local-folder> [remote-prefix]');
        process.exit(1);
    }

    const files = getFiles(localDir);
    console.log(`Backing up ${files.length} files from ${localDir} → ${remotePrefix}/\n`);

    let uploaded = 0;
    let totalSize = 0;

    for (const file of files) {
        const key = `${remotePrefix}/${file.remotePath}`;
        const stats = fs.statSync(file.localPath);
        totalSize += stats.size;

        process.stdout.write(`  [${++uploaded}/${files.length}] ${key} (${(stats.size / 1024).toFixed(1)} KB)...`);

        try {
            await drive.uploadFile(file.localPath, key);
            console.log(' OK');
        } catch (err) {
            console.log(` FAILED: ${err.message}`);
        }
    }

    console.log(`\nDone! ${uploaded} files, ${(totalSize / (1024 * 1024)).toFixed(2)} MB total`);
}

main().catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
});
