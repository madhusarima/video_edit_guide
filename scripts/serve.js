#!/usr/bin/env node
/* Tiny static file server for local testing. Usage: node scripts/serve.js [port] */
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };

function create() {
  return http.createServer(function (req, res) {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/') p = '/index.html';
    const file = path.normalize(path.join(root, p));
    if (file.indexOf(root) !== 0 || /(^|[\\/])(\.git|node_modules|tests|scripts)([\\/]|$)/.test(path.relative(root, file))) { res.writeHead(404); return res.end('Not found'); }
    fs.readFile(file, function (err, data) {
      if (err) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(data);
    });
  });
}
module.exports = create;
if (require.main === module) {
  const port = Number(process.argv[2]) || 8080;
  create().listen(port, function () { console.log('Abhyasa Video Editing Guide on http://localhost:' + port); });
}
