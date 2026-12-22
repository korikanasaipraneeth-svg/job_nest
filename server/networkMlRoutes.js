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

export function computeProfileSimilarity(userA, userB) {
  const skillsA = new Set((userA.skills || []).map(normalizeSkill).filter(Boolean));
  const skillsB = new Set((userB.skills || []).map(normalizeSkill).filter(Boolean));
  const sharedSkills = [...skillsA].filter((s) => skillsB.has(s));

  const unionSize = new Set([...skillsA, ...skillsB]).size || 1;
  const skillScore = sharedSkills.length / unionSize;

  const sameLocation =
    userA.location &&
    userB.location &&
    userA.location.toLowerCase().includes(userB.location.toLowerCase().split(',')[0]);

  const sameCollege =
    userA.education?.[0]?.institution &&
    userB.education?.[0]?.institution &&
    userA.education[0].institution.toLowerCase() === userB.education[0].institution.toLowerCase();

  const score = Math.min(
    0.99,
    skillScore * 0.65 + (sameLocation ? 0.15 : 0) + (sameCollege ? 0.2 : 0)
  );

  let explanation = 'Recommended based on your professional network.';
  if (sharedSkills.length > 0) {
    explanation = `Recommended because you both have ${sharedSkills.slice(0, 3).join(', ')} skills.`;
  } else if (sameCollege) {
    explanation = `Recommended because you both attended ${userB.education[0].institution}.`;
  } else if (sameLocation) {
    explanation = `Recommended based on your location (${userB.location}).`;
  }

  return { score: Number(score.toFixed(2)), sharedSkills, explanation };
}

function ensureNetworkCollections(db) {
  db.networkConnections ||= [];
  db.networkFollows ||= [];
  db.networkFeedback ||= [];
  db.networkActivities ||= [];
  return db;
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

    const followingIds = new Set(
      db.networkFollows.filter((f) => f.followerId === req.candidateId).map((f) => f.targetId)
    );
    const followersCount = db.networkFollows.filter((f) => f.targetId === req.candidateId).length;

    // ML-ranked People You May Know
    const peopleYouMayKnow = (db.candidates || [])
      .filter((c) => c.id !== req.candidateId && !dismissedIds.has(c.id))
      .map((c) => {
        const sim = computeProfileSimilarity(me, c);
        const status = connectedIds.has(c.id)
          ? 'CONNECTED'
          : pendingIds.has(c.id)
          ? 'PENDING'
          : 'NOT_CONNECTED';
        return {
          id: c.id,
          fullName: c.fullName || c.name || 'Professional',
          headline: c.headline || c.title || (c.skills?.length ? `${c.skills.slice(0, 2).join(' & ')} Developer` : 'Software Professional'),
          location: c.location || 'India',
          collegeOrCompany: c.education?.[0]?.institution || c.experience?.[0]?.company || 'JobNest Member',
          skills: c.skills || [],
          avatarUrl: c.avatarUrl || '',
          workStatus: c.experience?.some((e) => e.current) ? 'WORKING' : 'INTERNSHIP',
          mutualConnections: Math.floor(sim.score * 24),
          similarityScore: sim.score,
          explanation: sim.explanation,
          connectionStatus: status,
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
      return res.status(400).json({ error: 'Valid target user ID is required.' });
    }
    const db = ensureNetworkCollections(readDb());
    const existing = db.networkConnections.find(
      (c) =>
        (c.fromId === req.candidateId && c.toId === targetId) ||
        (c.fromId === targetId && c.toId === req.candidateId)
    );
    if (existing) {
      return res.status(409).json({ error: 'Connection or pending request already exists.', connection: existing });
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
      actorName: me?.fullName || 'Candidate',
      message: `Sent a connection request to ${targetName}.`,
      timestamp: conn.createdAt,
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
      (c) => c.id === req.params.id && c.toId === req.candidateId
    );
    if (!conn) return res.status(404).json({ error: 'Invitation not found.' });

    conn.status = decision;
    conn.respondedAt = new Date().toISOString();
    if (decision === 'ACCEPTED') {
      db.networkActivities.push({
        id: `act-${crypto.randomUUID()}`,
        type: 'CONNECTION_ACCEPTED',
        actorName: conn.toName,
        message: `${conn.toName} and ${conn.fromName} are now connected.`,
        timestamp: conn.respondedAt,
      });
    }
    writeDb(db);
    res.json({ connection: conn });
  });

  // 4. Follow / Unfollow Person or Company
  router.post('/follow', requireCandidateAuth, (req, res) => {
    const { targetId, targetName = '', targetType = 'COMPANY' } = req.body;
    if (!targetId) return res.status(400).json({ error: 'targetId is required.' });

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
        targetType,
        createdAt: new Date().toISOString(),
      });
      following = true;
      const me = (db.candidates || []).find((c) => c.id === req.candidateId);
      db.networkActivities.push({
        id: `act-${crypto.randomUUID()}`,
        type: 'FOLLOWED',
        actorName: me?.fullName || 'Candidate',
        message: `Started following ${targetName || targetType}.`,
        timestamp: new Date().toISOString(),
      });
    }

    writeDb(db);
    res.json({ following });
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

  return router;
}
