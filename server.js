/**
 * AlienDrive SDK — Local Demo Server
 *
 * Run: node server.js
 * Open: http://localhost:4000
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { AlienDrive } = require('aliendrive-sdk');

const PORT = 4000;
const API_KEY = process.env.ALIENDRIVE_API_KEY || 'mcd_56cfbeafdc80924eac99b3c068d3514f03744f424c6afdbafd72c2eff929cc9e';

const drive = new AlienDrive({
    endpoint: process.env.ALIENDRIVE_ENDPOINT || 'https://drive.moltenalien.com',
    apiKey: API_KEY,
});

const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${PORT}`);

    // Serve HTML
    if (url.pathname === '/') {
        const html = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf-8');
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(html);
        return;
    }

    // API: List objects
    if (url.pathname === '/api/list') {
        try {
            const prefix = url.searchParams.get('prefix') || '';
            const data = await drive.listObjects({ Prefix: prefix });
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(data));
        } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: err.message }));
        }
        return;
    }

    // API: Head object
    if (url.pathname === '/api/head') {
        try {
            const key = url.searchParams.get('key');
            const data = await drive.headObject({ Key: key });
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(data));
        } catch (err) {
            res.writeHead(404, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: err.message }));
        }
        return;
    }

    // API: Download
    if (url.pathname === '/api/download') {
        try {
            const key = url.searchParams.get('key');
            const data = await drive.getObject({ Key: key });
            const filename = path.basename(key);
            res.writeHead(200, {
                'Content-Type': data.ContentType,
                'Content-Disposition': `attachment; filename="${filename}"`,
                'Content-Length': data.ContentLength,
            });
            res.end(data.Body);
        } catch (err) {
            res.writeHead(404, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: err.message }));
        }
        return;
    }

    // API: Delete
    if (url.pathname === '/api/delete') {
        try {
            const key = url.searchParams.get('key');
            await drive.deleteObject({ Key: key });
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: true }));
        } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: err.message }));
        }
        return;
    }

    // API: Put (for creating folders)
    if (url.pathname === '/api/put') {
        try {
            const key = url.searchParams.get('key');
            await drive.putObject({ Key: key, Body: Buffer.from(''), ContentType: 'text/plain' });
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: true }));
        } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: err.message }));
        }
        return;
    }

    // API: Upload (multipart)
    if (url.pathname === '/api/upload' && req.method === 'POST') {
        try {
            const chunks = [];
            for await (const chunk of req) chunks.push(chunk);
            const body = Buffer.concat(chunks);

            const contentType = req.headers['content-type'] || '';
            const boundary = contentType.split('boundary=')[1];

            if (!boundary) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Missing boundary' }));
                return;
            }

            // Parse multipart
            const boundaryBuffer = Buffer.from('--' + boundary);
            const parts = [];
            let start = 0;

            while (true) {
                const idx = body.indexOf(boundaryBuffer, start);
                if (idx === -1) break;
                if (start > 0) {
                    parts.push(body.subarray(start, idx - 2)); // -2 for \r\n before boundary
                }
                start = idx + boundaryBuffer.length + 2; // +2 for \r\n after boundary
            }

            let fileBuffer = null;
            let fileName = '';
            let fileMime = 'application/octet-stream';
            let prefix = '';

            for (const part of parts) {
                const headerEnd = part.indexOf('\r\n\r\n');
                if (headerEnd === -1) continue;
                const headers = part.subarray(0, headerEnd).toString();
                const content = part.subarray(headerEnd + 4);

                if (headers.includes('name="file"')) {
                    const match = headers.match(/filename="([^"]+)"/);
                    if (match) fileName = match[1];
                    const mimeMatch = headers.match(/Content-Type:\s*(\S+)/i);
                    if (mimeMatch) fileMime = mimeMatch[1].trim();
                    fileBuffer = content;
                } else if (headers.includes('name="prefix"')) {
                    prefix = content.toString().trim();
                }
            }

            if (!fileBuffer || !fileName) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'No file found' }));
                return;
            }

            const key = prefix ? `${prefix.replace(/\/$/, '')}/${fileName}` : fileName;
            let result;

            // Use direct-to-B2 upload for files > 5MB, S3 API for smaller
            if (fileBuffer.length > 5 * 1024 * 1024) {
                result = await drive.directUpload({
                    fileName,
                    body: fileBuffer,
                    contentType: fileMime,
                });
            } else {
                result = await drive.putObject({ Key: key, Body: fileBuffer, ContentType: fileMime });
            }

            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ...result, name: fileName, size: fileBuffer.length }));
        } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: err.message }));
        }
        return;
    }

    // API: Usage
    if (url.pathname === '/api/usage') {
        try {
            const r = await fetch(`${drive.endpoint}/api/v1/usage`, {
                headers: { 'Authorization': `Bearer ${API_KEY}` },
            });
            const data = await r.json();
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(data));
        } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: err.message }));
        }
        return;
    }

    res.writeHead(404);
    res.end('Not found');
});

server.listen(PORT, () => {
    console.log(`\n  AlienDrive SDK Demo running at:\n`);
    console.log(`  http://localhost:${PORT}\n`);
});
