import express from 'express';
import crypto from 'crypto';

function ensureMessagingCollections(db) {
  db.conversations ||= [
    {
      id: 'conv-recruiter-1',
      participants: ['recruiter-tcs', 'candidate'],
      participantName: 'Priya Sharma (TCS Digital)',
      participantRole: 'Senior Technical Recruiter',
      company: 'TCS Digital',
      starred: true,
      unreadCount: 1,
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'conv-support-1',
      participants: ['support-jobnest', 'candidate'],
      participantName: 'JobNest Career Support',
      participantRole: 'Candidate Success Team',
      company: 'JobNest',
      starred: false,
      unreadCount: 0,
      updatedAt: new Date(Date.now() - 3600000).toISOString(),
    },
  ];
  db.messages ||= [
    {
      id: 'msg-1',
      conversationId: 'conv-recruiter-1',
      senderId: 'recruiter-tcs',
      senderName: 'Priya Sharma (TCS Digital)',
      text: 'Hi! Your profile matched our Senior Frontend Engineer role. Are you available for a quick technical discussion?',
      status: 'delivered',
      createdAt: new Date(Date.now() - 1800000).toISOString(),
    },
    {
      id: 'msg-2',
      conversationId: 'conv-support-1',
      senderId: 'support-jobnest',
      senderName: 'JobNest Career Support',
      text: 'Welcome to JobNest Messaging! You can message recruiters and hiring teams directly here.',
      status: 'read',
      createdAt: new Date(Date.now() - 3600000).toISOString(),
    },
  ];
  return db;
}

function isSystemThread(conv) {
  const parts = Array.isArray(conv?.participants) ? conv.participants : [];
  return parts.includes('support-jobnest') || parts.includes('recruiter-tcs');
}

function isBlockedBetween(db, userA, userB) {
  return (db.networkBlocks || []).some(
    (b) =>
      (b.blockerId === userA && b.blockedId === userB) ||
      (b.blockerId === userB && b.blockedId === userA)
  );
}

function isConnected(db, userA, userB) {
  return (db.networkConnections || []).some(
    (c) =>
      c.status === 'ACCEPTED' &&
      ((c.fromId === userA && c.toId === userB) || (c.fromId === userB && c.toId === userA))
  );
}

