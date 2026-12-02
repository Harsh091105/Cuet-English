import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';

import authRoutes from './routes/auth.js';
import dashboardRoutes from './routes/dashboard.js';
import chapterRoutes from './routes/chapters.js';
import vocabularyRoutes from './routes/vocabulary.js';
import rcRoutes from './routes/rc.js';
import pyqRoutes from './routes/pyqs.js';
import testRoutes from './routes/tests.js';
import mistakeRoutes from './routes/mistakes.js';
import analyticsRoutes from './routes/analytics.js';
import studyPlanRoutes from './routes/studyPlan.js';
import tutorRoutes from './routes/tutor.js';
import adminRoutes from './routes/admin.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    })
  );
  app.use(compression({ threshold: 1024 }));
  app.use(express.json({ limit: '15mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      scope: 'CUET UG ENGLISH ONLY',
      policy: 'STRICT_OFFICIAL_PYQ_ONLY',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/chapters', chapterRoutes);
  app.use('/api/vocabulary', vocabularyRoutes);
  app.use('/api/rc', rcRoutes);
  app.use('/api/pyqs', pyqRoutes);
  app.use('/api/tests', testRoutes);
  app.use('/api/mistakes', mistakeRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/study-plan', studyPlanRoutes);
  app.use('/api/tutor', tutorRoutes);
  app.use('/api/admin', adminRoutes);

  // Serve built client static files in production if client/dist exists (handles both src/ and dist/src/)
  const clientDistPath = [
    path.resolve(__dirname, '../../client/dist'),
    path.resolve(__dirname, '../../../client/dist'),
  ].find((p) => fs.existsSync(p));
  if (clientDistPath) {
    app.use(
      express.static(clientDistPath, {
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get(/^\/(?!api).*/, (_req, res) => {
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  return app;
}
