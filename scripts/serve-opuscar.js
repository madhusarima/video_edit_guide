#!/usr/bin/env node
/* Static server for the lemo-opuscar/ clone. Serves folder index.html files and supports
   HTTP Range requests so the .mp4 films can play and seek. Usage: node scripts/serve-opuscar.js [port] */
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', 'lemo-opuscar');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4' };

http.createServer(function (req, res) {
  let p = decodeURIComponent(req.url.split('?')[0]);
  let file = path.normalize(path.join(root, p));
  if (file.indexOf(root) !== 0) { res.writeHead(403); return res.end('Forbidden'); }
  fs.stat(file, function (err, st) {
    if (!err && st.isDirectory()) {
      if (!p.endsWith('/')) { res.writeHead(301, { Location: p + '/' }); return res.end(); }
      file = path.join(file, 'index.html');
    }
    fs.stat(file, function (err2, st2) {
      if (err2) { res.writeHead(404); return res.end('Not found'); }
      const type = types[path.extname(file)] || 'application/octet-stream';
      const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
      if (m) {
        const start = m[1] ? Number(m[1]) : st2.size - Number(m[2]);
        const end = m[1] && m[2] ? Number(m[2]) : st2.size - 1;
        res.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': 'bytes ' + start + '-' + end + '/' + st2.size, 'Content-Length': end - start + 1 });
        return fs.createReadStream(file, { start, end }).pipe(res);
      }
      res.writeHead(200, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': st2.size });
      fs.createReadStream(file).pipe(res);
    });
  });
}).listen(Number(process.argv[2]) || 8090, function () { console.log('Lemo-Opuscar on http://localhost:' + (process.argv[2] || 8090)); });
