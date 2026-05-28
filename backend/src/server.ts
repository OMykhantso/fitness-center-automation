import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { Anthropic } from '@anthropic-ai/sdk';

// Routes
import authRoutes from './routes/auth';
import userRoutes from './routes/user';
import classRoutes from './routes/class';
import bookingRoutes from './routes/booking';
import attendanceRoutes from './routes/attendance';
import aiRoutes from './routes/ai';
import weightRoutes from './routes/weight';
import gymCheckInRoutes from './routes/gymCheckIn';
import nutritionRoutes from './routes/nutrition';
import trainerRoutes from './routes/trainer';
import dashboardRoutes from './routes/dashboard';

// Middleware
import { errorHandler } from './middleware/errorHandler';

dotenv.config();

const app: Express = express();
const PORT = parseInt(process.env.PORT || '3000', 10);
const NODE_ENV = process.env.NODE_ENV || 'development';
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:5174,http://localhost:8081,http://172.20.10.2:8081';
const allowedOrigins = CORS_ORIGIN.split(',').map((origin) => origin.trim());

// Prisma Client
export const prisma = new PrismaClient();

// Anthropic Client
export const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Middleware
app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin || origin === 'null' || allowedOrigins.includes(origin) || origin?.includes('192.168') || origin?.includes('172.20') || origin?.includes('localhost') || origin?.includes('127.0.0.1')) {
      return callback(null, true);
    }
    console.warn(`[CORS] Blocked origin: ${origin}`);
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  optionsSuccessStatus: 200
}));

// Debug middleware to log requests
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} - Origin: ${req.get('origin') || 'none'}, Host: ${req.get('host')}`);
  next();
});
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Connect to database
(async () => {
  try {
    await prisma.$connect();
    console.log('✅ Prisma connected to database');
  } catch (e) {
    console.error('⚠️ Prisma connection error (continuing without DB):', e);
    console.warn('⚠️ Endpoints that require database access may be unavailable until DB is running.');
  }
})();

// Health check
app.get('/health', (_req, res) => res.json({ ok: true, timestamp: new Date() }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/weights', weightRoutes);
app.use('/api/gym-check-ins', gymCheckInRoutes);
app.use('/api/nutrition', nutritionRoutes);
app.use('/api/trainer', trainerRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Error handling
app.use(errorHandler);

// Start server - listen on all interfaces (0.0.0.0) to allow mobile device connections
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
  console.log(`📱 Mobile access: http://172.20.10.2:${PORT}`);
  console.log(`💻 Local access: http://localhost:${PORT}`);
  console.log(`📀 Environment: ${NODE_ENV}`);
  console.log(`🔒 CORS enabled for: ${CORS_ORIGIN}`);
});

// ─── Auto-checkout: close sessions older than 3 hours ─────────────────────
const AUTO_CHECKOUT_INTERVAL_MS = 15 * 60 * 1000; // every 15 minutes
const AUTO_CHECKOUT_AFTER_HOURS = 3;

setInterval(async () => {
  try {
    const cutoff = new Date(Date.now() - AUTO_CHECKOUT_AFTER_HOURS * 60 * 60 * 1000);
    const result = await prisma.gymCheckIn.updateMany({
      where: {
        checkOutTime: null,
        checkInTime: { lt: cutoff },
      },
      data: {
        checkOutTime: new Date(),
        duration: AUTO_CHECKOUT_AFTER_HOURS * 60,
      },
    });
    if (result.count > 0) {
      console.log(`🔄 Auto-checkout: closed ${result.count} session(s) after ${AUTO_CHECKOUT_AFTER_HOURS}h`);
    }
  } catch (e: any) {
    console.error('Auto-checkout error:', e.message);
  }
}, AUTO_CHECKOUT_INTERVAL_MS);

console.log(`⏱️  Auto-checkout enabled (after ${AUTO_CHECKOUT_AFTER_HOURS}h, checked every 15 min)`);

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');
  server.close(async () => {
    await prisma.$disconnect();
    console.log('Server and database connection closed');
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully...');
  server.close(async () => {
    await prisma.$disconnect();
    console.log('Server and database connection closed');
    process.exit(0);
  });
});

export default app;
