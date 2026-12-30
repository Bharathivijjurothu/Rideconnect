import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { FiHeart, FiMessageCircle, FiSend, FiUsers } from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import { Avatar } from '../components/common/CommonUI';
import api from '../services/api';
import { getSocket } from '../services/socket';

export default function ChatPage() {
  const { user } = useSelector((s) => s.auth);
  const [params, setParams] = useSearchParams();
  const [rideRooms, setRideRooms] = useState([]);
  const [communityRooms, setCommunityRooms] = useState([]);
  const [active, setActive] = useState(() => {
    const ct = params.get('channelType');
    const cid = params.get('channelId');
    return ct && cid ? { channelType: ct, channelId: cid } : null;
  });
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    api.get('/chat/rooms')
      .then((r) => {
        setRideRooms(r.data.rideRooms || []);
        setCommunityRooms(r.data.communityRooms || []);
        if (!active) {
          const first = r.data.rideRooms?.[0] || r.data.communityRooms?.[0];
          if (first) setActive({ channelType: first.channelType, channelId: first.channelId, title: first.title, womenOnly: first.womenOnly });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!active) return;
    api.get(`/chat/${active.channelType}/${active.channelId}/messages`)
      .then((r) => setMessages(r.data.messages || []))
      .catch(() => setMessages([]));

    const socket = getSocket();
    if (!socket) return;
    const joinEvent = active.channelType === 'ride' ? 'ride:join' : 'community:join';
    const leaveEvent = active.channelType === 'ride' ? 'ride:leave' : 'community:leave';
    const idPayload = active.channelType === 'ride' ? { rideId: active.channelId } : { communityId: active.channelId };
    socket.emit(joinEvent, idPayload);

    const onMsg = (msg) => {
      if (msg.channelId === active.channelId && msg.channelType === active.channelType) {
        setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      }
    };
    socket.on('chat:message', onMsg);
    return () => {
      socket.emit(leaveEvent, idPayload);
      socket.off('chat:message', onMsg);
    };
  }, [active?.channelType, active?.channelId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !active) return;
    const draft = text.trim();
    setText('');
    try {
      const { data } = await api.post(`/chat/${active.channelType}/${active.channelId}/messages`, { text: draft });
      setMessages((prev) => (prev.some((m) => m._id === data.message._id) ? prev : [...prev, data.message]));
    } catch {
      // silent
    }
  };

  const selectRoom = (room) => {
    setActive(room);
    setParams({ channelType: room.channelType, channelId: room.channelId });
  };

  const isWomenRoom = Boolean(active?.womenOnly);

  return (
    <DashboardLayout title="Messages" subtitle="Real-time Socket.IO chat with co-travellers and trusted communities.">
      <div className="row g-3" style={{ minHeight: '65vh' }}>
        {/* Rooms List */}
        <div className="col-lg-4">
          <div className="rc-card p-3 h-100">
            <div className="small fw-bold rc-text-muted px-2 mb-2">RIDE CHATS</div>
            {rideRooms.length === 0 ? (
              <div className="small rc-text-muted px-2 mb-3">No active ride chats yet.</div>
            ) : (
              rideRooms.map((r) => (
                <button
                  key={r.channelId}
                  type="button"
                  onClick={() => selectRoom(r)}
                  className={`w-100 btn text-start rounded-3 p-2 px-3 mb-1 border-0 ${
                    active?.channelId === r.channelId ? (r.womenOnly ? 'rc-women-soft' : 'rc-mint-deep') : ''
                  }`}
                >
                  <div className="fw-semibold small d-flex align-items-center gap-1">
                    {r.womenOnly && <FiHeart size={12} color="#19171c" />}
                    <span className="text-truncate">{r.title}</span>
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.73rem' }}>{r.subtitle}</div>
                </button>
              ))
            )}

            <div className="small fw-bold rc-text-muted px-2 mt-3 mb-2 d-flex align-items-center gap-1"><FiUsers size={12} /> COMMUNITY CHATS</div>
            {communityRooms.length === 0 ? (
              <div className="small rc-text-muted px-2">Join a community to chat.</div>
            ) : (
              communityRooms.map((r) => (
                <button
                  key={r.channelId}
                  type="button"
                  onClick={() => selectRoom(r)}
                  className={`w-100 btn text-start rounded-3 p-2 px-3 mb-1 border-0 ${
                    active?.channelId === r.channelId ? (r.womenOnly ? 'rc-women-soft' : 'rc-mint-deep') : ''
                  }`}
                >
                  <div className="fw-semibold small d-flex align-items-center gap-1">
                    {r.womenOnly && <FiHeart size={12} color="#19171c" />}
                    <span className="text-truncate">{r.title}</span>
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.73rem' }}>{r.subtitle}</div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Active Chat Thread */}
        <div className="col-lg-8">
          <div className={`${isWomenRoom ? 'rc-women-card rc-women-theme' : 'rc-card'} d-flex flex-column h-100 overflow-hidden`} style={{ minHeight: 480 }}>
            <div className="p-3 border-bottom bg-white d-flex align-items-center justify-content-between">
              <div className="fw-bold d-flex align-items-center gap-2">
                <FiMessageCircle color={isWomenRoom ? '#19171c' : '#19171c'} />
                {active?.title || 'Select a conversation'}
              </div>
              {isWomenRoom && <span className="rc-badge-women"><FiHeart size={11} /> Women-Only</span>}
            </div>

            <div className="flex-grow-1 p-3 overflow-auto" style={{ maxHeight: 420 }}>
              {messages.length === 0 ? (
                <div className="text-center rc-text-muted small py-5">Say hello and coordinate pickup details!</div>
              ) : (
                messages.map((m) => {
                  const mine = m.sender?._id === user?._id;
                  return (
                    <div key={m._id} className={`d-flex gap-2 mb-3 ${mine ? 'justify-content-end' : ''}`}>
                      {!mine && <Avatar user={m.sender} size={30} women={isWomenRoom} />}
                      <div className={`rc-chat-bubble ${mine ? 'mine' : 'theirs'}`}>
                        {!mine && <div className="fw-bold mb-1" style={{ fontSize: '0.72rem', opacity: 0.78 }}>{m.sender?.fullName}</div>}
                        <div>{m.text}</div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={endRef} />
            </div>

            <form onSubmit={handleSend} className="p-3 border-top bg-white d-flex gap-2">
              <input
                className="form-control rc-input"
                placeholder="Type a message..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={!active}
              />
              <button type="submit" className={isWomenRoom ? 'btn-rc-rose px-4' : 'btn-rc-primary px-4'} disabled={!active}>
                <FiSend size={15} />
              </button>
            </form>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
