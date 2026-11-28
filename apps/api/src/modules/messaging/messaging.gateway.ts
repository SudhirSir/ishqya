import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

interface AuthenticatedSocket extends Socket {
  data: {
    userId?: string;
  };
}

@WebSocketGateway({
  namespace: '/chat',
  cors: {
    origin: true,
    credentials: true,
  },
})
export class MessagingGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(MessagingGateway.name);

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService
  ) {}

  async handleConnection(client: AuthenticatedSocket): Promise<void> {
    const rawAuth =
      (client.handshake.auth?.token as string | undefined) ??
      client.handshake.headers.authorization?.replace(/^Bearer\s+/i, '');

    if (!rawAuth) {
      client.disconnect(true);
      return;
    }

    try {
      const payload = await this.jwt.verifyAsync<{ sub: string }>(rawAuth, {
        secret:
          this.config.get<string>('JWT_ACCESS_SECRET') ??
          'dev-insecure-access-secret',
      });
      client.data.userId = payload.sub;
      await client.join(`user:${payload.sub}`);
    } catch {
      this.logger.warn('Rejected unauthenticated WebSocket connection');
      client.disconnect(true);
    }
  }

  @SubscribeMessage('match:join')
  async handleJoinMatch(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { matchId: string }
  ) {
    if (!client.data.userId || !payload?.matchId) return;
    await client.join(`match:${payload.matchId}`);
  }

  @SubscribeMessage('typing:start')
  handleTypingStart(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { matchId: string }
  ) {
    if (!client.data.userId || !payload?.matchId) return;
    client.to(`match:${payload.matchId}`).emit('typing:update', {
      matchId: payload.matchId,
      userId: client.data.userId,
      isTyping: true,
    });
  }

  @SubscribeMessage('typing:stop')
  handleTypingStop(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { matchId: string }
  ) {
    if (!client.data.userId || !payload?.matchId) return;
    client.to(`match:${payload.matchId}`).emit('typing:update', {
      matchId: payload.matchId,
      userId: client.data.userId,
      isTyping: false,
    });
  }

  emitNewMessage(matchId: string, recipientUserId: string, message: unknown) {
    this.server?.to(`match:${matchId}`).emit('message:new', message);
    this.server?.to(`user:${recipientUserId}`).emit('message:new', message);
  }

  emitMessagesRead(matchId: string, readerUserId: string, readAt: Date) {
    this.server?.to(`match:${matchId}`).emit('message:read', {
      matchId,
      readerUserId,
      readAt: readAt.toISOString(),
    });
  }
}
