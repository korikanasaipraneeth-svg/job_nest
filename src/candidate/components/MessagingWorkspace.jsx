import { useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import {
  Search,
  Send,
  Paperclip,
  Image as ImageIcon,
  Smile,
  CheckCheck,
  Star,
  MoreHorizontal,
  SquarePen,
  ArrowLeft,
  X,
  FileText,
  Sparkles,
  MessageSquare,
} from 'lucide-react';

const FILTER_TABS = ['Focused', 'Jobs', 'Unread', 'Connections', 'Starred'];

const EMOJI_LIST = ['👍', '🙌', '🎉', '💼', '🚀', '✅', '😊', '🙏', '🔥', '💡', '📅', '🤝'];

const QUICK_GIFS = [
  { id: 'gif-1', label: 'Thank you!', emoji: '🙏✨' },
  { id: 'gif-2', label: 'Excited!', emoji: '🚀🎉' },
  { id: 'gif-3', label: 'Sounds good!', emoji: '👍✅' },
  { id: 'gif-4', label: 'Looking forward!', emoji: '🤝💼' },
];

function formatSidebarTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function formatDateSeparator(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return 'TODAY';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'YESTERDAY';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' }).toUpperCase();
}

export default function MessagingWorkspace({ apiFetch, candidateId, token }) {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [mobileView, setMobileView] = useState('list'); // 'list' | 'chat'
  const [messages, setMessages] = useState([]);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('Focused');
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [typingConvId, setTypingConvId] = useState(null);
  const [sending, setSending] = useState(false);

  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [showChatMenu, setShowChatMenu] = useState(false);
  const [showComposeModal, setShowComposeModal] = useState(false);

  const socketRef = useRef(null);
  const bottomRef = useRef(null);
  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);

  // 1. Load conversations
  useEffect(() => {
    let active = true;
    setLoadingConvs(true);
    apiFetch('/api/messages/conversations')
      .then((d) => {
        if (!active) return;
        const list = d.conversations || [];
        setConversations(list);
        if (list.length > 0 && !activeId) {
          setActiveId(list[0].id);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load conversations.');
      })
      .finally(() => {
        if (active) setLoadingConvs(false);
      });
    return () => {
      active = false;
    };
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
    let active = true;
    setLoadingMsgs(true);
    socketRef.current?.emit('join_conversation', activeId);
    apiFetch(`/api/messages/conversations/${activeId}/messages`)
      .then((d) => {
        if (!active) return;
        setMessages(d.messages || []);
        setConversations((prev) =>
          prev.map((c) => (c.id === activeId ? { ...c, unreadCount: 0 } : c))
        );
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingMsgs(false);
      });
    return () => {
      active = false;
    };
  }, [activeId, apiFetch]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeId) || null,
    [conversations, activeId]
  );

  const filteredConversations = useMemo(() => {
    return conversations.filter((c) => {
      if (filter === 'Unread' && !(c.unreadCount > 0)) return false;
      if (filter === 'Starred' && !c.starred) return false;
      if (filter === 'Jobs') {
        const hay = `${c.participantRole || ''} ${c.company || ''} ${c.lastMessage || ''}`.toLowerCase();
        if (!hay.includes('recruiter') && !hay.includes('hiring') && !hay.includes('role') && !hay.includes('job')) {
          return false;
        }
      }
      if (filter === 'Connections' && (c.company || '').toLowerCase() === 'jobnest') {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.participantName?.toLowerCase().includes(q) ||
          c.company?.toLowerCase().includes(q) ||
          c.lastMessage?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [conversations, filter, search]);

  const handleSelectConversation = (convId) => {
    setActiveId(convId);
    setMobileView('chat');
    setShowChatMenu(false);
  };

  const handleToggleStar = async (e, convId) => {
    e?.stopPropagation();
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, starred: !c.starred } : c))
    );
    try {
      await apiFetch(`/api/messages/conversations/${convId}/star`, {
        method: 'PATCH',
      });
    } catch {
      // revert on failure
    }
  };

  const handleFileAttach = (e, kind) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Attachment must be under 5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAttachment({
        kind,
        name: file.name,
        mimeType: file.type,
        dataUrl: reader.result,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const sendMessage = async (overrideText = null) => {
    const finalText = overrideText !== null ? overrideText : text.trim();
    if ((!finalText && !attachment) || !activeId || sending) return;
    setSending(true);
    setError('');
    try {
      const res = await apiFetch(`/api/messages/conversations/${activeId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ text: finalText, attachment }),
      });
      if (res?.message) {
        setMessages((prev) =>
          prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]
        );
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeId
              ? {
                  ...c,
                  lastMessage: res.message.text || attachment?.name || 'Attachment',
                  lastMessageAt: res.message.createdAt,
                }
              : c
          )
        );
      }
      if (overrideText === null) setText('');
      setAttachment(null);
      setShowEmojiPicker(false);
      setShowGifPicker(false);
      socketRef.current?.emit('typing_stop', { conversationId: activeId });
    } catch (err) {
      setError(err.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleComposerKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="jn-msg-shell">
      <div className={`jn-msg-card ${mobileView === 'chat' ? 'mobile-chat-open' : ''}`}>
        {/* LEFT COLUMN: 340px SIDEBAR */}
        <aside className="jn-msg-sidebar">
          <div className="jn-msg-header">
            <div className="jn-msg-header-top">
              <h2 className="jn-msg-title">Messaging</h2>
              <div className="jn-msg-header-actions">
                <div style={{ position: 'relative' }}>
                  <button
                    type="button"
                    className="jn-msg-icon-btn"
                    aria-label="More messaging options"
                    onClick={() => setShowHeaderMenu((s) => !s)}
                  >
                    <MoreHorizontal size={18} />
                  </button>
                  {showHeaderMenu && (
                    <div className="jn-msg-dropdown">
                      <button
                        type="button"
                        onClick={() => {
                          setFilter('Unread');
                          setShowHeaderMenu(false);
                        }}
                      >
                        Show unread only
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFilter('Focused');
                          setSearch('');
                          setShowHeaderMenu(false);
                        }}
                      >
                        Reset filters
                      </button>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="jn-msg-icon-btn"
                  aria-label="Compose new message"
                  title="New message"
                  onClick={() => setShowComposeModal(true)}
                >
                  <SquarePen size={17} />
                </button>
              </div>
            </div>

            <div className="jn-msg-search-wrap">
              <Search size={15} className="jn-msg-search-icon" />
              <input
                type="text"
                className="jn-msg-search-input"
                placeholder="Search messages"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="jn-msg-clear-btn"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="jn-msg-filters">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={`jn-msg-pill ${filter === tab ? 'active' : ''}`}
                  onClick={() => setFilter(tab)}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="jn-msg-conv-list">
            {loadingConvs ? (
              <div className="jn-msg-empty-side">Loading conversations...</div>
            ) : filteredConversations.length === 0 ? (
              <div className="jn-msg-empty-side">
                No conversations match &ldquo;{filter}&rdquo;.
              </div>
            ) : (
              filteredConversations.map((c) => {
                const isActive = c.id === activeId;
                const initial = (c.participantName || 'C').charAt(0).toUpperCase();
                return (
                  <div
                    key={c.id}
                    role="button"
                    tabIndex={0}
                    className={`jn-msg-conv-item ${isActive ? 'active' : ''}`}
                    onClick={() => handleSelectConversation(c.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSelectConversation(c.id);
                    }}
                  >
                    <div className="jn-msg-avatar-wrap">
                      <div className="jn-msg-avatar">{initial}</div>
                      {c.online && <span className="jn-msg-online-dot" />}
                    </div>

                    <div className="jn-msg-conv-body">
                      <div className="jn-msg-conv-row">
                        <span className="jn-msg-conv-name">{c.participantName}</span>
                        <span className="jn-msg-conv-time">
                          {formatSidebarTime(c.lastMessageAt)}
                        </span>
                      </div>
                      {c.company && (
                        <div className="jn-msg-conv-company">{c.company}</div>
                      )}
                      <div className="jn-msg-conv-preview-row">
                        <span className="jn-msg-conv-preview">
                          {c.lastMessage || 'No messages yet'}
                        </span>
                        <div className="jn-msg-conv-badges">
                          {c.unreadCount > 0 && (
                            <span className="jn-msg-unread-badge">{c.unreadCount}</span>
                          )}
                          <button
                            type="button"
                            className={`jn-msg-star-btn ${c.starred ? 'starred' : ''}`}
                            aria-label={c.starred ? 'Unstar conversation' : 'Star conversation'}
                            onClick={(e) => handleToggleStar(e, c.id)}
                          >
                            <Star size={14} fill={c.starred ? '#F59E0B' : 'none'} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* RIGHT COLUMN: CONVERSATION PANEL */}
        <section className="jn-msg-main">
          {!activeConv ? (
            <div className="jn-msg-empty-main">
              <MessageSquare size={36} color="var(--cp-primary)" />
              <h3>Select a conversation</h3>
              <p>Choose a recruiter, company, or support thread to view messages.</p>
            </div>
          ) : (
            <>
              {/* CHAT HEADER */}
              <div className="jn-msg-chat-header">
                <div className="jn-msg-chat-header-left">
                  <button
                    type="button"
                    className="jn-msg-back-btn"
                    aria-label="Back to conversations"
                    onClick={() => setMobileView('list')}
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <div className="jn-msg-avatar-wrap">
                    <div className="jn-msg-avatar sm">
                      {(activeConv.participantName || 'C').charAt(0).toUpperCase()}
                    </div>
                    {activeConv.online && <span className="jn-msg-online-dot" />}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="jn-msg-chat-name">{activeConv.participantName}</div>
                    <div className="jn-msg-chat-status">
                      {activeConv.online ? 'Online' : 'Offline'}
                      {activeConv.participantRole ? ` • ${activeConv.participantRole}` : ''}
                      {activeConv.company ? ` • ${activeConv.company}` : ''}
                    </div>
                  </div>
                </div>

                <div className="jn-msg-chat-header-right">
                  <button
                    type="button"
                    className={`jn-msg-icon-btn ${activeConv.starred ? 'starred' : ''}`}
                    aria-label="Star conversation"
                    onClick={(e) => handleToggleStar(e, activeConv.id)}
                  >
                    <Star size={17} fill={activeConv.starred ? '#F59E0B' : 'none'} />
                  </button>
                  <div style={{ position: 'relative' }}>
                    <button
                      type="button"
                      className="jn-msg-icon-btn"
                      aria-label="Conversation options"
                      onClick={() => setShowChatMenu((s) => !s)}
                    >
                      <MoreHorizontal size={18} />
                    </button>
                    {showChatMenu && (
                      <div className="jn-msg-dropdown">
                        <button
                          type="button"
                          onClick={(e) => {
                            handleToggleStar(e, activeConv.id);
                            setShowChatMenu(false);
                          }}
                        >
                          {activeConv.starred ? 'Remove star' : 'Star conversation'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowChatMenu(false);
                          }}
                        >
                          Mark as read
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* MESSAGES HISTORY */}
              <div className="jn-msg-history">
                {loadingMsgs ? (
                  <div className="jn-msg-empty-side">Loading messages...</div>
                ) : messages.length === 0 ? (
                  <div className="jn-msg-empty-main">
                    <Sparkles size={28} color="var(--cp-primary)" />
                    <h3>Start a Conversation</h3>
                    <p>Send a message to {activeConv.participantName} to begin your chat.</p>
                  </div>
                ) : (
                  messages.map((msg, idx) => {
                    const isMine = msg.senderId === candidateId || msg.senderName === 'You';
                    const prevMsg = idx > 0 ? messages[idx - 1] : null;
                    const currDate = formatDateSeparator(msg.createdAt);
                    const prevDate = prevMsg ? formatDateSeparator(prevMsg.createdAt) : '';
                    const showDate = currDate !== prevDate;

                    return (
                      <div key={msg.id}>
                        {showDate && (
                          <div className="jn-msg-date-sep">
                            <span>{currDate}</span>
                          </div>
                        )}
                        <div className={`jn-msg-bubble-row ${isMine ? 'mine' : 'theirs'}`}>
                          <div className={`jn-msg-bubble ${isMine ? 'mine' : 'theirs'}`}>
                            {!isMine && (
                              <div className="jn-msg-bubble-sender">{msg.senderName}</div>
                            )}
                            {msg.text && <div className="jn-msg-bubble-text">{msg.text}</div>}
                            {msg.attachment?.dataUrl && (
                              <div className="jn-msg-bubble-attach">
                                {msg.attachment.kind === 'image' ? (
                                  <img
                                    src={msg.attachment.dataUrl}
                                    alt={msg.attachment.name || 'Image'}
                                  />
                                ) : (
                                  <a
                                    href={msg.attachment.dataUrl}
                                    download={msg.attachment.name || 'attachment'}
                                    className="jn-msg-file-link"
                                  >
                                    <FileText size={14} /> {msg.attachment.name || 'Attachment'}
                                  </a>
                                )}
                              </div>
                            )}
                            <div className="jn-msg-bubble-meta">
                              <span>
                                {new Date(msg.createdAt).toLocaleTimeString([], {
                                  hour: 'numeric',
                                  minute: '2-digit',
                                })}
                              </span>
                              {isMine && (
                                <CheckCheck
                                  size={13}
                                  color={msg.status === 'read' ? '#8B5CF6' : 'currentColor'}
                                />
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}

                {typingConvId === activeId && (
                  <div className="jn-msg-typing">{activeConv.participantName} is typing...</div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* FIXED BOTTOM COMPOSER */}
              <div className="jn-msg-composer">
                {error && <div className="jn-msg-error">{error}</div>}

                {attachment && (
                  <div className="jn-msg-attach-preview">
                    <span>
                      <FileText size={13} /> {attachment.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachment(null)}
                      aria-label="Remove attachment"
                    >
                      <X size={13} />
                    </button>
                  </div>
                )}

                <textarea
                  className="jn-msg-textarea"
                  rows={2}
                  placeholder="Write a message... (Enter to send, Shift+Enter for new line)"
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    socketRef.current?.emit('typing_start', { conversationId: activeId });
                  }}
                  onKeyDown={handleComposerKeyDown}
                />

                {showEmojiPicker && (
                  <div className="jn-msg-popover">
                    {EMOJI_LIST.map((em) => (
                      <button
                        key={em}
                        type="button"
                        className="jn-msg-emoji-btn"
                        onClick={() => setText((t) => t + em)}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}

                {showGifPicker && (
                  <div className="jn-msg-popover gifs">
                    {QUICK_GIFS.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        className="jn-msg-gif-btn"
                        onClick={() => sendMessage(`${g.label} ${g.emoji}`)}
                      >
                        <span>{g.emoji}</span> {g.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="jn-msg-composer-bar">
                  <div className="jn-msg-composer-tools">
                    <button
                      type="button"
                      className="jn-msg-icon-btn"
                      title="Upload image"
                      onClick={() => imageInputRef.current?.click()}
                    >
                      <ImageIcon size={17} />
                    </button>
                    <button
                      type="button"
                      className="jn-msg-icon-btn"
                      title="Attach file"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Paperclip size={17} />
                    </button>
                    <button
                      type="button"
                      className="jn-msg-gif-pill"
                      title="Send quick GIF reaction"
                      onClick={() => {
                        setShowGifPicker((s) => !s);
                        setShowEmojiPicker(false);
                      }}
                    >
                      GIF
                    </button>
                    <button
                      type="button"
                      className="jn-msg-icon-btn"
                      title="Insert emoji"
                      onClick={() => {
                        setShowEmojiPicker((s) => !s);
                        setShowGifPicker(false);
                      }}
                    >
                      <Smile size={17} />
                    </button>
                  </div>

                  <button
                    type="button"
                    className="jn-msg-send-btn"
                    disabled={sending || (!text.trim() && !attachment)}
                    onClick={() => sendMessage()}
                  >
                    <Send size={14} /> {sending ? 'Sending...' : 'Send'}
                  </button>
                </div>

                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => handleFileAttach(e, 'image')}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  hidden
                  onChange={(e) => handleFileAttach(e, 'file')}
                />
              </div>
            </>
          )}
        </section>
      </div>

      {/* COMPOSE MODAL */}
      {showComposeModal && (
        <div className="jn-msg-modal-backdrop" onClick={() => setShowComposeModal(false)}>
          <div className="jn-msg-modal" onClick={(e) => e.stopPropagation()}>
            <div className="jn-msg-modal-header">
              <strong>New Message</strong>
              <button
                type="button"
                className="jn-msg-icon-btn"
                onClick={() => setShowComposeModal(false)}
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: 13, color: 'var(--cp-text-muted)', marginBottom: 12 }}>
              Select a recruiter or support contact to start messaging:
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="jn-msg-modal-item"
                  onClick={() => {
                    handleSelectConversation(c.id);
                    setShowComposeModal(false);
                  }}
                >
                  <strong>{c.participantName}</strong>
                  <span>{c.company || c.participantRole}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
