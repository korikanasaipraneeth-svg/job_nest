import express from 'express';
import crypto from 'crypto';

const SKILL_SYNONYMS = {
  js: 'javascript',
  'react.js': 'react',
  reactjs: 'react',
  'node.js': 'node',
  nodejs: 'node',
  ts: 'typescript',
  ml: 'machine learning',
  ai: 'artificial intelligence',
  py: 'python',
  postgres: 'postgresql',
};

export function normalizeSkill(skill = '') {
  const s = String(skill).trim().toLowerCase();
  return SKILL_SYNONYMS[s] || s;
}

/**
 * Computes cosine similarity between two text strings using term-frequency vectors.
 */
export function computeCosineTextSimilarity(textA = '', textB = '') {
  const tokenize = (t) =>
    String(t)
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 2);
  const tokensA = tokenize(textA);
  const tokensB = tokenize(textB);
  if (!tokensA.length || !tokensB.length) return 0;

  const freqA = new Map();
  const freqB = new Map();
  for (const t of tokensA) freqA.set(t, (freqA.get(t) || 0) + 1);
  for (const t of tokensB) freqB.set(t, (freqB.get(t) || 0) + 1);

  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [term, countA] of freqA.entries()) {
    normA += countA * countA;
    if (freqB.has(term)) dot += countA * freqB.get(term);
  }
  for (const countB of freqB.values()) {
    normB += countB * countB;
  }
  if (!normA || !normB) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Computes an explainable ML match score (0-99%) between a candidate and a job posting.
 */
export function computeJobMatchScore(candidate = {}, job = {}) {
  const candSkills = new Set((candidate.skills || []).map(normalizeSkill).filter(Boolean));
  const jobSkills = new Set((job.skills || job.requirements || []).map(normalizeSkill).filter(Boolean));
  const matchedSkills = [...candSkills].filter((s) => jobSkills.has(s));
  const skillScore = jobSkills.size ? matchedSkills.length / jobSkills.size : 0.4;

  const textSim = computeCosineTextSimilarity(
    `${candidate.headline || ''} ${candidate.bio || ''} ${(candidate.skills || []).join(' ')}`,
    `${job.title || ''} ${job.description || ''} ${(job.skills || []).join(' ')}`
  );

  const candLoc = String(candidate.location || '').toLowerCase().split(',')[0].trim();
  const jobLoc = String(job.location || '').toLowerCase().split(',')[0].trim();
  const isRemote = String(job.workMode || '').toLowerCase().includes('remote');
  const locScore = isRemote || (candLoc && jobLoc && (candLoc.includes(jobLoc) || jobLoc.includes(candLoc))) ? 1 : 0.2;

  const raw = skillScore * 0.5 + textSim * 0.35 + locScore * 0.15;
  const percent = Math.min(99, Math.max(35, Math.round(raw * 100)));
  return {
    matchPercent: percent,
    matchedSkills,
    reason: matchedSkills.length
      ? `Matches ${matchedSkills.length} key skill${matchedSkills.length > 1 ? 's' : ''}: ${matchedSkills.slice(0, 3).join(', ')}`
      : 'Aligned with your profile & career trajectory',
  };
}

