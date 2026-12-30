import http from 'http';
import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { Server as SocketIOServer } from 'socket.io';

import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import apiRoutes from './routes/index.js';
import { initSocket } from './sockets/socketHandler.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();
const server = http.createServer(app);

// Trust Render/Railway reverse proxy so rate-limiting sees real client IPs
app.set('trust proxy', 1);

// Render PORT configuration
const PORT = process.env.PORT || env.PORT || 5000;

const allowedOrigins = [
  env.CLIENT_URL ? env.CLIENT_URL.replace(/\/+$/, '') : '',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
].filter(Boolean);

// Socket.IO configuration
const io = new SocketIOServer(server, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
  },
});

initSocket(io);

// Security & middleware
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: 'cross-origin',
    },
  })
);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: true, limit: '4mb' }));

if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// General API rate limit
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api', limiter);

// Serve ONLY public uploads
app.use(
  '/uploads/public',
  express.static(path.join(env.UPLOADS_DIR, 'public'))
);

// Root health ping for Render/Railway uptime checks
app.get('/', (_req, res) => {
  res.json({ success: true, service: 'Rideconnect API', health: '/api/health' });
});

// API Routes
app.use('/api', apiRoutes);

// 404 & Error Handlers
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
async function bootstrap() {
  try {
    await connectDB();

    server.listen(PORT, '0.0.0.0', () => {
      console.log(`[Rideconnect API] Listening on port ${PORT}`);
      console.log(
        `[Rideconnect API] Maps mode: ${
          env.GOOGLE_MAPS_SERVER_API_KEY
            ? 'Google Directions API'
            : 'Built-in Corridor Network'
        }`
      );
      console.log(
        `[Rideconnect API] Payments mode: ${
          env.RAZORPAY_KEY_ID
            ? 'Razorpay Live/Test'
            : 'Transparent Demo Sandbox'
        }`
      );
    });
  } catch (err) {
    console.error('[Rideconnect API] Failed to start:', err.message);
    console.error(
      'Make sure MongoDB is running or configure MONGODB_URI in server/.env'
    );
    process.exit(1);
  }
}

bootstrap();
