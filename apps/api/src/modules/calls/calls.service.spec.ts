import { AccountStatus, CallStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';
import { LivekitService } from '../livekit/livekit.service';
import { MatchingService } from '../matching/matching.service';
import { CallsGateway } from './calls.gateway';
import { CallsService } from './calls.service';

describe('CallsService (Random Video Chat)', () => {
  let redisStore: Map<string, string>;

  const mockPrisma = {
    user: { findUnique: jest.fn() },
    call: { create: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
    callParticipant: { update: jest.fn() },
    $transaction: jest.fn(),
  } as unknown as PrismaService;

  const mockRedis = {
    get: jest.fn(async (k: string) => redisStore.get(k) ?? null),
    set: jest.fn(async (k: string, v: string) => {
      redisStore.set(k, v);
    }),
  } as unknown as RedisService;

  const mockLivekit = {
    getServerUrl: jest.fn(() => 'wss://livekit.example.com'),
    createRoomToken: jest.fn(async (_room: string, id: string) => `tok-${id}`),
  } as unknown as LivekitService;

  const mockMatching = {
    createMutualMatch: jest.fn(),
  } as unknown as MatchingService;

  const mockGateway = {
    emitToUser: jest.fn(),
  } as unknown as CallsGateway;

  let service: CallsService;

  beforeEach(() => {
    redisStore = new Map();
    jest.clearAllMocks();
    service = new CallsService(
      mockPrisma,
      mockRedis,
      mockLivekit,
      mockMatching,
      mockGateway
    );
  });

  it('queues first adult user and pairs when a second compatible adult joins', async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockImplementation(
      async ({ where }: { where: { id: string } }) => ({
        id: where.id,
        status: AccountStatus.ACTIVE,
        isAgeConfirmed: true,
        profile: { displayName: where.id === 'u1' ? 'Aarav' : 'Meera' },
        blocksInitiated: [],
        blocksReceived: [],
      })
    );

    const first = await service.joinQueue('u1', { language: 'English' });
    expect(first.status).toBe(CallStatus.SEARCHING);

    (mockPrisma.call.create as jest.Mock).mockResolvedValueOnce({
      id: 'call-1',
      livekitRoomName: 'ishqya-vc-1',
    });

    const second = await service.joinQueue('u2', { language: 'English' });
    expect(second.status).toBe(CallStatus.INVITED);
    expect(second.callId).toBe('call-1');
    expect(mockGateway.emitToUser).toHaveBeenCalledTimes(2);
  });

  it('issues LiveKit tokens once both users accept the invitation', async () => {
    (mockPrisma.call.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'call-1',
      livekitRoomName: 'ishqya-vc-1',
      participants: [
        {
          id: 'cp-1',
          userId: 'u1',
          accepted: true,
          user: { profile: { displayName: 'Aarav' } },
        },
        {
          id: 'cp-2',
          userId: 'u2',
          accepted: false,
          user: { profile: { displayName: 'Meera' } },
        },
      ],
    });

    const res = await service.respondInvite('call-1', 'u2', 'accept');
    expect(res.status).toBe(CallStatus.ACTIVE);
    expect(res.token).toBe('tok-u2');
    expect(mockGateway.emitToUser).toHaveBeenCalledWith(
      'u1',
      'video:session-ready',
      expect.objectContaining({ token: 'tok-u1' })
    );
  });
});
