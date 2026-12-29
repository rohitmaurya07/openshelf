import express from 'express';
import mongoose from 'mongoose';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { sanitizeRequest } from './middleware/sanitize.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import appRoutes from './routes/appRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import collectionRoutes from './routes/collectionRoutes.js';
import submissionRoutes from './routes/submissionRoutes.js';
import communityRoutes from './routes/communityRoutes.js';
import userRoutes from './routes/userRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { Application } from './models/Application.js';
import { Category } from './models/Category.js';
import { Collection } from './models/Collection.js';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = new Set(
    [env.clientUrl, env.adminUrl]
      .flatMap((val) => String(val || '').split(','))
      .map((origin) => origin.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/+$/, '');
        if (allowedOrigins.has(normalized)) return callback(null, true);
        return callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  app.use(sanitizeRequest);

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', apiLimiter);

  const healthHandler = (_req, res) => {
    const dbConnected = mongoose.connection.readyState === 1;
    res.status(dbConnected ? 200 : 503).json({
      success: dbConnected,
      status: dbConnected ? 'ok' : 'degraded',
      service: 'openshelf-api',
      database: dbConnected ? 'connected' : 'disconnected',
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  };

  app.get('/health', healthHandler);
  app.get('/api/health', healthHandler);

  app.use('/api/auth', authRoutes);
  app.use('/api/apps', appRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/collections', collectionRoutes);
  app.use('/api/submissions', submissionRoutes);
  app.use('/api', communityRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/admin', adminRoutes);

  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${env.clientUrl}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', async (_req, res, next) => {
    try {
      const [apps, categories, collections] = await Promise.all([
        Application.find({ published: true }).select('slug updatedAt').lean(),
        Category.find().select('slug updatedAt').lean(),
        Collection.find({ visibility: 'public' }).select('slug updatedAt').lean(),
      ]);

      const urls = [
        { loc: `${env.clientUrl}/`, priority: '1.0' },
        { loc: `${env.clientUrl}/discover`, priority: '0.9' },
        { loc: `${env.clientUrl}/open-source`, priority: '0.9' },
        { loc: `${env.clientUrl}/hidden-gems`, priority: '0.9' },
        ...categories.map((c) => ({
          loc: `${env.clientUrl}/category/${c.slug}`,
          lastmod: c.updatedAt?.toISOString(),
          priority: '0.8',
        })),
        ...apps.map((a) => ({
          loc: `${env.clientUrl}/app/${a.slug}`,
          lastmod: a.updatedAt?.toISOString(),
          priority: '0.8',
        })),
        ...collections.map((c) => ({
          loc: `${env.clientUrl}/collection/${c.slug}`,
          lastmod: c.updatedAt?.toISOString(),
          priority: '0.7',
        })),
      ];

      const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urls.map(
          (u) =>
            `<url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}<priority>${u.priority}</priority></url>`
        ),
        '</urlset>',
      ].join('');

      res.type('application/xml').send(xml);
    } catch (err) {
      next(err);
    }
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
