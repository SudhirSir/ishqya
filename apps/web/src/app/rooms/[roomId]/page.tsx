'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ControlBar,
  LiveKitRoom,
  RoomAudioRenderer,
} from '@livekit/components-react';
import { Hand, Send } from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import { WEB_WS_BASE, webApi } from '@/lib/api';
import { useWebAuthStore } from '@/store/useWebAuthStore';

export default function WebRoomDetailPage() {
  const params = useParams<{ roomId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const roomId = params.roomId;

  const accessToken = useWebAuthStore((s) => s.accessToken);
  const myUserId = useWebAuthStore((s) => s.userId);

  const [lkSession, setLkSession] = useState<{
    token: string;
    livekitUrl: string;
  } | null>(null);
  const [handRaised, setHandRaised] = useState(false);
  const [chatText, setChatText] = useState('');
  const [chatMessages, setChatMessages] = useState<
    { id: string; senderName: string; text: string }[]
  >([]);
  const socketRef = useRef<Socket | null>(null);

  const roomQuery = useQuery({
    queryKey: ['web-room-detail', roomId, accessToken],
    queryFn: () => webApi.getRoomDetails(roomId),
    enabled: Boolean(accessToken && roomId),
  });

  useEffect(() => {
    if (!accessToken || !roomId) return;

    webApi
      .joinRoom(roomId)
      .then((res) => setLkSession({ token: res.token, livekitUrl: res.livekitUrl }))
      .catch(() => {});

    const socket = io(`${WEB_WS_BASE}/rooms`, {
      auth: { token: accessToken },
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      socket.emit('room:join', { roomId });
    });

    socket.on('room:updated', () => {
      queryClient.invalidateQueries({ queryKey: ['web-room-detail', roomId] });
    });

    socket.on('room:ended', () => {
      router.push('/rooms');
    });

    socket.on('room:chat-message', (msg) => {
      setChatMessages((prev) => [...prev.slice(-40), msg]);
    });

    socketRef.current = socket;
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [accessToken, queryClient, roomId, router]);

  const room = roomQuery.data;
  const members = room?.members ?? [];
  const isHost = room?.hostId === myUserId;

  const handleLeave = async () => {
    if (isHost) {
      await webApi.endRoom(roomId).catch(() => {});
    } else {
      await webApi.leaveRoom(roomId).catch(() => {});
    }
    router.push('/rooms');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs text-[#FF7EB3] font-semibold">
            {room?.category} · {room?.language}
          </span>
          <h1 className="text-2xl font-bold">{room?.title ?? 'Live Audio Room'}</h1>
        </div>
        <button
          onClick={handleLeave}
          className="rounded-full bg-red-500/20 border border-red-500/40 px-4 py-2 text-xs font-semibold text-red-300"
        >
          {isHost ? 'End Room' : 'Leave Room'}
        </button>
      </div>

      {lkSession && (
        <div className="rounded-2xl border border-white/10 bg-[#191520] p-4" data-lk-theme="default">
          <LiveKitRoom
            token={lkSession.token}
            serverUrl={lkSession.livekitUrl}
            connect={true}
            audio={true}
            video={false}
          >
            <RoomAudioRenderer />
            <ControlBar controls={{ camera: false, screenShare: false }} />
          </LiveKitRoom>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-3xl border border-white/10 bg-[#191520] p-5 space-y-3">
          <h2 className="text-xs font-semibold text-[#B8AEBB]">
            PARTICIPANTS ({members.length})
          </h2>
          <div className="flex flex-wrap gap-3">
            {members.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl bg-[#241C29] px-3.5 py-2 text-xs"
              >
                <p className="font-semibold">
                  {m.displayName} {m.handRaised ? '✋' : ''}
                </p>
                <p className="text-[10px] text-[#FF7EB3]">{m.role}</p>
              </div>
            ))}
          </div>
          {!isHost && (
            <button
              onClick={async () => {
                const next = !handRaised;
                setHandRaised(next);
                await webApi.raiseHand(roomId, next).catch(() => {});
              }}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold ${
                handRaised ? 'bg-[#FF3D71]' : 'bg-white/10'
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
              {handRaised ? 'Lower Hand' : 'Raise Hand'}
            </button>
          )}
        </div>

        <div className="rounded-3xl border border-white/10 bg-[#191520] p-5 flex flex-col gap-3 h-72">
          <h2 className="text-xs font-semibold text-[#B8AEBB]">ROOM CHAT</h2>
          <div className="flex-1 overflow-y-auto space-y-1.5 text-xs">
            {chatMessages.map((m) => (
              <p key={m.id}>
                <strong className="text-[#FF7EB3]">{m.senderName}: </strong>
                <span className="text-[#B8AEBB]">{m.text}</span>
              </p>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatText.trim() || !socketRef.current) return;
              socketRef.current.emit('room:chat', {
                roomId,
                senderName: 'Web Member',
                text: chatText.trim(),
              });
              setChatText('');
            }}
            className="flex gap-2"
          >
            <input
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Say something..."
              className="flex-1 rounded-full bg-[#241C29] border border-white/10 px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              className="w-8 h-8 rounded-full bg-[#FF3D71] flex items-center justify-center"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
