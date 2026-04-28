import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import routes from './routes';
import { errorHandler } from './middleware/errorHandler';

const app = express();

// ============ MIDDLEWARE ============
app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? ['https://tirtanexa.vercel.app'] // Update with actual domain
    : '*',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ============ ROOT ROUTE ============
app.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'Welcome to Tirtanexa API 🚀',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// ============ HEALTH CHECK ============
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    message: 'Tirtanexa API is running 🚀',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// ============ API ROUTES ============
app.use('/api', routes);

// ============ 404 HANDLER ============
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint tidak ditemukan.',
  });
});

// ============ ERROR HANDLER ============
app.use(errorHandler);

export default app;