export function computeProfileSimilarity(userA, userB, mutualCount = 0) {
  const skillsA = new Set((userA.skills || []).map(normalizeSkill).filter(Boolean));
  const skillsB = new Set((userB.skills || []).map(normalizeSkill).filter(Boolean));
  const sharedSkills = [...skillsA].filter((s) => skillsB.has(s));
  const unionSkills = new Set([...skillsA, ...skillsB]).size || 1;
  const skillScore = sharedSkills.length / unionSkills; // 25%

  const mutualScore = Math.min(1, mutualCount / 10); // 20%

  const roleA = String(userA.headline || userA.title || '').toLowerCase();
  const roleB = String(userB.headline || userB.title || '').toLowerCase();
  const roleWordsA = new Set(roleA.split(/\W+/).filter((w) => w.length > 2));
  const roleWordsB = new Set(roleB.split(/\W+/).filter((w) => w.length > 2));
  const sharedRoleWords = [...roleWordsA].filter((w) => roleWordsB.has(w));
  const roleScore = roleWordsA.size && roleWordsB.size ? sharedRoleWords.length / Math.max(roleWordsA.size, roleWordsB.size) : 0; // 15%

  const indA = String(userA.industry || '').toLowerCase();
  const indB = String(userB.industry || '').toLowerCase();
  const industryScore = indA && indB && indA === indB ? 1 : 0; // 15%

  const locA = String(userA.location || '').toLowerCase().split(',')[0].trim();
  const locB = String(userB.location || '').toLowerCase().split(',')[0].trim();
  const sameLocation = Boolean(locA && locB && (locA.includes(locB) || locB.includes(locA)));
  const locationScore = sameLocation ? 1 : 0; // 10%

  const eduA = String(userA.education?.[0]?.institution || '').toLowerCase();
  const eduB = String(userB.education?.[0]?.institution || '').toLowerCase();
  const sameCollege = Boolean(eduA && eduB && eduA === eduB);
  const educationScore = sameCollege ? 1 : 0; // 5%

  const intA = new Set((userA.interests || []).map((i) => String(i).toLowerCase()));
  const intB = new Set((userB.interests || []).map((i) => String(i).toLowerCase()));
  const sharedInterests = [...intA].filter((i) => intB.has(i));
  const interestScore = intA.size && intB.size ? sharedInterests.length / Math.max(intA.size, intB.size) : 0; // 10%

  const score = Math.min(
    0.99,
    skillScore * 0.25 +
      mutualScore * 0.20 +
      roleScore * 0.15 +
      industryScore * 0.15 +
      locationScore * 0.10 +
      educationScore * 0.05 +
      interestScore * 0.10
  );

  let explanation = 'Recommended based on your professional profile';
  if (mutualCount > 0) {
    explanation = `${mutualCount} mutual connection${mutualCount > 1 ? 's' : ''}`;
  } else if (sharedSkills.length > 0) {
    explanation = `Shares ${sharedSkills.length} professional skill${sharedSkills.length > 1 ? 's' : ''} (${sharedSkills.slice(0, 2).join(', ')})`;
  } else if (industryScore > 0) {
    explanation = `Works in a similar industry (${userB.industry})`;
  } else if (sameCollege) {
    explanation = `Attended ${userB.education[0].institution}`;
  } else if (sameLocation) {
    explanation = `Based near ${userB.location}`;
  }

  return { score: Number(score.toFixed(2)), sharedSkills, explanation };
}

function ensureNetworkCollections(db) {
  db.networkConnections ||= [];
  db.networkFollows ||= [];
  db.networkFeedback ||= [];
  db.networkActivities ||= [];
  db.networkBlocks ||= [];
  db.notifications ||= [];
  db.networkEvents ||= [
    { id: 'evt-1', title: 'Frontend Architecture Summit 2026', date: '2026-12-28', mode: 'Online', attendees: 420, organizer: 'JobNest Tech', rsvpedBy: [] },
    { id: 'evt-2', title: 'AI & System Design Career Fair', date: '2027-01-05', mode: 'Bengaluru / Hybrid', attendees: 890, organizer: 'TCS Digital & Partners', rsvpedBy: [] },
  ];
  db.networkNewsletters ||= [
    { id: 'nl-1', title: 'Engineering Leadership Weekly', author: 'JobNest Editorial', frequency: 'Weekly', subscribers: 12400, subscribedBy: [] },
    { id: 'nl-2', title: 'India Tech Hiring Pulse', author: 'Talent Insights', frequency: 'Bi-weekly', subscribers: 8900, subscribedBy: [] },
    { id: 'nl-3', title: 'System Design Deep Dives', author: 'Architecture Guild', frequency: 'Monthly', subscribers: 15200, subscribedBy: [] },
    { id: 'nl-4', title: 'Startup & Product Roles', author: 'Founders Network', frequency: 'Weekly', subscribers: 6300, subscribedBy: [] },
  ];
  return db;
}

function createUniqueNotification(db, { userId, type, actorId, actorName, title, message, link }) {
  const exists = db.notifications.some(
    (n) => n.userId === userId && n.type === type && n.actorId === actorId && !n.read
  );
  if (exists) return;
  db.notifications.unshift({
    id: `notif-${crypto.randomUUID()}`,
    userId,
    type,
    actorId,
    actorName,
    title,
    message,
    link: link || '/candidate/companies',
    read: false,
    createdAt: new Date().toISOString(),
  });
}

