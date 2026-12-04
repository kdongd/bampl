const http = require('node:http');
const { getDefaultConfig } = require('expo/metro-config');

// 개발 중에는 앱이 개발 서버 주소 하나로만 요청하고, /api 요청은 여기서 백엔드(8187)로 넘긴다.
// 폰에서 맥 IP만 알면 되고, 웹에서도 다른 포트 호출(CORS) 설정이 필요 없다.
const API_PORT = 8187;

const config = getDefaultConfig(__dirname);
const enhance = config.server.enhanceMiddleware;

config.server.enhanceMiddleware = (middleware, server) => {
  const next = enhance ? enhance(middleware, server) : middleware;
  return (req, res, done) => {
    if (!req.url.startsWith('/api/')) return next(req, res, done);

    const upstream = http.request(
      {
        hostname: '127.0.0.1',
        port: API_PORT,
        path: req.url,
        method: req.method,
        headers: { ...req.headers, host: `127.0.0.1:${API_PORT}` },
      },
      (response) => {
        res.writeHead(response.statusCode, response.headers);
        response.pipe(res);
      },
    );
    upstream.on('error', () => {
      if (!res.headersSent) res.writeHead(502);
      res.end();
    });
    req.pipe(upstream);
  };
};

module.exports = config;
