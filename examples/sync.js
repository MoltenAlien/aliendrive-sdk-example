/**
 * Sync a local folder with AlienDrive (upload only new/changed files)
 *
 * Usage:
 *   node examples/sync.js ./my-folder "sync/my-folder"
 */

const { AlienDrive } = require('aliendrive-sdk');
const fs = require('fs');
const path = require('path');

const drive = new AlienDrive({
    endpoint: process.env.ALIENDRIVE_ENDPOINT || 'https://drive.moltenalien.com',
    apiKey: process.env.ALIENDRIVE_API_KEY,
});

const IGNORE = ['.git', 'node_modules', '.DS_Store', '.env'];

function getLocalFiles(dir, base = '') {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const files = [];

    for (const entry of entries) {
        if (IGNORE.includes(entry.name)) continue;
        const fullPath = path.join(dir, entry.name);
        const remotePath = base ? `${base}/${entry.name}` : entry.name;

        if (entry.isDirectory()) {
            files.push(...getLocalFiles(fullPath, remotePath));
        } else {
            const stats = fs.statSync(fullPath);
            files.push({ localPath: fullPath, remotePath, size: stats.size, mtime: stats.mtimeMs });
        }
    }
    return files;
}

async function getRemoteFiles(prefix) {
    const result = await drive.listObjects({ Prefix: prefix, MaxKeys: 1000 });
    const map = new Map();
    for (const item of result.Contents) {
        map.set(item.Key, { size: item.Size, lastModified: new Date(item.LastModified).getTime() });
    }
    // Recurse into subfolders
    for (const folder of result.CommonPrefixes) {
        const sub = await getRemoteFiles(folder.Prefix);
        for (const [key, val] of sub) {
            map.set(key, val);
        }
    }
    return map;
}

async function main() {
    const localDir = process.argv[2];
    const remotePrefix = process.argv[3];

    if (!localDir || !remotePrefix) {
        console.log('Usage: node examples/sync.js <local-folder> <remote-prefix>');
        console.log('  node examples/sync.js ./my-project "sync/my-project"');
        process.exit(1);
    }

    if (!fs.existsSync(localDir)) {
        console.error(`Folder not found: ${localDir}`);
        process.exit(1);
    }

    console.log(`Syncing ${localDir} → ${remotePrefix}/\n`);

    // Get local and remote file lists
    const localFiles = getLocalFiles(localDir);
    console.log(`Local: ${localFiles.length} files`);

    const remoteFiles = await getRemoteFiles(remotePrefix + '/');
    console.log(`Remote: ${remoteFiles.size} files\n`);

    // Find files to upload (new or different size)
    const toUpload = localFiles.filter(f => {
        const key = `${remotePrefix}/${f.remotePath}`;
        const remote = remoteFiles.get(key);
        if (!remote) return true; // new file
        if (remote.size !== f.size) return true; // size changed
        return false;
    });

    if (toUpload.length === 0) {
        console.log('Everything is in sync!');
        return;
    }

    console.log(`${toUpload.length} files to upload:\n`);

    let uploaded = 0;
    for (const file of toUpload) {
        const key = `${remotePrefix}/${file.remotePath}`;
        process.stdout.write(`  [${++uploaded}/${toUpload.length}] ${key}...`);
        try {
            await drive.uploadFile(file.localPath, key);
            console.log(' OK');
        } catch (err) {
            console.log(` FAILED: ${err.message}`);
        }
    }

    console.log(`\nSync complete! ${uploaded} files uploaded.`);
}

main().catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
});
