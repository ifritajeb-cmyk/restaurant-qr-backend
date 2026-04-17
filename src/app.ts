import './config/env'; // load + validate env vars first
import { createServer } from 'http';
import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import './config/db';             // trigger connection check on startup
import { initSocket } from './socket';
import routes from './routes';
import { errorHandler } from './middleware/error.middleware';

const app = express();

// ─── Core middleware ──────────────────────────────────────────────────────────

app.use(cors({
  origin: env.CLIENT_URL,
  credentials: true,
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Basic security headers (no helmet dependency needed)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

// Request logger (dev only)
if (env.NODE_ENV === 'development') {
  app.use((req, _res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
  });
}

// ─── Routes ───────────────────────────────────────────────────────────────────

app.use('/api', routes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler — must be last
app.use(errorHandler);

// ─── Start ────────────────────────────────────────────────────────────────────

const httpServer = createServer(app);
initSocket(httpServer);

httpServer.listen(env.PORT, () => {
  console.log(`✓ Server running on http://localhost:${env.PORT}`);
  console.log(`✓ Socket.io listening on ws://localhost:${env.PORT}`);
  console.log(`  Environment: ${env.NODE_ENV}`);
});

export default app;
