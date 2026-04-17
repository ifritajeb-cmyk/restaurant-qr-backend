import { Server, Socket } from 'socket.io';
import { Server as HttpServer } from 'http';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AuthPayload } from '../types';

let io: Server;

export function initSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_URL,
      credentials: true,
    },
    // Send heartbeat every 25s; disconnect if no pong within 60s
    pingInterval: 25_000,
    pingTimeout: 60_000,
  });

  // ── Auth middleware ──────────────────────────────────────────────────────────
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (token) {
      try {
        const payload = jwt.verify(token, env.JWT_SECRET) as AuthPayload;
        socket.data.user = payload;
      } catch {
        // Anonymous customer — allowed, just no user set
      }
    }
    next();
  });

  // ── Connection handler ───────────────────────────────────────────────────────
  io.on('connection', (socket: Socket) => {
    const user = socket.data.user as AuthPayload | undefined;

    if (user) {
      // Staff and admin join the shared staff room to receive all order events
      socket.join('staff');
      console.log(`[socket] ${user.role} connected: ${user.email}`);
    }

    // Customer tracks a specific order after placing it
    socket.on('track_order', (orderId: string) => {
      if (typeof orderId === 'string' && orderId.length > 0) {
        socket.join(`order_${orderId}`);
      }
    });

    socket.on('disconnect', (reason) => {
      if (user) {
        console.log(`[socket] ${user.role} disconnected (${reason}): ${user.email}`);
      }
    });
  });

  return io;
}

export function getIO(): Server {
  if (!io) throw new Error('Socket.io has not been initialized — call initSocket first');
  return io;
}

// ── Typed emit helpers ────────────────────────────────────────────────────────

/** Emit a new order to all staff/kitchen clients */
export function emitNewOrder(order: unknown) {
  getIO().to('staff').emit('new_order', order);
}

/** Notify staff + the specific customer tracking this order */
export function emitOrderUpdated(orderId: string, status: string) {
  getIO().to('staff').emit('order_updated', { id: orderId, status });
  getIO().to(`order_${orderId}`).emit('status_changed', { status });
}
