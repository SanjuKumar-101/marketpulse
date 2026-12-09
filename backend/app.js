import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { config } from './config/env.js';
import connectDB from './config/db.js';
import routes from './routes/index.js';
import {
  globalErrorHandler,
  notFoundHandler,
  asyncHandler,
} from './middleware/errorHandler.js';
import AuditLog from './models/AuditLog.js';

const app = express();
const httpServer = createServer(app);

let io = null;

export const initSocket = () => {
  io = new Server(httpServer, {
    cors: {
      origin: config.socketCorsOrigin,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on('join', (userId) => {
      if (userId) {
        socket.join(`user:${userId}`);
        console.log(`User ${userId} joined room`);
      }
    });

    socket.on('joinCompany', (companyId) => {
      if (companyId) {
        socket.join(`company:${companyId}`);
      }
    });

    socket.on('leaveCompany', (companyId) => {
      if (companyId) {
        socket.leave(`company:${companyId}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = () => io;

app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(asyncHandler(async (req, res, next) => {
  const startTime = Date.now();
  res.on('finish', async () => {
    const responseTime = Date.now() - startTime;
    if (req.user) {
      await AuditLog.log({
        user: req.user._id,
        action: 'custom',
        resource: 'custom',
        description: `${req.method} ${req.originalUrl}`,
        metadata: {
          ipAddress: req.ip,
          userAgent: req.get('User-Agent'),
          endpoint: req.originalUrl,
          method: req.method,
          statusCode: res.statusCode,
          responseTime,
        },
        severity: res.statusCode >= 400 ? 'medium' : 'low',
      });
    }
  });
  next();
}));

app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'MarketPulse API is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'MarketPulse API v1',
    documentation: '/api/docs',
  });
});

app.use('/api/auth', routes.auth);
app.use('/api/companies', routes.companies);
app.use('/api/contacts', routes.contacts);
app.use('/api/activities', routes.activities);
app.use('/api/intent-scores', routes.intentScores);
app.use('/api/deals', routes.deals);
app.use('/api/campaigns', routes.campaigns);
app.use('/api/notifications', routes.notifications);
app.use('/api/users', routes.users);
app.use('/api/tasks', routes.tasks);
app.use('/api/integrations', routes.integrations);
app.use('/api/dashboard', routes.dashboard);

app.use(notFoundHandler);
app.use(globalErrorHandler);

export const startServer = async () => {
  await connectDB();
  initSocket();

  httpServer.listen(config.port, () => {
    console.log(`Server running on port ${config.port} in ${config.nodeEnv} mode`);
  });

  return httpServer;
};

export default app;