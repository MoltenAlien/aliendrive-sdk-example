/**
 * List files and folders in AlienDrive
 *
 * Usage:
 *   node examples/list.js
 *   node examples/list.js "Documents/"
 *   node examples/list.js "Photos/" --recursive
 */

const { AlienDrive } = require('aliendrive-sdk');

const drive = new AlienDrive({
    endpoint: process.env.ALIENDRIVE_ENDPOINT || 'https://drive.moltenalien.com',
    apiKey: process.env.ALIENDRIVE_API_KEY,
});

function formatSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

async function listRecursive(prefix, indent = '') {
    const result = await drive.listObjects({ Prefix: prefix });

    for (const folder of result.CommonPrefixes) {
        console.log(`${indent}[folder] ${folder.Prefix}`);
        await listRecursive(folder.Prefix, indent + '  ');
    }

    for (const file of result.Contents) {
        const date = new Date(file.LastModified).toLocaleDateString();
        console.log(`${indent}${file.Key}  ${formatSize(file.Size)}  ${date}`);
    }
}

async function main() {
    const prefix = process.argv[2] || '';
    const recursive = process.argv.includes('--recursive') || process.argv.includes('-r');

    console.log(`Listing: ${prefix || '(root)'}\n`);

    if (recursive) {
        await listRecursive(prefix);
    } else {
        const result = await drive.listObjects({ Prefix: prefix });

        if (result.CommonPrefixes.length === 0 && result.Contents.length === 0) {
            console.log('  (empty)');
            return;
        }

        for (const folder of result.CommonPrefixes) {
            console.log(`  [folder]  ${folder.Prefix}`);
        }

        for (const file of result.Contents) {
            const date = new Date(file.LastModified).toLocaleDateString();
            console.log(`  ${formatSize(file.Size).padEnd(10)} ${date.padEnd(12)} ${file.Key}`);
        }

        console.log(`\n${result.KeyCount} items`);
    }
}

main().catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
});
