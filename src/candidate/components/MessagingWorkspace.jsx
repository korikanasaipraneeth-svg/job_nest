import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { Search, Send, Paperclip, Smile, CheckCheck, Star, Building2, MessageSquare } from 'lucide-react';

export default function MessagingWorkspace({ apiFetch, candidateId, token }) {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All'); // All | Unread | Starred
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [typingConvId, setTypingConvId] = useState(null);
  const [sending, setSending] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const socketRef = useRef(null);
  const bottomRef = useRef(null);

  // 1. Load conversations
  useEffect(() => {
    apiFetch('/api/messages/conversations')
      .then((d) => {
        const list = d.conversations || [];
        setConversations(list);
        if (list.length > 0 && !activeId) {
          setActiveId(list[0].id);
        }
      })
      .catch(() => {});
  }, [apiFetch]);

  // 2. Connect Socket.IO
  useEffect(() => {
    const socket = io(window.location.origin, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('receive_message', (msg) => {
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
    });
    socket.on('typing_start', ({ conversationId }) => setTypingConvId(conversationId));
    socket.on('typing_stop', () => setTypingConvId(null));
    socket.on('conversation_updated', ({ conversationId, lastMessage, lastMessageAt }) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === conversationId ? { ...c, lastMessage, lastMessageAt } : c))
      );
    });

    return () => {
      socket.disconnect();
    };
  }, [token]);

  // 3. Load messages when activeId changes
  useEffect(() => {
    if (!activeId) return;
    socketRef.current?.emit('join_conversation', activeId);
    apiFetch(`/api/messages/conversations/${activeId}/messages`)
      .then((d) => setMessages(d.messages || []))
      .catch(() => {});
  }, [activeId, apiFetch]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const activeConv = conversations.find((c) => c.id === activeId);

  const filteredConversations = conversations.filter((c) => {
    if (filter === 'Unread' && !(c.unreadCount > 0)) return false;
    if (filter === 'Starred' && !c.starred) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        c.participantName?.toLowerCase().includes(q) ||
        c.lastMessage?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleSend = async (e) => {
    e.preventDefault();
    if ((!text.trim() && !attachment) || !activeId || sending) return;
    setSending(true);
    try {
      const res = await apiFetch(`/api/messages/conversations/${activeId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ text: text.trim(), attachment }),
      });
      if (res?.message) {
        setMessages((prev) => (prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]));
      }
      setText('');
      setAttachment(null);
      socketRef.current?.emit('typing_stop', { conversationId: activeId });
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="cp-card"
      style={{
        padding: 0,
        overflow: 'hidden',
        display: 'grid',
        gridTemplateColumns: '280px minmax(0, 1fr) 240px',
        minHeight: 520,
      }}
    >
      {/* LEFT PANEL: Conversations */}
      <div style={{ borderRight: '1px solid var(--cp-border)', display: 'flex', flexDirection: 'column', background: '#FFFFFF' }}>
        <div style={{ padding: 14, borderBottom: '1px solid var(--cp-border)' }}>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <MessageSquare size={16} color="var(--cp-primary)" /> Messaging
          </div>
          <div style={{ position: 'relative', marginBottom: 10 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--cp-text-muted)' }} />
            <input
              className="cp-input"
              placeholder="Search messages..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 30, fontSize: 13 }}
            />
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {['All', 'Unread', 'Starred'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`cp-btn cp-btn-sm ${filter === f ? 'cp-btn-primary' : 'cp-btn-secondary'}`}
                style={{ fontSize: 11.5, padding: '4px 10px' }}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {filteredConversations.map((c) => {
            const isActive = c.id === activeId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveId(c.id)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '12px 14px',
                  border: 'none',
                  borderBottom: '1px solid var(--cp-border)',
                  background: isActive ? '#EEF2FF' : '#FFFFFF',
                  cursor: 'pointer',
                  display: 'flex',
                  gap: 10,
                  alignItems: 'flex-start',
                }}
              >
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: 14,
                    }}
                  >
                    {(c.participantName || 'U').slice(0, 1).toUpperCase()}
                  </div>
                  {c.online && (
                    <span style={{ position: 'absolute', right: 0, bottom: 0, width: 10, height: 10, borderRadius: '50%', background: '#16a34a', border: '2px solid #fff' }} />
                  )}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--cp-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {c.participantName}
                    </span>
                    {c.starred && <Star size={12} color="#f59e0b" fill="#f59e0b" />}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--cp-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}>
                    {c.lastMessage || 'No messages yet'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* MIDDLE PANEL: Active Chat */}
      <div style={{ display: 'flex', flexDirection: 'column', background: '#F8FAFC' }}>
        {activeConv ? (
          <>
            <div style={{ padding: '12px 18px', background: '#FFFFFF', borderBottom: '1px solid var(--cp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>{activeConv.participantName}</div>
                <div style={{ fontSize: 12, color: activeConv.online ? '#16a34a' : 'var(--cp-text-muted)' }}>
                  {typingConvId === activeConv.id ? 'Typing...' : activeConv.online ? '● Online' : 'Offline'}
                </div>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {messages.map((m) => {
                const isMine = m.senderId === candidateId || m.senderName === 'You';
                return (
                  <div key={m.id} style={{ display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start' }}>
                    <div
                      style={{
                        maxWidth: '75%',
                        padding: '10px 14px',
                        borderRadius: 12,
                        background: isMine ? '#4F46E5' : '#FFFFFF',
                        color: isMine ? '#FFFFFF' : 'var(--cp-text)',
                        border: isMine ? 'none' : '1px solid var(--cp-border)',
                        fontSize: 13.5,
                        lineHeight: 1.45,
                      }}
                    >
                      {m.text && <div>{m.text}</div>}
                      {m.attachment && (
                        <div style={{ marginTop: 6, fontSize: 12, opacity: 0.9 }}>📎 {m.attachment.name}</div>
                      )}
                      <div style={{ fontSize: 10.5, opacity: 0.75, marginTop: 4, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 4 }}>
                        <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        {isMine && <CheckCheck size={12} />}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={handleSend} style={{ position: 'relative', padding: 12, background: '#FFFFFF', borderTop: '1px solid var(--cp-border)', display: 'flex', alignItems: 'center', gap: 8 }}>
              {showEmojiPicker && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: 58,
                    left: 12,
                    background: '#FFFFFF',
                    border: '1px solid var(--cp-border)',
                    borderRadius: 12,
                    padding: 10,
                    boxShadow: '0 10px 28px rgba(15, 23, 42, 0.14)',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(6, 1fr)',
                    gap: 6,
                    zIndex: 30,
                  }}
                >
                  {['👍', '😊', '🎉', '🚀', '👏', '💼', '🙌', '❤️', '🔥', '✅', '💡', '👋'].map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => {
                        setText((prev) => `${prev}${em}`);
                        setShowEmojiPicker(false);
                      }}
                      style={{ fontSize: 18, padding: 4, border: 'none', background: 'transparent', cursor: 'pointer', borderRadius: 6 }}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => setShowEmojiPicker((prev) => !prev)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--cp-text-muted)' }}
                title="Emoji"
              >
                <Smile size={18} />
              </button>
              <label style={{ cursor: 'pointer', color: 'var(--cp-text-muted)', display: 'inline-flex' }} title="Attach file">
                <Paperclip size={18} />
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setAttachment({ name: f.name, type: f.type });
                  }}
                />
              </label>
              <input
                className="cp-input"
                placeholder={attachment ? `Attached: ${attachment.name} — write a message...` : 'Write a message...'}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  socketRef.current?.emit('typing_start', { conversationId: activeId });
                }}
                style={{ flex: 1 }}
              />
              <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm" disabled={sending || (!text.trim() && !attachment)}>
                <Send size={14} /> Send
              </button>
            </form>
          </>
        ) : (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--cp-text-muted)' }}>Select a conversation</div>
        )}
      </div>

      {/* RIGHT PANEL: Recipient Details */}
      <div style={{ borderLeft: '1px solid var(--cp-border)', padding: 16, background: '#FFFFFF' }}>
        {activeConv && (
          <div style={{ display: 'grid', gap: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--cp-text-muted)' }}>Recipient Profile</div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>{activeConv.participantName}</div>
            <div style={{ fontSize: 12.5, color: 'var(--cp-text-muted)' }}>{activeConv.participantRole}</div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
              <Building2 size={14} color="var(--cp-primary)" /> {activeConv.company}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
