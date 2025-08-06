import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HTTPServer } from 'http';
import jwt from 'jsonwebtoken';
import { uploadProgressService, UploadProgress } from './uploadProgressService.js';

export interface AuthenticatedSocket extends Socket {
  userId?: string;
}

class WebSocketService {
  private io: SocketIOServer | null = null;

  initialize(server: HTTPServer): void {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:5173',
        methods: ['GET', 'POST'],
        credentials: true,
      },
    });

    // Authentication middleware
    this.io.use((socket: any, next) => {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
        socket.userId = decoded.id;
        next();
      } catch (error) {
        next(new Error('Authentication error: Invalid token'));
      }
    });

    // Connection handling
    this.io.on('connection', (socket: any) => {
      console.log(`User ${socket.userId} connected to WebSocket`);

      // Join user-specific room
      socket.join(`user:${socket.userId}`);

      // Send current upload progress for this user
      const userUploads = uploadProgressService.getUserUploads(socket.userId);
      socket.emit('upload-progress-list', userUploads);

      // Handle disconnect
      socket.on('disconnect', () => {
        console.log(`User ${socket.userId} disconnected from WebSocket`);
      });
    });

    // Listen to upload progress events
    uploadProgressService.on('progress', (progress: UploadProgress) => {
      this.emitToUser(progress.userId, 'upload-progress', progress);
    });

    console.log('✅ WebSocket service initialized');
  }

  emitToUser(userId: string, event: string, data: any): void {
    if (this.io) {
      this.io.to(`user:${userId}`).emit(event, data);
    }
  }

  emitToAll(event: string, data: any): void {
    if (this.io) {
      this.io.emit(event, data);
    }
  }

  getConnectedUsers(): number {
    return this.io ? this.io.sockets.sockets.size : 0;
  }
}

export const webSocketService = new WebSocketService();