export function createMessagingRouter({ readDb, writeDb, requireCandidateAuth, io, onlineUsers }) {
  const router = express.Router();

  // 1. List conversations (scoped to participant, supports ?q= search)
  router.get('/conversations', requireCandidateAuth, (req, res) => {
    const db = ensureMessagingCollections(readDb());
    const q = String(req.query.q || '').trim().toLowerCase();
    const conversations = db.conversations
      .filter((c) => {
        if (Array.isArray(c.hiddenFor) && c.hiddenFor.includes(req.candidateId)) return false;
        const parts = Array.isArray(c.participants) ? c.participants : [];
        return parts.includes(req.candidateId) || parts.includes('candidate');
      })
      .map((c) => {
        const msgs = db.messages.filter((m) => m.conversationId === c.id);
        const lastMsg = msgs[msgs.length - 1] || null;
        return {
          ...c,
          online: onlineUsers?.has(c.participants?.[0]) || c.id === 'conv-recruiter-1',
          lastMessage: lastMsg?.text || '',
          lastMessageAt: lastMsg?.createdAt || c.updatedAt,
        };
      })
      .filter((c) => !q || c.participantName?.toLowerCase().includes(q) || c.lastMessage?.toLowerCase().includes(q));
    res.json({ conversations });
  });

  // 1b. Start a new conversation (requires ACCEPTED connection & not blocked)
  router.post('/conversations', requireCandidateAuth, (req, res) => {
    const { targetId, targetName = 'Connection', targetRole = 'Professional', company = '' } = req.body;
    if (!targetId || targetId === req.candidateId) {
      return res.status(400).json({ error: 'Valid targetId is required.' });
    }
    const db = ensureMessagingCollections(readDb());
    if (isBlockedBetween(db, req.candidateId, targetId)) {
      return res.status(403).json({ error: 'Messaging is unavailable because one of you has blocked the other.' });
    }
    if (!isConnected(db, req.candidateId, targetId)) {
      return res.status(403).json({ error: 'You can only message accepted connections.' });
    }

    let conv = db.conversations.find(
      (c) =>
        Array.isArray(c.participants) &&
        c.participants.includes(req.candidateId) &&
        c.participants.includes(targetId)
    );
    if (!conv) {
      conv = {
        id: `conv-${crypto.randomUUID()}`,
        participants: [req.candidateId, targetId],
        participantName: targetName,
        participantRole: targetRole,
        company,
        starred: false,
        unreadCount: 0,
        updatedAt: new Date().toISOString(),
      };
      db.conversations.unshift(conv);
      writeDb(db);
    } else if (Array.isArray(conv.hiddenFor)) {
      conv.hiddenFor = conv.hiddenFor.filter((id) => id !== req.candidateId);
      writeDb(db);
    }
    res.status(201).json({ conversation: conv });
  });

  // 2. Get messages for a conversation & mark as read
  router.get('/conversations/:id/messages', requireCandidateAuth, (req, res) => {
    const db = ensureMessagingCollections(readDb());
    const conv = db.conversations.find((c) => c.id === req.params.id);
    if (!conv) return res.status(404).json({ error: 'Conversation not found.' });
    const parts = Array.isArray(conv.participants) ? conv.participants : [];
    if (!parts.includes(req.candidateId) && !parts.includes('candidate')) {
      return res.status(403).json({ error: 'Forbidden: you are not a participant in this conversation.' });
    }

    if (!isSystemThread(conv)) {
      const peerId = parts.find((p) => p !== req.candidateId && p !== 'candidate');
      if (peerId) {
        if (isBlockedBetween(db, req.candidateId, peerId)) {
          return res.status(403).json({ error: 'Cannot send messages to a blocked user.' });
        }
        if (!isConnected(db, req.candidateId, peerId)) {
          return res.status(403).json({ error: 'You can only send direct messages to accepted connections.' });
        }
      }
    }

    conv.unreadCount = 0;
    const messages = db.messages
      .filter((m) => m.conversationId === conv.id)
      .map((m) => {
        if (m.senderId !== req.candidateId && m.status !== 'read') {
          m.status = 'read';
        }
        return m;
      });
    writeDb(db);
    res.json({ messages });
  });

  // 3. Send a message (persists + emits via Socket.IO)
  router.post('/conversations/:id/messages', requireCandidateAuth, (req, res) => {
    const { text, attachment } = req.body;
    if (!text?.trim() && !attachment) {
      return res.status(400).json({ error: 'Message text or attachment is required.' });
    }
    const db = ensureMessagingCollections(readDb());
    const conv = db.conversations.find((c) => c.id === req.params.id);
    if (!conv) return res.status(404).json({ error: 'Conversation not found.' });
    const parts = Array.isArray(conv.participants) ? conv.participants : [];
    if (!parts.includes(req.candidateId) && !parts.includes('candidate')) {
      return res.status(403).json({ error: 'Forbidden: you are not a participant in this conversation.' });
    }

    if (!isSystemThread(conv)) {
      const peerId = parts.find((p) => p !== req.candidateId && p !== 'candidate');
      if (peerId) {
        if (isBlockedBetween(db, req.candidateId, peerId)) {
          return res.status(403).json({ error: 'Cannot send messages to a blocked user.' });
        }
        if (!isConnected(db, req.candidateId, peerId)) {
          return res.status(403).json({ error: 'You can only send direct messages to accepted connections.' });
        }
      }
    }

    const message = {
      id: `msg-${crypto.randomUUID()}`,
      conversationId: conv.id,
      senderId: req.candidateId,
      senderName: 'You',
      text: (text || '').trim(),
      attachment: attachment || null,
      status: 'sent',
      createdAt: new Date().toISOString(),
    };

    db.messages.push(message);
    conv.updatedAt = message.createdAt;
    writeDb(db);

    if (io) {
      io.to(conv.id).emit('receive_message', message);
      io.emit('conversation_updated', { conversationId: conv.id, lastMessage: message.text, lastMessageAt: message.createdAt });
    }

    res.status(201).json({ message });
  });

  // 4. Toggle star on a conversation
  router.patch('/conversations/:id/star', requireCandidateAuth, (req, res) => {
    const db = ensureMessagingCollections(readDb());
    const conv = db.conversations.find((c) => c.id === req.params.id);
    if (!conv) return res.status(404).json({ error: 'Conversation not found.' });
    conv.starred = !conv.starred;
    writeDb(db);
    res.json({ starred: conv.starred });
  });

  // 5. Hide / delete conversation for current user
  router.delete('/conversations/:id', requireCandidateAuth, (req, res) => {
    const db = ensureMessagingCollections(readDb());
    const conv = db.conversations.find((c) => c.id === req.params.id);
    if (!conv) return res.status(404).json({ error: 'Conversation not found.' });
    conv.hiddenFor ||= [];
    if (!conv.hiddenFor.includes(req.candidateId)) {
      conv.hiddenFor.push(req.candidateId);
      writeDb(db);
    }
    res.json({ deleted: true });
  });

  return router;
}
