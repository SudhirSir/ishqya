import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AccessToken } from 'livekit-server-sdk';

export interface LivekitTokenGrants {
  canPublish?: boolean;
  canSubscribe?: boolean;
  canPublishData?: boolean;
}

@Injectable()
export class LivekitService {
  private readonly apiKey: string;
  private readonly apiSecret: string;
  private readonly livekitUrl: string;

  constructor(private readonly config: ConfigService) {
    this.apiKey =
      this.config.get<string>('LIVEKIT_API_KEY') ?? 'dev-livekit-api-key';
    this.apiSecret =
      this.config.get<string>('LIVEKIT_API_SECRET') ??
      'dev-livekit-api-secret-32-chars-minimum';
    this.livekitUrl =
      this.config.get<string>('EXPO_PUBLIC_LIVEKIT_URL') ??
      'wss://localhost:7880';
  }

  getServerUrl(): string {
    return this.livekitUrl;
  }

  async createRoomToken(
    roomName: string,
    participantIdentity: string,
    participantName: string,
    grants: LivekitTokenGrants = {
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    }
  ): Promise<string> {
    const token = new AccessToken(this.apiKey, this.apiSecret, {
      identity: participantIdentity,
      name: participantName,
      ttl: '15m',
    });

    token.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: grants.canPublish ?? true,
      canSubscribe: grants.canSubscribe ?? true,
      canPublishData: grants.canPublishData ?? true,
    });

    return token.toJwt();
  }
}
