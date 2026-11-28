import { PrismaService } from '../../prisma/prisma.service';
import { DiscoveryService } from './discovery.service';

describe('DiscoveryService', () => {
  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
  } as unknown as PrismaService;

  let service: DiscoveryService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new DiscoveryService(mockPrisma);
  });

  it('ranks candidates by shared interests and respects privacy settings', async () => {
    const currentYear = new Date().getFullYear();

    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'me',
      profile: {
        languages: ['English', 'Hindi'],
        interests: [{ interest: { name: 'Indie Music' } }],
      },
      preferences: {
        datingPreferences: [],
        minAge: 18,
        maxAge: 40,
      },
      sentLikes: [],
      sentPasses: [],
      blocksInitiated: [],
      blocksReceived: [],
      matchesAsA: [],
      matchesAsB: [],
    });

    (mockPrisma.user.findMany as jest.Mock).mockResolvedValueOnce([
      {
        id: 'user-a',
        birthYear: currentYear - 24,
        lastActiveAt: new Date(),
        preferences: { showAge: false, showOnlineStatus: true },
        profile: {
          displayName: 'Aanya',
          username: 'aanya',
          bio: 'Hello',
          languages: ['English'],
          city: 'Mumbai',
          verificationStatus: 'VERIFIED',
          photos: [],
          interests: [],
        },
      },
      {
        id: 'user-b',
        birthYear: currentYear - 26,
        lastActiveAt: new Date(),
        preferences: { showAge: true, showOnlineStatus: true },
        profile: {
          displayName: 'Rohan',
          username: 'rohan',
          bio: 'Indie music fan',
          languages: ['English', 'Hindi'],
          city: 'Bengaluru',
          verificationStatus: 'VERIFIED',
          photos: [{ url: 'https://example.com/p.jpg' }],
          interests: [{ interest: { name: 'Indie Music' } }],
        },
      },
    ]);

    const { items } = await service.getFeed('me', 'all', 10);

    expect(items).toHaveLength(2);
    // Rohan has shared interest + 2 shared languages -> ranked first
    expect(items[0].id).toBe('user-b');
    expect(items[0].age).toBe(26);
    expect(items[0].commonInterests).toEqual(['Indie Music']);

    // Aanya has showAge: false -> age must be omitted
    expect(items[1].id).toBe('user-a');
    expect(items[1].age).toBeUndefined();
  });
});
