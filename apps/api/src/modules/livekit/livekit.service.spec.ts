import { ConfigService } from '@nestjs/config';
import { LivekitService } from './livekit.service';

describe('LivekitService', () => {
  it('generates a signed JWT room token', async () => {
    const config = new ConfigService({
      LIVEKIT_API_KEY: 'test-key',
      LIVEKIT_API_SECRET: 'test-secret-must-be-at-least-32-chars-long',
      EXPO_PUBLIC_LIVEKIT_URL: 'wss://livekit.example.com',
    });
    const service = new LivekitService(config);

    const jwt = await service.createRoomToken(
      'ishqya-vc-1',
      'user-1',
      'Aarav'
    );

    expect(typeof jwt).toBe('string');
    expect(jwt.split('.').length).toBe(3);
    expect(service.getServerUrl()).toBe('wss://livekit.example.com');
  });
});
