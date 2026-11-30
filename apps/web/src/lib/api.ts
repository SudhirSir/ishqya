import { useWebAuthStore } from '@/store/useWebAuthStore';

function resolveWebApiBase(): string {
  if (typeof window === 'undefined' && process.env.API_URL) {
    return new URL('/api/v1', process.env.API_URL).toString().replace(/\/$/, '');
  }
  if (process.env.NEXT_PUBLIC_API_BASE_URL) {
    return process.env.NEXT_PUBLIC_API_BASE_URL;
  }
  if (typeof window !== 'undefined' && window.location.port === '3002') {
    return 'http://localhost:3000/api/v1';
  }
  return '/api/v1';
}

export const WEB_API_BASE = resolveWebApiBase();

export const WEB_WS_BASE =
  process.env.NEXT_PUBLIC_WS_URL ??
  (typeof window !== 'undefined' && window.location.port === '3002'
    ? 'http://localhost:3000'
    : typeof window !== 'undefined'
      ? window.location.origin
      : 'http://localhost:3000');

export class WebApiError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
  }
}

async function tryRefreshTokens(): Promise<string | null> {
  const { refreshToken, userId, setSession, clearSession } =
    useWebAuthStore.getState();
  if (!refreshToken || !userId) return null;

  try {
    const res = await fetch(`${WEB_API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      clearSession();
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

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const { auth = true, headers, ...rest } = options;
  let token = auth ? useWebAuthStore.getState().accessToken : null;

  const exec = (t: string | null) =>
    fetch(`${WEB_API_BASE}${path}`, {
      ...rest,
      headers: {
        'Content-Type': 'application/json',
        ...(t ? { Authorization: `Bearer ${t}` } : {}),
        ...(headers ?? {}),
      },
    });

  let res = await exec(token);

  if (res.status === 401 && auth) {
    const refreshed = await tryRefreshTokens();
    if (refreshed) {
      token = refreshed;
      res = await exec(token);
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof data?.message === 'string'
        ? data.message
        : Array.isArray(data?.message)
          ? data.message.join(', ')
          : `Request failed (${res.status})`;
    throw new WebApiError(res.status, msg);
  }

  return data as T;
}

export const webApi = {
  requestOtp(payload: {
    countryCode: string;
    phoneNumber: string;
    mode: 'signup' | 'login';
    birthYear?: number;
    isAgeConfirmed?: boolean;
  }) {
    return apiFetch<{ sent: boolean; expiresInSeconds: number; devOtp?: string }>(
      '/auth/otp/request',
      { method: 'POST', auth: false, body: JSON.stringify(payload) }
    );
  },

  verifyOtp(payload: {
    countryCode: string;
    phoneNumber: string;
    code: string;
    birthYear?: number;
    isAgeConfirmed?: boolean;
  }) {
    return apiFetch<{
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
      auth: false,
      body: JSON.stringify(payload),
    });
  },

  googleAuth(payload: {
    idToken?: string;
    accessToken?: string;
    birthYear?: number;
    isAgeConfirmed?: boolean;
  }) {
    return apiFetch<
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
      auth: false,
      body: JSON.stringify(payload),
    });
  },

  logout() {
    return apiFetch('/auth/logout', { method: 'POST' });
  },

  submitContact(payload: {
    name: string;
    email: string;
    topic: string;
    message: string;
  }) {
    return apiFetch<{ submitted: boolean; ticketId: string }>('/contact', {
      method: 'POST',
      auth: false,
      body: JSON.stringify(payload),
    });
  },

  getMyProfile() {
    return apiFetch<{
      id: string;
      displayName: string;
      username: string;
      bio: string;
      genderIdentity?: string | null;
      languages: string[];
      interests: string[];
      city?: string | null;
      verificationStatus: string;
      onboardingComplete: boolean;
      photos: { id: string; url: string; position: number; isPrimary: boolean }[];
    }>('/profiles/me');
  },

  upsertProfile(payload: Record<string, unknown>) {
    return apiFetch('/profiles/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  getPreferences() {
    return apiFetch<{
      datingPreferences: string[];
      datingIntent?: string | null;
      minAge: number;
      maxAge: number;
      preferredLanguages: string[];
      enableApproximateLocation: boolean;
      showAge: boolean;
      showGender: boolean;
      showApproximateDistance: boolean;
      showOnlineStatus: boolean;
      allowMessageRequests: boolean;
      readReceipts: boolean;
      notificationsEnabled: boolean;
    }>('/preferences/me');
  },

  updatePreferences(payload: Record<string, unknown>) {
    return apiFetch('/preferences/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  presignPhoto(contentType: 'image/jpeg' | 'image/png' | 'image/webp', position: number) {
    return apiFetch<{ uploadUrl: string; publicUrl: string; objectKey: string }>(
      '/profile-photos/presign',
      { method: 'POST', body: JSON.stringify({ contentType, position }) }
    );
  },

  confirmPhoto(payload: { objectKey: string; url: string; position: number }) {
    return apiFetch('/profile-photos/confirm', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteAccount() {
    return apiFetch('/users/me', { method: 'DELETE' });
  },

  getDiscoveryFeed(filter = 'all') {
    return apiFetch<{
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
    }>(`/discovery/feed?filter=${filter}`);
  },

  likeUser(targetUserId: string, isSuperLike = false) {
    return apiFetch<{ liked: boolean; matched: boolean; match: { id: string } | null }>(
      `/likes/${targetUserId}`,
      { method: 'POST', body: JSON.stringify({ isSuperLike }) }
    );
  },

  passUser(targetUserId: string) {
    return apiFetch(`/likes/${targetUserId}/pass`, { method: 'POST' });
  },

  getMatches() {
    return apiFetch<{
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
    }>('/matches');
  },

  getMessages(matchId: string) {
    return apiFetch<{
      items: {
        id: string;
        matchId: string;
        senderId: string;
        type: string;
        content: string;
        readAt?: string | null;
        createdAt: string;
      }[];
    }>(`/messaging/matches/${matchId}/messages`);
  },

  sendMessage(matchId: string, content: string) {
    return apiFetch(`/messaging/matches/${matchId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  },

  markRead(matchId: string) {
    return apiFetch(`/messaging/matches/${matchId}/read`, { method: 'POST' });
  },

  getMessageRequests() {
    return apiFetch<{
      items: {
        id: string;
        introText: string;
        fromUser: { userId: string; displayName: string; username: string };
      }[];
    }>('/messaging/requests');
  },

  respondMessageRequest(requestId: string, action: 'accept' | 'decline') {
    return apiFetch<{ status: string; matchId?: string }>(
      `/messaging/requests/${requestId}/respond`,
      { method: 'POST', body: JSON.stringify({ action }) }
    );
  },

  unmatch(matchId: string) {
    return apiFetch(`/connections/matches/${matchId}/unmatch`, { method: 'POST' });
  },

  blockUser(targetUserId: string, reason?: string) {
    return apiFetch(`/connections/users/${targetUserId}/block`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  reportUser(targetUserId: string, category: string, details?: string) {
    return apiFetch(`/connections/users/${targetUserId}/report`, {
      method: 'POST',
      body: JSON.stringify({ category, details }),
    });
  },

  joinVideoQueue(languages: string | string[]) {
    const list = Array.isArray(languages) ? languages : [languages];
    return apiFetch<{
      status: 'SEARCHING' | 'INVITED';
      callId?: string;
      partner?: { userId: string; displayName: string };
    }>('/video-chat/queue/join', {
      method: 'POST',
      body: JSON.stringify({ language: list[0], languages: list }),
    });
  },

  leaveVideoQueue(languages: string | string[]) {
    const list = Array.isArray(languages) ? languages : [languages];
    return apiFetch('/video-chat/queue/leave', {
      method: 'POST',
      body: JSON.stringify({ language: list[0], languages: list }),
    });
  },

  respondVideoInvite(callId: string, action: 'accept' | 'decline') {
    return apiFetch<{
      status: 'INVITED' | 'ACTIVE' | 'CANCELLED';
      roomName?: string;
      livekitUrl?: string;
      token?: string;
    }>(`/video-chat/${callId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
  },

  endVideoSession(callId: string) {
    return apiFetch(`/video-chat/${callId}/end`, { method: 'POST' });
  },

  connectAfterVideo(callId: string, wantsMatch: boolean) {
    return apiFetch<{ matched: boolean }>(`/video-chat/${callId}/connect`, {
      method: 'POST',
      body: JSON.stringify({ wantsMatch }),
    });
  },

  listRooms(category?: string) {
    const q = category && category !== 'All' ? `?category=${encodeURIComponent(category)}` : '';
    return apiFetch<{
      items: {
        id: string;
        title: string;
        category: string;
        language: string;
        status: string;
        hostName: string;
        participantCount: number;
      }[];
    }>(`/rooms${q}`);
  },

  createRoom(payload: { title: string; category: string; language?: string }) {
    return apiFetch<{ room: { id: string }; livekitUrl: string; token: string }>(
      '/rooms',
      { method: 'POST', body: JSON.stringify(payload) }
    );
  },

  getRoomDetails(roomId: string) {
    return apiFetch<{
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
    }>(`/rooms/${roomId}`);
  },

  joinRoom(roomId: string) {
    return apiFetch<{ livekitUrl: string; token: string }>(`/rooms/${roomId}/join`, {
      method: 'POST',
    });
  },

  leaveRoom(roomId: string) {
    return apiFetch(`/rooms/${roomId}/leave`, { method: 'POST' });
  },

  raiseHand(roomId: string, raised: boolean) {
    return apiFetch(`/rooms/${roomId}/raise-hand`, {
      method: 'POST',
      body: JSON.stringify({ raised }),
    });
  },

  endRoom(roomId: string) {
    return apiFetch(`/rooms/${roomId}/end`, { method: 'POST' });
  },

  getIcebreakers(partnerName?: string, sharedInterests?: string[]) {
    return apiFetch<{ suggestions: string[] }>('/ai/icebreakers', {
      method: 'POST',
      body: JSON.stringify({ partnerName, sharedInterests }),
    });
  },

  suggestBio(displayName?: string, interests?: string[]) {
    return apiFetch<{ suggestions: string[] }>('/ai/profile-bio', {
      method: 'POST',
      body: JSON.stringify({ displayName, interests }),
    });
  },

  getPlans() {
    return apiFetch<{
      items: {
        code: string;
        name: string;
        priceMinor: number;
        currency: string;
        features: string[];
      }[];
    }>('/subscriptions/plans', { auth: false });
  },

  createCheckout(planCode: string, idempotencyKey: string) {
    return apiFetch('/payments/checkout', {
      method: 'POST',
      body: JSON.stringify({ planCode, idempotencyKey }),
    });
  },

  submitVerification(method: 'selfie_liveness' | 'government_id_age') {
    return apiFetch('/verification/submit', {
      method: 'POST',
      body: JSON.stringify({ method }),
    });
  },
};
