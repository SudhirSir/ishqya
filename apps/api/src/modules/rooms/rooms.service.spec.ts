import { ForbiddenException } from '@nestjs/common';
import { RoomRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { LivekitService } from '../livekit/livekit.service';
import { RoomsGateway } from './rooms.gateway';
import { RoomsService } from './rooms.service';

describe('RoomsService', () => {
  const mockPrisma = {
    room: { create: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
    roomMember: {
      findUnique: jest.fn(),
      update: jest.fn(),
      upsert: jest.fn(),
      updateMany: jest.fn(),
    },
  } as unknown as PrismaService;

  const mockLivekit = {
    getServerUrl: jest.fn(() => 'wss://livekit.example.com'),
    createRoomToken: jest.fn(async () => 'room-jwt'),
  } as unknown as LivekitService;

  const mockGateway = {
    emitRoomUpdated: jest.fn(),
  } as unknown as RoomsGateway;

  let service: RoomsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new RoomsService(mockPrisma, mockLivekit, mockGateway);
  });

  it('creates a live audio room and issues host LiveKit token', async () => {
    (mockPrisma.room.create as jest.Mock).mockResolvedValueOnce({
      id: 'room-1',
      title: 'Late Night Indie',
      category: 'Music',
    });

    const res = await service.createRoom('host-1', {
      title: 'Late Night Indie',
      category: 'Music',
      language: 'English',
    });

    expect(res.token).toBe('room-jwt');
    expect(res.room.id).toBe('room-1');
  });

  it('blocks listeners from promoting or muting other participants', async () => {
    (mockPrisma.roomMember.findUnique as jest.Mock).mockResolvedValueOnce({
      role: RoomRole.LISTENER,
      leftAt: null,
    });

    await expect(
      service.setMemberRole('room-1', 'listener-1', 'target-1', RoomRole.SPEAKER)
    ).rejects.toThrow(ForbiddenException);
  });
});
