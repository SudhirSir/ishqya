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

interface RoomSocket extends Socket {
  data: { userId?: string };
}

@WebSocketGateway({
  namespace: '/rooms',
  cors: {
    origin: true,
    credentials: true,
  },
})
export class RoomsGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(RoomsGateway.name);

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService
  ) {}

  async handleConnection(client: RoomSocket): Promise<void> {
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
    } catch {
      this.logger.warn('Rejected unauthenticated rooms WebSocket');
      client.disconnect(true);
    }
  }

  @SubscribeMessage('room:join')
  async handleJoin(
    @ConnectedSocket() client: RoomSocket,
    @MessageBody() payload: { roomId: string }
  ) {
    if (!client.data.userId || !payload?.roomId) return;
    await client.join(`room:${payload.roomId}`);
  }

  @SubscribeMessage('room:chat')
  handleChat(
    @ConnectedSocket() client: RoomSocket,
    @MessageBody()
    payload: { roomId: string; senderName: string; text: string }
  ) {
    if (!client.data.userId || !payload?.roomId || !payload?.text?.trim()) {
      return;
    }
    this.server?.to(`room:${payload.roomId}`).emit('room:chat-message', {
      id: `${Date.now()}-${client.data.userId}`,
      senderId: client.data.userId,
      senderName: payload.senderName || 'Member',
      text: payload.text.trim().slice(0, 500),
      createdAt: new Date().toISOString(),
    });
  }

  emitRoomUpdated(roomId: string, event: string, payload: unknown = {}) {
    this.server?.to(`room:${roomId}`).emit(event, { roomId, ...((payload as object) ?? {}) });
  }
}
