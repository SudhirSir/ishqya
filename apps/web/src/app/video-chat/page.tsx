'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LiveKitRoom, VideoConference } from '@livekit/components-react';
import { Sparkles, Video } from 'lucide-react';
import { io } from 'socket.io-client';
import { WEB_WS_BASE, webApi } from '@/lib/api';
import { useWebAuthStore } from '@/store/useWebAuthStore';

const LANGUAGES = ['English', 'Hindi', 'Tamil', 'Telugu', 'Kannada', 'Bengali'];

type Stage = 'ready' | 'searching' | 'invited' | 'active' | 'ended';

export default function WebVideoChatPage() {
  const router = useRouter();
  const accessToken = useWebAuthStore((s) => s.accessToken);

  const [stage, setStage] = useState<Stage>('ready');
  const [languages, setLanguages] = useState<string[]>(['English']);

  const toggleLanguage = (lang: string) => {
    setLanguages((prev) => {
      if (prev.includes(lang)) {
        return prev.length > 1 ? prev.filter((item) => item !== lang) : prev;
      }
      return [...prev, lang];
    });
  };
  const [callId, setCallId] = useState<string | null>(null);
  const [partner, setPartner] = useState<{
    userId: string;
    displayName: string;
  } | null>(null);
  const [roomSession, setRoomSession] = useState<{
    roomName: string;
    livekitUrl: string;
    token: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    const socket = io(`${WEB_WS_BASE}/video-chat`, {
      auth: { token: accessToken },
      transports: ['websocket'],
    });

    socket.on(
      'video:match-found',
      (evt: { callId: string; partner: { userId: string; displayName: string } }) => {
        setCallId(evt.callId);
        setPartner(evt.partner);
        setStage('invited');
      }
    );

    socket.on(
      'video:session-ready',
      (evt: { roomName: string; livekitUrl: string; token: string }) => {
        setRoomSession(evt);
        setStage('active');
      }
    );

    socket.on('video:cancelled', () => {
      setCallId(null);
      setPartner(null);
      setStage('ready');
      setError('Partner skipped the invite.');
    });

    socket.on('video:ended', () => {
      setStage('ended');
    });

    return () => {
      socket.disconnect();
    };
  }, [accessToken]);

  const ensureMediaPermissions = async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return true;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      stream.getTracks().forEach((t) => t.stop());
      return true;
    } catch {
      setError(
        'Camera and microphone permissions are required for Random Video Chat.'
      );
      return false;
    }
  };

  const handleFindMatch = async () => {
    setError(null);
    const ok = await ensureMediaPermissions();
    if (!ok) return;

    setStage('searching');
    try {
      const res = await webApi.joinVideoQueue(languages);
      if (res.status === 'INVITED' && res.callId && res.partner) {
        setCallId(res.callId);
        setPartner(res.partner);
        setStage('invited');
      }
    } catch (err) {
      setStage('ready');
      setError((err as Error).message);
    }
  };

  const handleRespond = async (action: 'accept' | 'decline') => {
    if (!callId) return;
    try {
      const res = await webApi.respondVideoInvite(callId, action);
      if (action === 'decline' || res.status === 'CANCELLED') {
        setStage('ready');
        setCallId(null);
        setPartner(null);
      } else if (res.status === 'ACTIVE' && res.token && res.roomName && res.livekitUrl) {
        setRoomSession({
          roomName: res.roomName,
          livekitUrl: res.livekitUrl,
          token: res.token,
        });
        setStage('active');
      }
    } catch (err) {
      setError((err as Error).message);
    }
  };

  if (!accessToken) {
    return (
      <div className="max-w-lg mx-auto rounded-3xl border border-white/10 bg-[#191520] p-8 text-center space-y-4">
        <h1 className="text-xl font-bold">Sign in for Random Video Chat</h1>
        <Link
          href="/auth"
          className="inline-block rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-6 py-2.5 text-sm font-semibold"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Random Video Chat</h1>
          <p className="text-xs text-[#B8AEBB]">
            WebRTC video powered by LiveKit · Mutual accept required
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
          {error}
        </div>
      )}

      {stage === 'ready' && (
        <div className="rounded-3xl border border-[#FF3D71]/30 bg-[#191520] p-8 text-center space-y-6">
          <div className="mx-auto w-16 h-16 rounded-full bg-[#FF3D71]/15 border border-[#FF3D71]/40 flex items-center justify-center">
            <Video className="w-8 h-8 text-[#FF7EB3]" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold">Choose your conversation languages</h2>
            <p className="text-sm text-[#B8AEBB]">
              Select one or more languages — we match you with an available verified adult speaking any of them.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {LANGUAGES.map((l) => (
              <button
                key={l}
                onClick={() => toggleLanguage(l)}
                className={`px-4 py-2 rounded-full text-xs font-semibold border ${
                  languages.includes(l)
                    ? 'bg-[#FF3D71] border-[#FF3D71] text-white'
                    : 'bg-[#241C29] border-white/10 text-[#B8AEBB]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <button
            onClick={handleFindMatch}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-8 py-3.5 text-sm font-semibold shadow-lg"
          >
            <Sparkles className="w-4 h-4" />
            Find Match
          </button>
        </div>
      )}

      {stage === 'searching' && (
        <div className="rounded-3xl border border-white/10 bg-[#191520] p-12 text-center space-y-5">
          <div className="mx-auto w-20 h-20 rounded-full bg-[#FF3D71]/20 animate-pulse flex items-center justify-center">
            <Video className="w-8 h-8 text-[#FF7EB3]" />
          </div>
          <h2 className="text-xl font-bold">
            Searching for a {languages.join(', ')} match...
          </h2>
          <button
            onClick={async () => {
              await webApi.leaveVideoQueue(languages).catch(() => {});
              setStage('ready');
            }}
            className="rounded-full border border-white/15 bg-white/5 px-6 py-2 text-xs font-semibold"
          >
            Cancel Search
          </button>
        </div>
      )}

      {stage === 'invited' && (
        <div className="rounded-3xl border border-[#FF3D71]/40 bg-[#191520] p-10 text-center space-y-5">
          <h2 className="text-2xl font-bold">Match Found!</h2>
          <p className="text-sm text-[#B8AEBB]">
            <strong>{partner?.displayName}</strong> is ready to video chat.
          </p>
          <div className="flex justify-center gap-4">
            <button
              onClick={() => handleRespond('decline')}
              className="rounded-full border border-white/15 bg-white/5 px-6 py-2.5 text-sm font-semibold"
            >
              Skip
            </button>
            <button
              onClick={() => handleRespond('accept')}
              className="rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-8 py-2.5 text-sm font-semibold"
            >
              Accept & Join
            </button>
          </div>
        </div>
      )}

      {stage === 'active' && roomSession && (
        <div className="rounded-3xl border border-white/10 bg-[#191520] overflow-hidden">
          <div className="p-3 bg-[#241C29] flex items-center justify-between">
            <span className="text-xs font-semibold text-[#FF7EB3]">
              Live with {partner?.displayName}
            </span>
            <button
              onClick={async () => {
                if (callId) await webApi.endVideoSession(callId).catch(() => {});
                setStage('ended');
              }}
              className="rounded-full bg-red-500 px-4 py-1 text-xs font-semibold"
            >
              End Video Chat
            </button>
          </div>
          <div className="h-[520px]" data-lk-theme="default">
            <LiveKitRoom
              token={roomSession.token}
              serverUrl={roomSession.livekitUrl}
              connect={true}
              video={true}
              audio={true}
              onDisconnected={() => setStage('ended')}
            >
              <VideoConference />
            </LiveKitRoom>
          </div>
        </div>
      )}

      {stage === 'ended' && (
        <div className="rounded-3xl border border-white/10 bg-[#191520] p-10 text-center space-y-5">
          <h2 className="text-2xl font-bold">Video Chat Ended</h2>
          <p className="text-sm text-[#B8AEBB]">
            Would you like to connect with {partner?.displayName ?? 'them'} and
            continue in Chats?
          </p>
          <div className="flex justify-center gap-4">
            <button
              onClick={() => {
                setCallId(null);
                setPartner(null);
                setRoomSession(null);
                setStage('ready');
              }}
              className="rounded-full border border-white/15 bg-white/5 px-6 py-2.5 text-sm font-semibold"
            >
              Find Next
            </button>
            <button
              onClick={async () => {
                if (callId) {
                  const res = await webApi.connectAfterVideo(callId, true);
                  if (res.matched) {
                    router.push('/chats');
                    return;
                  }
                }
                setStage('ready');
              }}
              className="rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-8 py-2.5 text-sm font-semibold"
            >
              Connect & Chat
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
