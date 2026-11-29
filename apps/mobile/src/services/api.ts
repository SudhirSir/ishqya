import { useAuthStore } from '@/store/useAuthStore';

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:3000/api/v1';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
  }
}

async function tryRefreshMobileToken(): Promise<string | null> {
  const { refreshToken, userId, setSession, signOut } =
    useAuthStore.getState();
  if (!refreshToken || !userId) return null;

  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      signOut();
      return null;
    }
    const tokens = (await res.json()) as {
      accessToken: string;
      refreshToken: string;
    };
    setSession({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      userId,
    });
    return tokens.accessToken;
  } catch {
    return null;
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { token?: string } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const exec = (t?: string) =>
    fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: {
        'Content-Type': 'application/json',
        ...(t ? { Authorization: `Bearer ${t}` } : {}),
        ...(headers ?? {}),
      },
    });

  let response = await exec(token);
  if (response.status === 401 && token) {
    const refreshed = await tryRefreshMobileToken();
    if (refreshed) {
      response = await exec(refreshed);
    }
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const msg =
      typeof data?.message === 'string'
        ? data.message
        : Array.isArray(data?.message)
          ? data.message.join(', ')
          : 'Request failed';
    throw new ApiError(response.status, msg);
  }

  return data as T;
}

export const apiClient = {
  requestOtp(payload: {
    countryCode: string;
    phoneNumber: string;
    mode: 'signup' | 'login';
    birthYear?: number;
    isAgeConfirmed?: boolean;
  }) {
    return request<{ sent: boolean; expiresInSeconds: number; devOtp?: string }>(
      '/auth/otp/request',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  verifyOtp(payload: {
    countryCode: string;
    phoneNumber: string;
    code: string;
    birthYear?: number;
    isAgeConfirmed?: boolean;
  }) {
    return request<{
      accessToken: string;
      refreshToken: string;
      isNewUser: boolean;
      user: {
        id: string;
        role: string;
        isAgeConfirmed: boolean;
        onboardingComplete: boolean;
      };
    }>('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  googleAuth(payload: {
    idToken?: string;
    accessToken?: string;
    birthYear?: number;
    isAgeConfirmed?: boolean;
  }) {
    return request<
      | {
          requiresAgeConfirmation: true;
          googleProfile: {
            email: string;
            name?: string;
            avatarUrl?: string;
          };
        }
      | {
          requiresAgeConfirmation?: false;
          accessToken: string;
          refreshToken: string;
          isNewUser: boolean;
          user: {
            id: string;
            role: string;
            isAgeConfirmed: boolean;
            onboardingComplete: boolean;
          };
        }
    >('/auth/google', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  upsertProfile(
    token: string,
    payload: {
      displayName: string;
      username: string;
      bio?: string;
      genderIdentity?: string;
      languages?: string[];
      interests?: string[];
      city?: string;
      onboardingComplete?: boolean;
    }
  ) {
    return request('/profiles/me', {
      method: 'PUT',
      token,
      body: JSON.stringify(payload),
    });
  },

  updatePreferences(token: string, payload: Record<string, unknown>) {
    return request('/preferences/me', {
      method: 'PUT',
      token,
      body: JSON.stringify(payload),
    });
  },

  presignPhoto(
    token: string,
    payload: { contentType: 'image/jpeg' | 'image/png' | 'image/webp'; position: number }
  ) {
    return request<{ uploadUrl: string; publicUrl: string; objectKey: string }>(
      '/profile-photos/presign',
      {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      }
    );
  },

  getDiscoveryFeed(
    token: string,
    filter: 'all' | 'shared_interests' | 'languages' | 'available_now' = 'all'
  ) {
    return request<{
      items: {
        id: string;
        displayName: string;
        username: string;
        age?: number;
        showAge: boolean;
        bio: string;
        photos: string[];
        interests: string[];
        commonInterests: string[];
        languages: string[];
        city?: string;
        isVerified: boolean;
        isAvailableNow: boolean;
      }[];
    }>(`/discovery/feed?filter=${filter}`, {
      method: 'GET',
      token,
    });
  },

  likeUser(token: string, targetUserId: string, isSuperLike = false) {
    return request<{
      liked: boolean;
      isSuperLike: boolean;
      matched: boolean;
      match: { id: string } | null;
    }>(`/likes/${targetUserId}`, {
      method: 'POST',
      token,
      body: JSON.stringify({ isSuperLike }),
    });
  },

  passUser(token: string, targetUserId: string) {
    return request<{ passed: boolean; targetUserId: string }>(
      `/likes/${targetUserId}/pass`,
      {
        method: 'POST',
        token,
      }
    );
  },

  getMatches(token: string) {
    return request<{
      items: {
        matchId: string;
        createdAt: string;
        partner: {
          userId: string;
          displayName: string;
          username: string;
          isVerified: boolean;
          photoUrl: string | null;
        };
      }[];
    }>('/matches', {
      method: 'GET',
      token,
    });
  },

  getMessages(token: string, matchId: string) {
    return request<{
      items: {
        id: string;
        matchId: string;
        senderId: string;
        type: 'TEXT' | 'VOICE_NOTE' | 'STICKER' | 'SYSTEM';
        content: string;
        mediaUrl?: string | null;
        readAt?: string | null;
        createdAt: string;
      }[];
    }>(`/messaging/matches/${matchId}/messages`, {
      method: 'GET',
      token,
    });
  },

  sendMessage(
    token: string,
    matchId: string,
    payload: { content: string; type?: 'TEXT' | 'VOICE_NOTE' | 'STICKER' }
  ) {
    return request<{
      id: string;
      matchId: string;
      senderId: string;
      type: 'TEXT' | 'VOICE_NOTE' | 'STICKER' | 'SYSTEM';
      content: string;
      createdAt: string;
    }>(`/messaging/matches/${matchId}/messages`, {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    });
  },

  markMessagesRead(token: string, matchId: string) {
    return request(`/messaging/matches/${matchId}/read`, {
      method: 'POST',
      token,
    });
  },

  getMessageRequests(token: string) {
    return request<{
      items: {
        id: string;
        introText: string;
        createdAt: string;
        fromUser: {
          userId: string;
          displayName: string;
          username: string;
          isVerified: boolean;
        };
      }[];
    }>('/messaging/requests', {
      method: 'GET',
      token,
    });
  },

  respondMessageRequest(
    token: string,
    requestId: string,
    action: 'accept' | 'decline'
  ) {
    return request<{ status: string; matchId?: string }>(
      `/messaging/requests/${requestId}/respond`,
      {
        method: 'POST',
        token,
        body: JSON.stringify({ action }),
      }
    );
  },

  unmatch(token: string, matchId: string) {
    return request(`/connections/matches/${matchId}/unmatch`, {
      method: 'POST',
      token,
    });
  },

  blockUser(token: string, targetUserId: string, reason?: string) {
    return request(`/connections/users/${targetUserId}/block`, {
      method: 'POST',
      token,
      body: JSON.stringify({ reason }),
    });
  },

  reportUser(
    token: string,
    targetUserId: string,
    category: string,
    details?: string
  ) {
    return request(`/connections/users/${targetUserId}/report`, {
      method: 'POST',
      token,
      body: JSON.stringify({ category, details }),
    });
  },

  joinVideoQueue(token: string, languages: string | string[], vibe?: string) {
    const list = Array.isArray(languages) ? languages : [languages];
    return request<{
      status: 'SEARCHING' | 'INVITED';
      callId?: string;
      partner?: { userId: string; displayName: string };
    }>('/video-chat/queue/join', {
      method: 'POST',
      token,
      body: JSON.stringify({ language: list[0], languages: list, vibe }),
    });
  },

  leaveVideoQueue(token: string, languages: string | string[]) {
    const list = Array.isArray(languages) ? languages : [languages];
    return request('/video-chat/queue/leave', {
      method: 'POST',
      token,
      body: JSON.stringify({ language: list[0], languages: list }),
    });
  },

  respondVideoInvite(
    token: string,
    callId: string,
    action: 'accept' | 'decline'
  ) {
    return request<{
      status: 'INVITED' | 'ACTIVE' | 'CANCELLED';
      waitingForPartner?: boolean;
      roomName?: string;
      livekitUrl?: string;
      token?: string;
    }>(`/video-chat/${callId}/respond`, {
      method: 'POST',
      token,
      body: JSON.stringify({ action }),
    });
  },

  endVideoSession(token: string, callId: string) {
    return request(`/video-chat/${callId}/end`, {
      method: 'POST',
      token,
    });
  },

  connectAfterVideo(token: string, callId: string, wantsMatch: boolean) {
    return request<{ matched: boolean; match: { id: string } | null }>(
      `/video-chat/${callId}/connect`,
      {
        method: 'POST',
        token,
        body: JSON.stringify({ wantsMatch }),
      }
    );
  },

  listRooms(token: string, category?: string) {
    const query = category && category !== 'All' ? `?category=${encodeURIComponent(category)}` : '';
    return request<{
      items: {
        id: string;
        title: string;
        category: string;
        language: string;
        status: string;
        hostName: string;
        participantCount: number;
      }[];
    }>(`/rooms${query}`, { method: 'GET', token });
  },

  createRoom(
    token: string,
    payload: { title: string; category: string; language?: string }
  ) {
    return request<{ room: { id: string }; token: string }>('/rooms', {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    });
  },

  getRoomDetails(token: string, roomId: string) {
    return request<{
      id: string;
      hostId: string;
      title: string;
      category: string;
      language: string;
      status: string;
      members: {
        id: string;
        userId: string;
        displayName: string;
        role: 'HOST' | 'MODERATOR' | 'SPEAKER' | 'LISTENER';
        handRaised: boolean;
        isMuted: boolean;
      }[];
    }>(`/rooms/${roomId}`, { method: 'GET', token });
  },

  joinRoom(token: string, roomId: string) {
    return request(`/rooms/${roomId}/join`, { method: 'POST', token });
  },

  leaveRoom(token: string, roomId: string) {
    return request(`/rooms/${roomId}/leave`, { method: 'POST', token });
  },

  raiseHand(token: string, roomId: string, raised: boolean) {
    return request(`/rooms/${roomId}/raise-hand`, {
      method: 'POST',
      token,
      body: JSON.stringify({ raised }),
    });
  },

  setRoomMemberRole(
    token: string,
    roomId: string,
    targetUserId: string,
    role: 'SPEAKER' | 'LISTENER' | 'MODERATOR'
  ) {
    return request(`/rooms/${roomId}/members/${targetUserId}/role`, {
      method: 'PUT',
      token,
      body: JSON.stringify({ role }),
    });
  },

  endRoom(token: string, roomId: string) {
    return request(`/rooms/${roomId}/end`, { method: 'POST', token });
  },

  getMyVerification(token: string) {
    return request<{
      items: Array<{
        id: string;
        method: string;
        status: 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
        notes?: string | null;
        createdAt: string;
      }>;
    }>('/verification/me', { token });
  },

  submitVerification(
    token: string,
    method: 'selfie_liveness' | 'government_id_age'
  ) {
    return request('/verification/submit', {
      method: 'POST',
      token,
      body: JSON.stringify({ method }),
    });
  },

  submitAppeal(token: string, reason: string) {
    return request('/moderation/appeals', {
      method: 'POST',
      token,
      body: JSON.stringify({ reason }),
    });
  },

  getIcebreakers(
    token: string,
    payload: { partnerName?: string; sharedInterests?: string[] }
  ) {
    return request<{ suggestions: string[]; advisoryOnly: true }>(
      '/ai/icebreakers',
      {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      }
    );
  },

  suggestBio(
    token: string,
    payload: { displayName?: string; interests?: string[]; currentBio?: string }
  ) {
    return request<{ suggestions: string[]; advisoryOnly: true }>(
      '/ai/profile-bio',
      {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      }
    );
  },

  getSubscriptionPlans() {
    return request<{
      items: {
        code: string;
        name: string;
        priceMinor: number;
        currency: string;
        intervalDays: number;
        features: string[];
      }[];
    }>('/subscriptions/plans', { method: 'GET' });
  },

  createCheckout(token: string, planCode: string, idempotencyKey: string) {
    return request('/payments/checkout', {
      method: 'POST',
      token,
      body: JSON.stringify({ planCode, idempotencyKey }),
    });
  },
};