export function createNetworkMlRouter({ readDb, writeDb, requireCandidateAuth, io }) {
  const router = express.Router();

  // 1. Network Overview (Manage My Network + Grow + Catch Up)
  router.get('/overview', requireCandidateAuth, (req, res) => {
    const db = ensureNetworkCollections(readDb());
    const me = (db.candidates || []).find((c) => c.id === req.candidateId) || {};

    const myConnections = db.networkConnections.filter(
      (c) => (c.fromId === req.candidateId || c.toId === req.candidateId) && c.status === 'ACCEPTED'
    );
    const connectedIds = new Set(
      myConnections.map((c) => (c.fromId === req.candidateId ? c.toId : c.fromId))
    );

    const receivedInvitations = db.networkConnections.filter(
      (c) => c.toId === req.candidateId && c.status === 'PENDING'
    );
    const sentInvitations = db.networkConnections.filter(
      (c) => c.fromId === req.candidateId && c.status === 'PENDING'
    );
    const pendingIds = new Set([
      ...receivedInvitations.map((c) => c.fromId),
      ...sentInvitations.map((c) => c.toId),
    ]);

    const dismissedIds = new Set(
      db.networkFeedback
        .filter((f) => f.userId === req.candidateId && f.action === 'DISMISS')
        .map((f) => f.targetId)
    );

    const blockedIds = new Set(
      db.networkBlocks
        .filter((b) => b.blockerId === req.candidateId || b.blockedId === req.candidateId)
        .map((b) => (b.blockerId === req.candidateId ? b.blockedId : b.blockerId))
    );

    const followingIds = new Set(
      db.networkFollows.filter((f) => f.followerId === req.candidateId).map((f) => f.targetId)
    );
    const followersCount = db.networkFollows.filter((f) => f.targetId === req.candidateId).length;

    // Weighted 7-factor People You May Know (exclude self, connected, pending, blocked, dismissed)
    const peopleYouMayKnow = (db.candidates || [])
      .filter(
        (c) =>
          c.id !== req.candidateId &&
          !connectedIds.has(c.id) &&
          !pendingIds.has(c.id) &&
          !blockedIds.has(c.id) &&
          !dismissedIds.has(c.id)
      )
      .map((c) => {
        const theirConns = new Set(
          db.networkConnections
            .filter((x) => (x.fromId === c.id || x.toId === c.id) && x.status === 'ACCEPTED')
            .map((x) => (x.fromId === c.id ? x.toId : x.fromId))
        );
        const mutualCount = [...connectedIds].filter((id) => theirConns.has(id)).length;
        const sim = computeProfileSimilarity(me, c, mutualCount);
        return {
          id: c.id,
          fullName: c.fullName || c.name || 'Professional',
          headline: c.headline || c.title || (c.skills?.length ? `${c.skills.slice(0, 2).join(' & ')} Developer` : 'Software Professional'),
          location: c.location || 'India',
          collegeOrCompany: c.education?.[0]?.institution || c.experience?.[0]?.company || 'JobNest Member',
          skills: c.skills || [],
          avatarUrl: c.avatarUrl || '',
          workStatus: c.experience?.some((e) => e.current) ? 'WORKING' : 'INTERNSHIP',
          mutualConnections: mutualCount,
          similarityScore: sim.score,
          explanation: sim.explanation,
          connectionStatus: 'NOT_CONNECTED',
          isFollowing: followingIds.has(c.id),
        };
      })
      .sort((a, b) => b.similarityScore - a.similarityScore);

    // Suggested Recruiters
    const suggestedRecruiters = (db.recruiters || db.companies || []).slice(0, 8).map((r, i) => ({
      id: r.id || `rec-${i}`,
      fullName: r.recruiterName || r.contactName || `${r.name || 'Tech'} Talent Team`,
      company: r.name || r.companyName || 'Partner Company',
      designation: r.designation || 'Technical Recruiter',
      location: r.location || 'Bengaluru, India',
      specialization: r.industry || 'Engineering & Product',
      hiringType: i % 3 === 0 ? 'INTERNSHIP' : 'HIRING',
      isFollowing: followingIds.has(r.id || `rec-${i}`),
    }));

    // Suggested Companies
    const suggestedCompanies = (db.companies || []).map((comp) => ({
      ...comp,
      openJobsCount: (db.jobs || []).filter((j) => j.company === comp.name || j.companyId === comp.id).length,
      followersCount: db.networkFollows.filter((f) => f.targetId === comp.id).length,
      isFollowing: followingIds.has(comp.id),
    }));

    res.json({
      counts: {
        connections: myConnections.length,
        following: followingIds.size,
        followers: followersCount,
        pendingInvitations: receivedInvitations.length,
        groups: 3,
        events: 2,
        pages: suggestedCompanies.length,
        newsletters: 4,
      },
      invitations: {
        received: receivedInvitations,
        sent: sentInvitations,
      },
      peopleYouMayKnow,
      suggestedRecruiters,
      suggestedCompanies,
      catchUpActivities: [...db.networkActivities].reverse().slice(0, 20),
    });
  });

  // 2. Send Connection Request
  router.post('/connect', requireCandidateAuth, (req, res) => {
    const { targetId, targetName = 'Professional' } = req.body;
    if (!targetId || targetId === req.candidateId) {
      return res.status(400).json({ error: 'Valid target user ID is required (cannot connect with yourself).' });
    }
    const db = ensureNetworkCollections(readDb());
    const isBlocked = db.networkBlocks.some(
      (b) =>
        (b.blockerId === req.candidateId && b.blockedId === targetId) ||
        (b.blockerId === targetId && b.blockedId === req.candidateId)
    );
    if (isBlocked) {
      return res.status(403).json({ error: 'Cannot send connection request to a blocked user.' });
    }

    const existing = db.networkConnections.find(
      (c) =>
        ((c.fromId === req.candidateId && c.toId === targetId) ||
          (c.fromId === targetId && c.toId === req.candidateId)) &&
        (c.status === 'PENDING' || c.status === 'ACCEPTED')
    );
    if (existing) {
      return res.status(409).json({
        error: existing.status === 'ACCEPTED' ? 'You are already connected.' : 'A pending connection request already exists.',
        connection: existing,
      });
    }

    const me = (db.candidates || []).find((c) => c.id === req.candidateId);
    const conn = {
      id: `conn-${crypto.randomUUID()}`,
      fromId: req.candidateId,
      fromName: me?.fullName || 'Candidate',
      toId: targetId,
      toName: targetName,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    db.networkConnections.push(conn);
    db.networkActivities.push({
      id: `act-${crypto.randomUUID()}`,
      type: 'CONNECTION_REQUEST_SENT',
      actorId: req.candidateId,
      actorName: me?.fullName || 'Candidate',
      message: `Sent a connection request to ${targetName}.`,
      timestamp: conn.createdAt,
    });
    createUniqueNotification(db, {
      userId: targetId,
      type: 'CONNECTION_REQUEST',
      actorId: req.candidateId,
      actorName: me?.fullName || 'Candidate',
      title: 'New Connection Request',
      message: `${me?.fullName || 'A professional'} sent you a connection request.`,
      link: '/candidate/companies?tab=invitations',
    });
    writeDb(db);
    io?.emit('network_invitation', conn);
    res.status(201).json({ connection: conn });
  });

  // 3. Accept or Reject Invitation
  router.post('/invitations/:id/respond', requireCandidateAuth, (req, res) => {
    const { decision } = req.body; // 'ACCEPTED' | 'REJECTED'
    if (!['ACCEPTED', 'REJECTED'].includes(decision)) {
      return res.status(400).json({ error: 'Decision must be ACCEPTED or REJECTED.' });
    }
    const db = ensureNetworkCollections(readDb());
    const conn = db.networkConnections.find(
      (c) => c.id === req.params.id && c.toId === req.candidateId && c.status === 'PENDING'
    );
    if (!conn) return res.status(404).json({ error: 'Pending invitation not found.' });

    // Prevent duplicate accepted connection if simultaneous requests occurred
    if (decision === 'ACCEPTED') {
      const alreadyConnected = db.networkConnections.some(
        (c) =>
          c.id !== conn.id &&
          c.status === 'ACCEPTED' &&
          ((c.fromId === conn.fromId && c.toId === conn.toId) ||
            (c.fromId === conn.toId && c.toId === conn.fromId))
      );
      if (alreadyConnected) {
        conn.status = 'WITHDRAWN';
        writeDb(db);
        return res.status(409).json({ error: 'Connection already exists.' });
      }
    }

    conn.status = decision;
    conn.respondedAt = new Date().toISOString();
    if (decision === 'ACCEPTED') {
      db.networkActivities.push({
        id: `act-${crypto.randomUUID()}`,
        type: 'CONNECTION_ACCEPTED',
        actorId: req.candidateId,
        actorName: conn.toName,
        message: `${conn.toName} and ${conn.fromName} are now connected.`,
        timestamp: conn.respondedAt,
      });
      createUniqueNotification(db, {
        userId: conn.fromId,
        type: 'CONNECTION_ACCEPTED',
        actorId: req.candidateId,
        actorName: conn.toName,
        title: 'Connection Request Accepted',
        message: `${conn.toName} accepted your connection request.`,
        link: '/candidate/companies?sidebar=connections',
      });
    } else {
      createUniqueNotification(db, {
        userId: conn.fromId,
        type: 'CONNECTION_REJECTED',
        actorId: req.candidateId,
        actorName: conn.toName,
        title: 'Connection Request Declined',
        message: `${conn.toName} declined your connection request.`,
        link: '/candidate/companies?tab=invitations',
      });
    }
    writeDb(db);
    res.json({ connection: conn });
  });

  // 3b. Withdraw Sent Pending Request
  router.delete('/invitations/:id', requireCandidateAuth, (req, res) => {
    const db = ensureNetworkCollections(readDb());
    const idx = db.networkConnections.findIndex(
      (c) => c.id === req.params.id && c.fromId === req.candidateId && c.status === 'PENDING'
    );
    if (idx < 0) return res.status(404).json({ error: 'Pending sent invitation not found.' });
    db.networkConnections.splice(idx, 1);
    writeDb(db);
    res.json({ withdrawn: true });
  });

  // 3c. List Connections
  router.get('/connections', requireCandidateAuth, (req, res) => {
    const db = ensureNetworkCollections(readDb());
    const q = String(req.query.q || '').trim().toLowerCase();
    const myConns = db.networkConnections.filter(
      (c) => (c.fromId === req.candidateId || c.toId === req.candidateId) && c.status === 'ACCEPTED'
    );
    const connections = myConns
      .map((c) => {
        const peerId = c.fromId === req.candidateId ? c.toId : c.fromId;
        const peerName = c.fromId === req.candidateId ? c.toName : c.fromName;
        const peer = (db.candidates || []).find((u) => u.id === peerId) || {};
        return {
          connectionId: c.id,
          id: peerId,
          fullName: peer.fullName || peerName || 'Professional',
          headline: peer.headline || peer.title || 'JobNest Member',
          location: peer.location || 'India',
          avatarUrl: peer.avatarUrl || '',
          connectedAt: c.respondedAt || c.createdAt,
        };
      })
      .filter((p) => !q || p.fullName.toLowerCase().includes(q) || p.headline.toLowerCase().includes(q));
    res.json({ connections });
  });

  // 3d. Remove Existing Connection
  router.delete('/connections/:targetId', requireCandidateAuth, (req, res) => {
    const db = ensureNetworkCollections(readDb());
    const idx = db.networkConnections.findIndex(
      (c) =>
        c.status === 'ACCEPTED' &&
        ((c.fromId === req.candidateId && c.toId === req.params.targetId) ||
          (c.fromId === req.params.targetId && c.toId === req.candidateId))
    );
    if (idx < 0) return res.status(404).json({ error: 'Connection not found.' });
    db.networkConnections.splice(idx, 1);
    writeDb(db);
    res.json({ removed: true });
  });

  // 3e. Block / Unblock User
  router.post('/block', requireCandidateAuth, (req, res) => {
    const { targetId } = req.body;
    if (!targetId || targetId === req.candidateId) {
      return res.status(400).json({ error: 'Valid targetId is required.' });
    }
    const db = ensureNetworkCollections(readDb());
    const exists = db.networkBlocks.some((b) => b.blockerId === req.candidateId && b.blockedId === targetId);
    if (!exists) {
      db.networkBlocks.push({
        id: `blk-${crypto.randomUUID()}`,
        blockerId: req.candidateId,
        blockedId: targetId,
        createdAt: new Date().toISOString(),
      });
    }
    // Remove any active connections, pending requests, or follows between them
    db.networkConnections = db.networkConnections.filter(
      (c) =>
        !(
          (c.fromId === req.candidateId && c.toId === targetId) ||
          (c.fromId === targetId && c.toId === req.candidateId)
        )
    );
    db.networkFollows = db.networkFollows.filter(
      (f) =>
        !(
          (f.followerId === req.candidateId && f.targetId === targetId) ||
          (f.followerId === targetId && f.targetId === req.candidateId)
        )
    );
    writeDb(db);
    res.json({ blocked: true });
  });

  router.delete('/block/:targetId', requireCandidateAuth, (req, res) => {
    const db = ensureNetworkCollections(readDb());
    db.networkBlocks = db.networkBlocks.filter(
      (b) => !(b.blockerId === req.candidateId && b.blockedId === req.params.targetId)
    );
    writeDb(db);
    res.json({ unblocked: true });
  });

  // 4. Follow / Unfollow Person or Company
  router.post('/follow', requireCandidateAuth, (req, res) => {
    const { targetId, targetName = '', targetType = 'COMPANY' } = req.body;
    if (!targetId || targetId === req.candidateId) {
      return res.status(400).json({ error: 'Valid targetId is required (cannot follow yourself).' });
    }

    const db = ensureNetworkCollections(readDb());
    const idx = db.networkFollows.findIndex(
      (f) => f.followerId === req.candidateId && f.targetId === targetId
    );

    let following = false;
    if (idx >= 0) {
      db.networkFollows.splice(idx, 1);
      following = false;
    } else {
      db.networkFollows.push({
        id: `fol-${crypto.randomUUID()}`,
        followerId: req.candidateId,
        targetId,
        targetName,
        targetType,
        createdAt: new Date().toISOString(),
      });
      following = true;
      const me = (db.candidates || []).find((c) => c.id === req.candidateId);
      db.networkActivities.push({
        id: `act-${crypto.randomUUID()}`,
        type: 'FOLLOWED',
        actorId: req.candidateId,
        actorName: me?.fullName || 'Candidate',
        message: `Started following ${targetName || targetType}.`,
        timestamp: new Date().toISOString(),
      });
      if (targetType === 'USER') {
        createUniqueNotification(db, {
          userId: targetId,
          type: 'NEW_FOLLOWER',
          actorId: req.candidateId,
          actorName: me?.fullName || 'Candidate',
          title: 'New Follower',
          message: `${me?.fullName || 'Someone'} started following you.`,
          link: '/candidate/companies?sidebar=following',
        });
      }
    }

    writeDb(db);
    res.json({ following });
  });

  // 4b. List Following & Followers
  router.get('/follows', requireCandidateAuth, (req, res) => {
    const db = ensureNetworkCollections(readDb());
    const q = String(req.query.q || '').trim().toLowerCase();
    const following = db.networkFollows
      .filter((f) => f.followerId === req.candidateId)
      .map((f) => {
        const user = (db.candidates || []).find((c) => c.id === f.targetId);
        const comp = (db.companies || []).find((c) => c.id === f.targetId);
        return {
          id: f.targetId,
          name: user?.fullName || comp?.name || f.targetName || 'Profile',
          subtitle: user?.headline || comp?.industry || f.targetType,
          targetType: f.targetType,
          createdAt: f.createdAt,
        };
      })
      .filter((item) => !q || item.name.toLowerCase().includes(q));

    const followers = db.networkFollows
      .filter((f) => f.targetId === req.candidateId)
      .map((f) => {
        const user = (db.candidates || []).find((c) => c.id === f.followerId);
        return {
          id: f.followerId,
          name: user?.fullName || 'Professional',
          subtitle: user?.headline || 'JobNest Member',
          createdAt: f.createdAt,
        };
      })
      .filter((item) => !q || item.name.toLowerCase().includes(q));

    res.json({ following, followers });
  });

  // 4c. Events & Newsletters & Verifications & Notifications
  router.get('/events', requireCandidateAuth, (req, res) => {
    const db = ensureNetworkCollections(readDb());
    const events = db.networkEvents.map((e) => ({
      ...e,
      rsvped: (e.rsvpedBy || []).includes(req.candidateId),
    }));
    res.json({ events });
  });

  router.post('/events/:id/rsvp', requireCandidateAuth, (req, res) => {
    const db = ensureNetworkCollections(readDb());
    const evt = db.networkEvents.find((e) => e.id === req.params.id);
    if (!evt) return res.status(404).json({ error: 'Event not found.' });
    evt.rsvpedBy ||= [];
    const idx = evt.rsvpedBy.indexOf(req.candidateId);
    let rsvped = false;
    if (idx >= 0) {
      evt.rsvpedBy.splice(idx, 1);
      evt.attendees = Math.max(0, evt.attendees - 1);
    } else {
      evt.rsvpedBy.push(req.candidateId);
      evt.attendees += 1;
      rsvped = true;
    }
    writeDb(db);
    res.json({ rsvped, attendees: evt.attendees });
  });

  router.get('/newsletters', requireCandidateAuth, (req, res) => {
    const db = ensureNetworkCollections(readDb());
    const newsletters = db.networkNewsletters.map((n) => ({
      ...n,
      subscribed: (n.subscribedBy || []).includes(req.candidateId),
    }));
    res.json({ newsletters });
  });

  router.post('/newsletters/:id/subscribe', requireCandidateAuth, (req, res) => {
    const db = ensureNetworkCollections(readDb());
    const nl = db.networkNewsletters.find((n) => n.id === req.params.id);
    if (!nl) return res.status(404).json({ error: 'Newsletter not found.' });
    nl.subscribedBy ||= [];
    const idx = nl.subscribedBy.indexOf(req.candidateId);
    let subscribed = false;
    if (idx >= 0) {
      nl.subscribedBy.splice(idx, 1);
      nl.subscribers = Math.max(0, nl.subscribers - 1);
    } else {
      nl.subscribedBy.push(req.candidateId);
      nl.subscribers += 1;
      subscribed = true;
    }
    writeDb(db);
    res.json({ subscribed, subscribers: nl.subscribers });
  });

  router.get('/verifications', requireCandidateAuth, (req, res) => {
    const db = ensureNetworkCollections(readDb());
    const me = (db.candidates || []).find((c) => c.id === req.candidateId) || {};
    res.json({
      verifications: [
        { id: 'ver-email', label: 'Email Verification', status: me.emailVerified !== false ? 'VERIFIED' : 'PENDING', detail: me.email || 'Primary account email' },
        { id: 'ver-work', label: 'Workplace Verification', status: me.experience?.length ? 'VERIFIED' : 'NOT_STARTED', detail: me.experience?.[0]?.company || 'Add work experience to verify' },
        { id: 'ver-edu', label: 'Education Verification', status: me.education?.length ? 'VERIFIED' : 'NOT_STARTED', detail: me.education?.[0]?.institution || 'Add education to verify' },
      ],
    });
  });

  router.get('/notifications', requireCandidateAuth, (req, res) => {
    const db = ensureNetworkCollections(readDb());
    const notifications = (db.notifications || []).filter((n) => n.userId === req.candidateId);
    res.json({ notifications });
  });

  router.patch('/notifications/:id/read', requireCandidateAuth, (req, res) => {
    const db = ensureNetworkCollections(readDb());
    const notif = (db.notifications || []).find((n) => n.id === req.params.id && n.userId === req.candidateId);
    if (!notif) return res.status(404).json({ error: 'Notification not found.' });
    notif.read = true;
    writeDb(db);
    res.json({ notification: notif });
  });

  // 5. Record ML Feedback (Dismiss / View / Click)
  router.post('/feedback', requireCandidateAuth, (req, res) => {
    const { targetId, action = 'DISMISS' } = req.body;
    if (!targetId) return res.status(400).json({ error: 'targetId is required.' });
    const db = ensureNetworkCollections(readDb());
    db.networkFeedback.push({
      id: `fb-${crypto.randomUUID()}`,
      userId: req.candidateId,
      targetId,
      action,
      timestamp: new Date().toISOString(),
    });
    writeDb(db);
    res.status(201).json({ ok: true });
  });

  // 6. ML-Ranked Job Matches for Candidate
  router.get('/job-matches', requireCandidateAuth, (req, res) => {
    const db = ensureNetworkCollections(readDb());
    const candidate = (db.candidates || []).find((c) => c.id === req.candidateId) || {};
    const jobs = (db.jobs || []).filter((j) => j.status !== 'closed');
    const ranked = jobs
      .map((job) => {
        const ml = computeJobMatchScore(candidate, job);
        return {
          ...job,
          matchPercent: ml.matchPercent,
          matchedSkills: ml.matchedSkills,
          matchReason: ml.reason,
        };
      })
      .sort((a, b) => b.matchPercent - a.matchPercent);
    res.json({ jobs: ranked });
  });

  return router;
}
