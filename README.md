# AlienDrive SDK Examples

Example Node.js applications using the [aliendrive-sdk](https://www.npmjs.com/package/aliendrive-sdk).

## Setup

```bash
npm install
export ALIENDRIVE_API_KEY=mcd_your_api_key_here
```

Get an API key at [drive.moltenalien.com/settings](https://drive.moltenalien.com/settings).

## Examples

### Quick Start

```bash
npm start
```

Runs a complete demo: upload, list, download, overwrite, delete.

### Upload a File

```bash
node examples/upload.js photo.jpg
node examples/upload.js photo.jpg "Photos/vacation/photo.jpg"
```

### Download a File

```bash
node examples/download.js "Photos/photo.jpg"
node examples/download.js "Photos/photo.jpg" ./local-photo.jpg
```

### List Files

```bash
node examples/list.js                        # list root
node examples/list.js "Documents/"           # list folder
node examples/list.js "Documents/" --recursive  # list all nested
```

### Backup a Folder

```bash
node examples/backup-folder.js ./my-project
node examples/backup-folder.js ./my-project "backups/2026-03-26"
```

Uploads all files (skips `.git`, `node_modules`, `.env`).

### Sync a Folder

```bash
node examples/sync.js ./my-project "sync/my-project"
```

Only uploads new or changed files (compares by size).

## SDK Usage

```javascript
const { AlienDrive } = require('aliendrive-sdk');

const drive = new AlienDrive({
    endpoint: 'https://drive.moltenalien.com',
    apiKey: process.env.ALIENDRIVE_API_KEY,
});

// S3-like API
await drive.putObject({ Key: 'file.txt', Body: Buffer.from('hello') });
await drive.getObject({ Key: 'file.txt' });
await drive.listObjects({ Prefix: 'folder/' });
await drive.deleteObject({ Key: 'file.txt' });
await drive.headObject({ Key: 'file.txt' });

// Convenience
await drive.uploadFile('./local.jpg', 'remote/path.jpg');
await drive.downloadFile('remote/path.jpg', './local.jpg');
```

## API Docs

[drive.moltenalien.com/api-docs](https://drive.moltenalien.com/api-docs)

## License

MIT
