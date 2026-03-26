/**
 * AlienDrive SDK — Complete Example
 *
 * Run: node index.js
 *
 * Set your API key:
 *   export ALIENDRIVE_API_KEY=mcd_your_key_here
 */

const { AlienDrive } = require('aliendrive-sdk');

const drive = new AlienDrive({
    endpoint: process.env.ALIENDRIVE_ENDPOINT || 'https://drive.moltenalien.com',
    apiKey: process.env.ALIENDRIVE_API_KEY,
});

async function main() {
    if (!process.env.ALIENDRIVE_API_KEY) {
        console.error('Set ALIENDRIVE_API_KEY environment variable first.');
        console.error('  export ALIENDRIVE_API_KEY=mcd_your_key_here');
        process.exit(1);
    }

    console.log('=== AlienDrive SDK Example ===\n');

    // 1. Upload a text file
    console.log('1. Uploading text file...');
    const uploaded = await drive.putObject({
        Key: 'examples/hello.txt',
        Body: Buffer.from('Hello from AlienDrive SDK!'),
        ContentType: 'text/plain',
    });
    console.log(`   Uploaded: ${uploaded.Key} (ETag: ${uploaded.ETag})\n`);

    // 2. Upload a JSON file (folders auto-created)
    console.log('2. Uploading JSON file...');
    const data = { name: 'AlienDrive', version: '1.0.0', features: ['S3-like API', 'Auto folders', 'CDN'] };
    await drive.putObject({
        Key: 'examples/config/app.json',
        Body: Buffer.from(JSON.stringify(data, null, 2)),
        ContentType: 'application/json',
    });
    console.log('   Uploaded: examples/config/app.json\n');

    // 3. List files at root
    console.log('3. Listing root...');
    const root = await drive.listObjects();
    console.log(`   ${root.Contents.length} files, ${root.CommonPrefixes.length} folders`);
    root.CommonPrefixes.forEach(f => console.log(`     [folder] ${f.Prefix}`));
    root.Contents.forEach(f => console.log(`     [file]   ${f.Key} (${f.Size} bytes)`));
    console.log();

    // 4. List files in examples/
    console.log('4. Listing examples/ prefix...');
    const examples = await drive.listObjects({ Prefix: 'examples/' });
    examples.Contents.forEach(f => console.log(`     ${f.Key} — ${f.Size} bytes`));
    examples.CommonPrefixes.forEach(f => console.log(`     ${f.Prefix}`));
    console.log();

    // 5. Get file metadata
    console.log('5. Getting metadata...');
    const meta = await drive.headObject({ Key: 'examples/hello.txt' });
    console.log(`   Type: ${meta.ContentType}, Size: ${meta.ContentLength} bytes\n`);

    // 6. Download the file
    console.log('6. Downloading...');
    const file = await drive.getObject({ Key: 'examples/hello.txt' });
    console.log(`   Content: "${file.Body.toString()}"\n`);

    // 7. Overwrite the file
    console.log('7. Overwriting...');
    await drive.putObject({
        Key: 'examples/hello.txt',
        Body: Buffer.from('Updated content!'),
        ContentType: 'text/plain',
    });
    const updated = await drive.getObject({ Key: 'examples/hello.txt' });
    console.log(`   New content: "${updated.Body.toString()}"\n`);

    // 8. Delete files
    console.log('8. Cleaning up...');
    await drive.deleteObject({ Key: 'examples/hello.txt' });
    await drive.deleteObject({ Key: 'examples/config/app.json' });
    console.log('   Deleted test files.\n');

    console.log('=== Done ===');
}

main().catch(err => {
    console.error('Error:', err.message);
    process.exit(1);
});
