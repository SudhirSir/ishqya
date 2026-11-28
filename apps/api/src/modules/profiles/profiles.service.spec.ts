import { ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ProfilesService } from './profiles.service';

describe('ProfilesService', () => {
  const mockPrisma = {
    profile: {
      findUnique: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
  } as unknown as PrismaService;

  let service: ProfilesService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ProfilesService(mockPrisma);
  });

  it('prevents claiming a username owned by another user', async () => {
    (mockPrisma.profile.findUnique as jest.Mock).mockResolvedValueOnce({
      userId: 'other-user-id',
    });

    await expect(
      service.upsertMyProfile('my-user-id', {
        displayName: 'Aarav',
        username: 'aarav',
      })
    ).rejects.toThrow(ConflictException);
  });

  it('redacts age and gender on public profile when privacy flags are false', async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'target-user-id',
      birthYear: 1998,
      preferences: {
        showAge: false,
        showGender: false,
      },
      profile: {
        displayName: 'Meera',
        username: 'meera_v',
        bio: 'Coffee & cinema',
        genderIdentity: 'WOMAN',
        languages: ['English', 'Hindi'],
        city: 'Bengaluru',
        verificationStatus: 'UNVERIFIED',
        photos: [],
        interests: [{ interest: { name: 'Indie Music' } }],
      },
    });

    const pub = await service.getPublicProfile('target-user-id');
    expect(pub.displayName).toBe('Meera');
    expect(pub.age).toBeUndefined();
    expect(pub.genderIdentity).toBeUndefined();
    expect(pub.interests).toEqual(['Indie Music']);
  });
});
