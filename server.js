// Локальный dev-сервер для Healthy Station
// Запуск: node server.js
// Открыть: http://localhost:3000

const http = require('http');
const fs   = require('fs');
const path = require('path');

// --- Загрузка .env ---
try {
  const env = fs.readFileSync(path.join(__dirname, '.env'), 'utf8');
  env.split('\n').forEach(line => {
    const [key, ...rest] = line.split('=');
    if (key && rest.length) process.env[key.trim()] = rest.join('=').trim();
  });
} catch (_) {}

// --- Импорт обработчика заявок ---
const orderHandler = require('./api/order');

const PORT = 3000;

const server = http.createServer(async (req, res) => {
  // POST /api/order — обработка формы
  if (req.method === 'POST' && req.url === '/api/order') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try { req.body = JSON.parse(body); } catch (_) { req.body = {}; }

      // Добавляем Express-совместимые методы к res
      res.status = (code) => { res.statusCode = code; return res; };
      res.json   = (data) => {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(data));
      };

      await orderHandler(req, res);
    });
    return;
  }

  // GET / — отдаём index.html
  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    const html = fs.readFileSync(path.join(__dirname, 'index.html'));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, () => {
  console.log(`\n✅ Healthy Station запущен!`);
  console.log(`   Открой в браузере: http://localhost:${PORT}\n`);
});

