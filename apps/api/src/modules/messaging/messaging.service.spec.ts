import { ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { MatchingService } from '../matching/matching.service';
import { MessagingGateway } from './messaging.gateway';
import { MessagingService } from './messaging.service';

describe('MessagingService', () => {
  const mockPrisma = {
    match: { findUnique: jest.fn() },
    block: { findFirst: jest.fn() },
    message: { create: jest.fn(), findMany: jest.fn(), updateMany: jest.fn() },
    userPreference: { findUnique: jest.fn() },
    messageRequest: { findUnique: jest.fn(), upsert: jest.fn() },
  } as unknown as PrismaService;

  const mockMatching = {
    createMutualMatch: jest.fn(),
  } as unknown as MatchingService;

  const mockGateway = {
    emitNewMessage: jest.fn(),
    emitMessagesRead: jest.fn(),
  } as unknown as MessagingGateway;

  let service: MessagingService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new MessagingService(mockPrisma, mockMatching, mockGateway);
  });

  it('sends a message in an active unblocked match and emits via Socket.IO', async () => {
    (mockPrisma.match.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'match-1',
      userAId: 'u1',
      userBId: 'u2',
      isActive: true,
    });
    (mockPrisma.block.findFirst as jest.Mock).mockResolvedValueOnce(null);
    (mockPrisma.message.create as jest.Mock).mockResolvedValueOnce({
      id: 'msg-1',
      matchId: 'match-1',
      senderId: 'u1',
      content: 'Hey there!',
    });

    const msg = await service.sendMessage('match-1', 'u1', {
      content: 'Hey there!',
    });

    expect(msg.id).toBe('msg-1');
    expect(mockGateway.emitNewMessage).toHaveBeenCalledWith(
      'match-1',
      'u2',
      expect.objectContaining({ id: 'msg-1' })
    );
  });

  it('blocks message requests when recipient disables allowMessageRequests', async () => {
    (mockPrisma.userPreference.findUnique as jest.Mock).mockResolvedValueOnce({
      allowMessageRequests: false,
    });
    (mockPrisma.block.findFirst as jest.Mock).mockResolvedValueOnce(null);

    await expect(
      service.sendMessageRequest('u1', 'u2', 'Hi!')
    ).rejects.toThrow(ForbiddenException);
  });
});
