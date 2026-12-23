import express from 'express';
import crypto from 'crypto';
import { analyzePostNLP } from './ml/nlpEngine.js';
import { analyzeUploadedImage } from './ml/imageIntelligence.js';
import { buildUserInterestProfile, rankFeedPosts, MODEL_VERSION } from './ml/feedRanker.js';
import { evaluateRecommendations } from './ml/evaluation.js';

const ALLOWED_CANDIDATE_TYPES = new Set([
  'text',
  'achievement',
  'project',
  'certification',
  'career_update',
  'tech_discussion',
  'experience',
]);

const ALLOWED_COMPANY_TYPES = new Set([
  'text',
  'hiring',
  'job_opportunity',
  'company_update',
  'workplace_event',
  'achievement',
  'interview_tips',
  'career_advice',
]);

const ALLOWED_MEDIA_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
]);

const MAX_MEDIA_BYTES = 5 * 1024 * 1024; // 5MB

function extractHashtags(text = '') {
  const matches = String(text).match(/#[a-zA-Z0-9_]+/g) || [];
  return [...new Set(matches.map((t) => t.toLowerCase()))];
}

function getInitialSeedPosts() {
  const now = Date.now();
  return [
    {
      id: 'post-seed-1',
      authorId: 'comp-1',
      authorRole: 'company',
      authorName: 'TCS Digital',
      authorDesignation: 'Official Company Page',
      authorCompany: 'TCS Digital',
      authorAvatar: '',
      authorVerified: true,
      postType: 'hiring',
      visibility: 'public',
      content:
        'We are actively hiring Senior Frontend Engineers in Bengaluru! If you love building scalable React & TypeScript design systems, we would love to meet you. #Hiring #ReactJS #Frontend #BengaluruJobs',
      hashtags: ['#hiring', '#reactjs', '#frontend', '#bengalurujobs'],
      media: null,
      externalLink: null,
      jobAttachment: {
        title: 'Senior Frontend Engineer',
        location: 'Bengaluru, Karnataka',
        workMode: 'Hybrid',
        salary: '₹18L - ₹26L',
        jobId: 'job-1',
      },
      isDraft: false,
      likesCount: 42,
      commentsCount: 2,
      sharesCount: 9,
      createdAt: new Date(now - 2 * 3600 * 1000).toISOString(),
      updatedAt: new Date(now - 2 * 3600 * 1000).toISOString(),
    },
    {
      id: 'post-seed-2',
      authorId: 'rec-seed-1',
      authorRole: 'recruiter',
      authorName: 'Ananya Sharma',
      authorDesignation: 'Lead Technical Recruiter',
      authorCompany: 'Flipkart',
      authorAvatar: '',
      authorVerified: true,
      postType: 'interview_tips',
      visibility: 'public',
      content:
        'Quick interview tip for Full Stack candidates: when explaining system design, always start with requirements & scale assumptions before jumping into databases. Clarity of thought stands out! #InterviewTips #SystemDesign #CareerAdvice',
      hashtags: ['#interviewtips', '#systemdesign', '#careeradvice'],
      media: null,
      externalLink: null,
      jobAttachment: null,
      isDraft: false,
      likesCount: 87,
      commentsCount: 1,
      sharesCount: 24,
      createdAt: new Date(now - 5 * 3600 * 1000).toISOString(),
      updatedAt: new Date(now - 5 * 3600 * 1000).toISOString(),
    },
    {
      id: 'post-seed-3',
      authorId: 'cand-seed-1',
      authorRole: 'candidate',
      authorName: 'Rohan Verma',
      authorDesignation: 'Full Stack Developer',
      authorCompany: 'Open to Work',
      authorAvatar: '',
      authorVerified: false,
      postType: 'achievement',
      visibility: 'public',
      content:
        'Excited to share that I just earned my AWS Certified Solutions Architect – Associate certification! Looking forward to applying cloud-native patterns in my next backend role. #AWS #Certification #CloudComputing',
      hashtags: ['#aws', '#certification', '#cloudcomputing'],
      media: null,
      externalLink: null,
      jobAttachment: null,
      isDraft: false,
      likesCount: 31,
      commentsCount: 0,
      sharesCount: 3,
      createdAt: new Date(now - 9 * 3600 * 1000).toISOString(),
      updatedAt: new Date(now - 9 * 3600 * 1000).toISOString(),
    },
  ];
}

function getInitialSeedComments() {
  const now = Date.now();
  return [
    {
      id: 'comm-seed-1',
      postId: 'post-seed-1',
      parentCommentId: null,
      authorId: 'cand-seed-1',
      authorRole: 'candidate',
      authorName: 'Rohan Verma',
      authorDesignation: 'Full Stack Developer',
      content: 'Applied! Really excited about the design systems team at TCS Digital.',
      createdAt: new Date(now - 90 * 60 * 1000).toISOString(),
      updatedAt: new Date(now - 90 * 60 * 1000).toISOString(),
    },
    {
      id: 'comm-seed-2',
      postId: 'post-seed-1',
      parentCommentId: 'comm-seed-1',
      authorId: 'comp-1',
      authorRole: 'company',
      authorName: 'TCS Digital',
      authorDesignation: 'Official Company Page',
      content: 'Thanks for applying, Rohan! Our talent team will review your profile shortly.',
      createdAt: new Date(now - 60 * 60 * 1000).toISOString(),
      updatedAt: new Date(now - 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'comm-seed-3',
      postId: 'post-seed-2',
      parentCommentId: null,
      authorId: 'cand-seed-1',
      authorRole: 'candidate',
      authorName: 'Rohan Verma',
      authorDesignation: 'Full Stack Developer',
      content: 'Super helpful advice, thank you Ananya!',
      createdAt: new Date(now - 3 * 3600 * 1000).toISOString(),
      updatedAt: new Date(now - 3 * 3600 * 1000).toISOString(),
    },
  ];
}

function ensureFeedCollections(db) {
  let mutated = false;
  if (!Array.isArray(db.feedPosts)) {
    db.feedPosts = getInitialSeedPosts();
    mutated = true;
  }
  if (!Array.isArray(db.feedLikes)) {
    db.feedLikes = [];
    mutated = true;
  }
  if (!Array.isArray(db.feedComments)) {
    db.feedComments = getInitialSeedComments();
    mutated = true;
  }
  if (!Array.isArray(db.feedShares)) {
    db.feedShares = [];
    mutated = true;
  }
  if (!Array.isArray(db.feedSavedPosts)) {
    db.feedSavedPosts = [];
    mutated = true;
  }
  if (!Array.isArray(db.feedFollows)) {
    db.feedFollows = [];
    mutated = true;
  }
  if (!Array.isArray(db.feedReports)) {
    db.feedReports = [];
    mutated = true;
  }
  return mutated;
}

export function createFeedRouter({ readDb, writeDb, verifyToken }) {
  const router = express.Router();

  function resolveActor(req) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) return null;
    const payload = verifyToken(token);
    if (!payload) return null;

    const db = readDb();
    if (payload.role === 'candidate') {
      const cand = (db.candidates || []).find((c) => c.id === payload.id);
      if (!cand) return null;
      return {
        id: cand.id,
        role: 'candidate',
        name: cand.fullName || 'Candidate',
        designation: cand.currentDesignation || cand.headline || 'Job Seeker',
        company: cand.experience?.[0]?.company || '',
        avatar: cand.photoUrl || '',
        verified: Boolean(cand.emailVerified),
      };
    }

    if (payload.role === 'company' || payload.role === 'recruiter' || payload.companyId) {
      const compUser = (db.companyUsers || []).find((u) => u.id === payload.id);
      const comp = (db.companies || []).find((c) => c.id === (payload.companyId || compUser?.companyId));
      const isRecruiter =
        payload.role === 'recruiter' ||
        (compUser?.role || '').toLowerCase().includes('recruiter') ||
        (compUser?.role || '').toLowerCase().includes('hr');
      return {
        id: compUser?.id || payload.id,
        companyId: comp?.id || payload.companyId || null,
        role: isRecruiter ? 'recruiter' : 'company',
        name: isRecruiter ? compUser?.fullName || 'Recruiter' : comp?.name || compUser?.fullName || 'Company',
        designation: isRecruiter ? compUser?.role || 'Talent Recruiter' : 'Official Company Page',
        company: comp?.name || '',
        avatar: comp?.logoUrl || '',
        verified: comp?.verificationStatus === 'Verified',
      };
    }

    return null;
  }

  function requireActor(req, res, next) {
    const actor = resolveActor(req);
    if (!actor) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    req.actor = actor;
    next();
  }

  // GET /api/feed/posts - Paginated, filtered, searchable feed
  router.get('/posts', (req, res) => {
    const db = readDb();
    if (ensureFeedCollections(db)) {
      writeDb(db);
    }
    const actor = resolveActor(req);

    const {
      category = 'all',
      search = '',
      hashtag = '',
      sort = 'latest',
      page = '1',
      limit = '10',
      savedOnly = 'false',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(30, Math.max(1, parseInt(limit, 10) || 10));
    const q = String(search).trim().toLowerCase();
    const tagFilter = String(hashtag).trim().toLowerCase();

    const actorFollowIds = new Set(
      actor
        ? (db.feedFollows || [])
            .filter((f) => f.followerId === actor.id)
            .map((f) => f.targetId)
        : []
    );
    const actorSavedIds = new Set(
      actor
        ? (db.feedSavedPosts || [])
            .filter((s) => s.userId === actor.id)
            .map((s) => s.postId)
        : []
    );
    const actorLikedIds = new Set(
      actor
        ? (db.feedLikes || [])
            .filter((l) => l.userId === actor.id)
            .map((l) => l.postId)
        : []
    );

    let posts = (db.feedPosts || []).filter((p) => {
      if (p.isDraft) return false;
      if (p.visibility === 'logged_in' && !actor) return false;
      if (p.visibility === 'followers') {
        if (!actor) return false;
        if (p.authorId !== actor.id && !actorFollowIds.has(p.authorId)) return false;
      }
      if (savedOnly === 'true' && !actorSavedIds.has(p.id)) return false;

      if (category === 'companies' && p.authorRole !== 'company') return false;
      if (category === 'recruiters' && p.authorRole !== 'recruiter') return false;
      if (category === 'people' && p.authorRole !== 'candidate') return false;
      if (category === 'following') {
        if (!actor || !actorFollowIds.has(p.authorId)) return false;
      }
      if (
        category === 'internships' &&
        p.postType !== 'internship' &&
        p.nlpMetadata?.category !== 'internship'
      ) {
        return false;
      }
      if (
        category === 'jobs' &&
        !['hiring', 'job_opportunity', 'internship'].includes(p.postType) &&
        !p.jobAttachment
      ) {
        return false;
      }
      if (
        category === 'discussions' &&
        !['tech_discussion', 'career_advice', 'interview_tips', 'career_update'].includes(p.postType)
      ) {
        return false;
      }

      if (tagFilter) {
        const normalizedTag = tagFilter.startsWith('#') ? tagFilter : `#${tagFilter}`;
        if (!(p.hashtags || []).includes(normalizedTag)) return false;
      }

      if (q) {
        const hay = [
          p.content,
          p.authorName,
          p.authorCompany,
          p.authorDesignation,
          ...(p.hashtags || []),
          p.jobAttachment?.title || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    if (sort === 'for_you' || sort === 'relevant') {
      const candidateRecord = actor
        ? (db.candidates || []).find((c) => c.id === actor.id) || actor
        : {};
      const likedPostsList = (db.feedPosts || []).filter((p) => actorLikedIds.has(p.id));
      const appliedJobsList = actor
        ? (db.applications || [])
            .filter((a) => a.candidateId === actor.id)
            .map((a) => (db.jobs || []).find((j) => j.id === a.jobId))
            .filter(Boolean)
        : [];
      const userProfile = buildUserInterestProfile(candidateRecord, {
        likedPosts: likedPostsList,
        appliedJobs: appliedJobsList,
        followedIds: [...actorFollowIds],
      });
      posts = rankFeedPosts(
        posts.map((p) => ({
          ...p,
          isFollowingAuthor: actorFollowIds.has(p.authorId),
        })),
        userProfile
      );
    } else {
      posts = [...posts].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    const total = posts.length;
    const start = (pageNum - 1) * limitNum;
    const paged = posts.slice(start, start + limitNum).map((p) => ({
      ...p,
      isLiked: actorLikedIds.has(p.id),
      isSaved: actorSavedIds.has(p.id),
      isFollowingAuthor: actorFollowIds.has(p.authorId),
    }));

    res.json({
      posts: paged,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        hasMore: start + limitNum < total,
      },
    });
  });

  // POST /api/feed/posts - Create a new post (strict role-based permissions)
  router.post('/posts', requireActor, (req, res) => {
    const {
      content = '',
      postType = 'text',
      visibility = 'public',
      media = null,
      mediaItems = null,
      externalLink = null,
      jobAttachment = null,
      isDraft = false,
    } = req.body || {};

    const normalizedMediaItems = Array.isArray(mediaItems)
      ? mediaItems.filter((m) => m && m.dataUrl).slice(0, 6)
      : media && media.dataUrl
      ? [media]
      : [];

    const trimmedContent = String(content).trim();
    if (!trimmedContent && normalizedMediaItems.length === 0 && !jobAttachment) {
      return res.status(400).json({ error: 'Post content, media, or job details are required.' });
    }
    if (trimmedContent.length > 3000) {
      return res.status(400).json({ error: 'Post content cannot exceed 3000 characters.' });
    }

    // Strict role-based postType validation
    if (req.actor.role === 'candidate' && !ALLOWED_CANDIDATE_TYPES.has(postType)) {
      return res.status(403).json({
        error: 'Candidates cannot publish company or recruiter-only post types.',
      });
    }
    if (
      (req.actor.role === 'company' || req.actor.role === 'recruiter') &&
      !ALLOWED_COMPANY_TYPES.has(postType) &&
      !ALLOWED_CANDIDATE_TYPES.has(postType)
    ) {
      return res.status(400).json({ error: 'Invalid post type.' });
    }

    if (!['public', 'logged_in', 'followers'].includes(visibility)) {
      return res.status(400).json({ error: 'Invalid visibility setting.' });
    }

    // Validate media items if provided
    for (const item of normalizedMediaItems) {
      if (!ALLOWED_MEDIA_MIMES.has(item.mimeType)) {
        return res.status(400).json({ error: `Unsupported media file type: ${item.mimeType}` });
      }
      const approxBytes = Math.ceil((item.dataUrl.length * 3) / 4);
      if (approxBytes > MAX_MEDIA_BYTES) {
        return res.status(400).json({ error: `Media file ${item.filename || ''} exceeds 5MB limit.` });
      }
    }

    const db = readDb();
    ensureFeedCollections(db);

    const nowIso = new Date().toISOString();
    const enrichedMediaItems = normalizedMediaItems.map((item) => ({
      dataUrl: item.dataUrl,
      mimeType: item.mimeType,
      filename: item.filename || 'image.png',
      caption: item.caption ? String(item.caption).trim() : '',
      description: item.description ? String(item.description).trim() : '',
      altText: item.altText ? String(item.altText).trim() : '',
      visibility: item.visibility || visibility,
      uploadedAt: item.uploadedAt || nowIso,
      uploaderName: req.actor.name,
      ocrText: item.ocrText ? String(item.ocrText).slice(0, 1200) : '',
    }));

    const nlpMetadata = analyzePostNLP(trimmedContent, postType);

    const newPost = {
      id: `post-${crypto.randomUUID()}`,
      authorId: req.actor.id,
      authorRole: req.actor.role,
      authorName: req.actor.name,
      authorDesignation: req.actor.designation,
      authorCompany: req.actor.company,
      authorAvatar: req.actor.avatar,
      authorVerified: req.actor.verified,
      postType,
      visibility,
      content: trimmedContent,
      hashtags: extractHashtags(trimmedContent),
      media: enrichedMediaItems[0] || null,
      mediaItems: enrichedMediaItems,
      nlpMetadata,
      externalLink: externalLink ? String(externalLink).trim() : null,
      jobAttachment:
        req.actor.role !== 'candidate' && jobAttachment ? jobAttachment : null,
      isDraft: Boolean(isDraft),
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.feedPosts.unshift(newPost);
    writeDb(db);

    res.status(201).json({
      post: {
        ...newPost,
        isLiked: false,
        isSaved: false,
        isFollowingAuthor: false,
      },
    });
  });

  // PATCH /api/feed/posts/:id - Edit own post
  router.patch('/posts/:id', requireActor, (req, res) => {
    const db = readDb();
    ensureFeedCollections(db);
    const post = db.feedPosts.find((p) => p.id === req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    if (post.authorId !== req.actor.id) {
      return res.status(403).json({ error: 'You can only edit your own posts.' });
    }

    const { content, visibility, isDraft } = req.body || {};
    if (typeof content === 'string') {
      const trimmed = content.trim();
      if (!trimmed) return res.status(400).json({ error: 'Post content cannot be empty.' });
      post.content = trimmed;
      post.hashtags = extractHashtags(trimmed);
    }
    if (visibility && ['public', 'logged_in', 'followers'].includes(visibility)) {
      post.visibility = visibility;
    }
    if (typeof isDraft === 'boolean') {
      post.isDraft = isDraft;
    }
    post.updatedAt = new Date().toISOString();
    writeDb(db);

    res.json({ post });
  });

  // DELETE /api/feed/posts/:id - Delete own post
  router.delete('/posts/:id', requireActor, (req, res) => {
    const db = readDb();
    ensureFeedCollections(db);
    const idx = db.feedPosts.findIndex((p) => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Post not found.' });
    if (db.feedPosts[idx].authorId !== req.actor.id) {
      return res.status(403).json({ error: 'You can only delete your own posts.' });
    }

    const [removed] = db.feedPosts.splice(idx, 1);
    db.feedLikes = db.feedLikes.filter((l) => l.postId !== removed.id);
    db.feedComments = db.feedComments.filter((c) => c.postId !== removed.id);
    db.feedSavedPosts = db.feedSavedPosts.filter((s) => s.postId !== removed.id);
    writeDb(db);

    res.json({ deleted: true, id: removed.id });
  });

  // POST /api/feed/posts/:id/like - Toggle like/unlike (duplicate-safe)
  router.post('/posts/:id/like', requireActor, (req, res) => {
    const db = readDb();
    ensureFeedCollections(db);
    const post = db.feedPosts.find((p) => p.id === req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });

    const existingIdx = db.feedLikes.findIndex(
      (l) => l.postId === post.id && l.userId === req.actor.id
    );

    let isLiked = false;
    if (existingIdx !== -1) {
      db.feedLikes.splice(existingIdx, 1);
      post.likesCount = Math.max(0, (post.likesCount || 0) - 1);
      isLiked = false;
    } else {
      db.feedLikes.push({
        id: `like-${crypto.randomUUID()}`,
        postId: post.id,
        userId: req.actor.id,
        createdAt: new Date().toISOString(),
      });
      post.likesCount = (post.likesCount || 0) + 1;
      isLiked = true;
    }

    writeDb(db);
    res.json({ isLiked, likesCount: post.likesCount });
  });

  // GET /api/feed/posts/:id/comments - List comments & replies
  router.get('/posts/:id/comments', (req, res) => {
    const db = readDb();
    ensureFeedCollections(db);
    const comments = (db.feedComments || [])
      .filter((c) => c.postId === req.params.id)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    res.json({ comments });
  });

  // POST /api/feed/posts/:id/comments - Add comment or reply
  router.post('/posts/:id/comments', requireActor, (req, res) => {
    const db = readDb();
    ensureFeedCollections(db);
    const post = db.feedPosts.find((p) => p.id === req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });

    const { content = '', parentCommentId = null } = req.body || {};
    const trimmed = String(content).trim();
    if (!trimmed) return res.status(400).json({ error: 'Comment cannot be empty.' });
    if (trimmed.length > 1200) {
      return res.status(400).json({ error: 'Comment cannot exceed 1200 characters.' });
    }

    const nowIso = new Date().toISOString();
    const comment = {
      id: `comm-${crypto.randomUUID()}`,
      postId: post.id,
      parentCommentId: parentCommentId || null,
      authorId: req.actor.id,
      authorRole: req.actor.role,
      authorName: req.actor.name,
      authorDesignation: req.actor.designation,
      content: trimmed,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.feedComments.push(comment);
    post.commentsCount = (post.commentsCount || 0) + 1;
    writeDb(db);

    res.status(201).json({ comment, commentsCount: post.commentsCount });
  });

  // PATCH /api/feed/comments/:commentId - Edit own comment
  router.patch('/comments/:commentId', requireActor, (req, res) => {
    const db = readDb();
    ensureFeedCollections(db);
    const comment = db.feedComments.find((c) => c.id === req.params.commentId);
    if (!comment) return res.status(404).json({ error: 'Comment not found.' });
    if (comment.authorId !== req.actor.id) {
      return res.status(403).json({ error: 'You can only edit your own comments.' });
    }

    const trimmed = String(req.body?.content || '').trim();
    if (!trimmed) return res.status(400).json({ error: 'Comment cannot be empty.' });
    comment.content = trimmed;
    comment.updatedAt = new Date().toISOString();
    writeDb(db);

    res.json({ comment });
  });

  // DELETE /api/feed/comments/:commentId - Delete own comment
  router.delete('/comments/:commentId', requireActor, (req, res) => {
    const db = readDb();
    ensureFeedCollections(db);
    const idx = db.feedComments.findIndex((c) => c.id === req.params.commentId);
    if (idx === -1) return res.status(404).json({ error: 'Comment not found.' });
    if (db.feedComments[idx].authorId !== req.actor.id) {
      return res.status(403).json({ error: 'You can only delete your own comments.' });
    }

    const [removed] = db.feedComments.splice(idx, 1);
    const post = db.feedPosts.find((p) => p.id === removed.postId);
    if (post) {
      post.commentsCount = Math.max(0, (post.commentsCount || 0) - 1);
    }
    writeDb(db);

    res.json({ deleted: true, commentsCount: post?.commentsCount ?? 0 });
  });

  // POST /api/feed/posts/:id/share - Share post
  router.post('/posts/:id/share', requireActor, (req, res) => {
    const db = readDb();
    ensureFeedCollections(db);
    const post = db.feedPosts.find((p) => p.id === req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });

    db.feedShares.push({
      id: `share-${crypto.randomUUID()}`,
      postId: post.id,
      userId: req.actor.id,
      createdAt: new Date().toISOString(),
    });
    post.sharesCount = (post.sharesCount || 0) + 1;
    writeDb(db);

    res.json({ sharesCount: post.sharesCount });
  });

  // POST /api/feed/posts/:id/save - Toggle save/unsave post
  router.post('/posts/:id/save', requireActor, (req, res) => {
    const db = readDb();
    ensureFeedCollections(db);
    const post = db.feedPosts.find((p) => p.id === req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });

    const idx = db.feedSavedPosts.findIndex(
      (s) => s.postId === post.id && s.userId === req.actor.id
    );
    let isSaved = false;
    if (idx !== -1) {
      db.feedSavedPosts.splice(idx, 1);
      isSaved = false;
    } else {
      db.feedSavedPosts.push({
        id: `save-${crypto.randomUUID()}`,
        postId: post.id,
        userId: req.actor.id,
        createdAt: new Date().toISOString(),
      });
      isSaved = true;
    }
    writeDb(db);

    res.json({ isSaved });
  });

  // POST /api/feed/posts/:id/report - Report inappropriate post
  router.post('/posts/:id/report', requireActor, (req, res) => {
    const db = readDb();
    ensureFeedCollections(db);
    const post = db.feedPosts.find((p) => p.id === req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });

    const reason = String(req.body?.reason || 'Inappropriate content').trim();
    db.feedReports.push({
      id: `rep-${crypto.randomUUID()}`,
      postId: post.id,
      reporterId: req.actor.id,
      reason,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);

    res.json({ reported: true });
  });

  // POST /api/feed/follow - Follow/unfollow user or company
  router.post('/follow', requireActor, (req, res) => {
    const { targetId, targetType = 'user' } = req.body || {};
    if (!targetId) return res.status(400).json({ error: 'targetId is required.' });
    if (targetId === req.actor.id) {
      return res.status(400).json({ error: 'You cannot follow yourself.' });
    }

    const db = readDb();
    ensureFeedCollections(db);
    const idx = db.feedFollows.findIndex(
      (f) => f.followerId === req.actor.id && f.targetId === targetId
    );

    let isFollowing = false;
    if (idx !== -1) {
      db.feedFollows.splice(idx, 1);
      isFollowing = false;
    } else {
      db.feedFollows.push({
        id: `fol-${crypto.randomUUID()}`,
        followerId: req.actor.id,
        targetId,
        targetType,
        createdAt: new Date().toISOString(),
      });
      isFollowing = true;
    }
    writeDb(db);

    res.json({ isFollowing, targetId });
  });

  // GET /api/feed/discovery - Trending topics, recommended companies, recruiters, events
  router.get('/discovery', (req, res) => {
    const db = readDb();
    ensureFeedCollections(db);
    const actor = resolveActor(req);

    const followSet = new Set(
      actor
        ? (db.feedFollows || [])
            .filter((f) => f.followerId === actor.id)
            .map((f) => f.targetId)
        : []
    );

    const tagCounts = new Map();
    for (const p of db.feedPosts || []) {
      if (p.isDraft) continue;
      for (const tag of p.hashtags || []) {
        tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
      }
    }
    const trendingTopics = [...tagCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([tag, count]) => ({ tag, count }));

    const recommendedCompanies = (db.companies || []).slice(0, 4).map((c) => ({
      id: c.id,
      name: c.name,
      industry: c.industry || 'Technology',
      location: c.location || 'India',
      isFollowing: followSet.has(c.id),
    }));

    const suggestedRecruiters = [
      {
        id: 'rec-seed-1',
        name: 'Ananya Sharma',
        designation: 'Lead Technical Recruiter',
        company: 'Flipkart',
        isFollowing: followSet.has('rec-seed-1'),
      },
      {
        id: 'rec-seed-2',
        name: 'Vikram Nair',
        designation: 'Engineering Talent Partner',
        company: 'Razorpay',
        isFollowing: followSet.has('rec-seed-2'),
      },
    ];

    const upcomingEvents = [
      {
        id: 'evt-1',
        title: 'Frontend System Design Masterclass',
        date: 'Dec 28, 2026 • 6:00 PM IST',
        host: 'JobNest Career Lab',
      },
      {
        id: 'evt-2',
        title: 'Bengaluru Tech Hiring Drive 2027',
        date: 'Jan 05, 2027 • 10:00 AM IST',
        host: 'TCS Digital & Partners',
      },
    ];

    res.json({
      trendingTopics,
      recommendedCompanies,
      suggestedRecruiters,
      upcomingEvents,
    });
  });

  // PUT /api/feed/posts/:id - Edit owned post
  router.put('/posts/:id', requireActor, (req, res) => {
    const { id } = req.params;
    const { content, postType, visibility } = req.body || {};
    const db = readDb();
    ensureFeedCollections(db);

    const idx = (db.feedPosts || []).findIndex((p) => p.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Post not found.' });
    const post = db.feedPosts[idx];
    if (post.authorId !== req.actor.id && req.actor.role !== 'super_admin') {
      return res.status(403).json({ error: 'You can only edit your own posts.' });
    }

    const updatedContent = content !== undefined ? String(content).trim() : post.content;
    if (updatedContent.length > 3000) {
      return res.status(400).json({ error: 'Post content cannot exceed 3000 characters.' });
    }

    const nextType = postType || post.postType;
    const nextVisibility =
      visibility && ['public', 'logged_in', 'followers'].includes(visibility)
        ? visibility
        : post.visibility;

    db.feedPosts[idx] = {
      ...post,
      content: updatedContent,
      postType: nextType,
      visibility: nextVisibility,
      hashtags: extractHashtags(updatedContent),
      nlpMetadata: analyzePostNLP(updatedContent, nextType),
      updatedAt: new Date().toISOString(),
      isEdited: true,
    };

    writeDb(db);
    res.json({ post: db.feedPosts[idx] });
  });

  // POST /api/feed/posts/analyze-image - OCR & NLP poster intelligence
  router.post('/posts/analyze-image', requireActor, async (req, res) => {
    try {
      const { dataUrl, filename = '', mimeType = '' } = req.body || {};
      if (!dataUrl || !ALLOWED_MEDIA_MIMES.has(mimeType)) {
        return res.status(400).json({ error: 'Valid image dataUrl and mimeType are required.' });
      }
      const analysis = await analyzeUploadedImage({ dataUrl, filename, mimeType });
      res.json({ analysis });
    } catch (err) {
      res.status(500).json({ error: err.message || 'Image analysis failed.' });
    }
  });

  // GET /api/feed/ml/insights - User interest insights, trending skills & model evaluation
  router.get('/ml/insights', (req, res) => {
    const db = readDb();
    ensureFeedCollections(db);
    const actor = resolveActor(req);

    const candidateRecord = actor
      ? (db.candidates || []).find((c) => c.id === actor.id) || actor
      : {};
    const actorLikedIds = new Set(
      actor ? (db.feedLikes || []).filter((l) => l.userId === actor.id).map((l) => l.postId) : []
    );
    const actorFollowIds = new Set(
      actor ? (db.feedFollows || []).filter((f) => f.followerId === actor.id).map((f) => f.targetId) : []
    );

    const userProfile = buildUserInterestProfile(candidateRecord, {
      likedPosts: (db.feedPosts || []).filter((p) => actorLikedIds.has(p.id)),
      followedIds: [...actorFollowIds],
    });

    const ranked = rankFeedPosts(db.feedPosts || [], userProfile);
    const relevantGroundTruth = new Set(
      (db.feedPosts || [])
        .filter((p) => actorLikedIds.has(p.id) || (p.likesCount || 0) >= 20)
        .map((p) => p.id)
    );
    const evaluation = evaluateRecommendations(
      ranked.map((p) => p.id),
      relevantGroundTruth,
      5
    );

    const skillFreq = new Map();
    for (const p of db.feedPosts || []) {
      const skills = p.nlpMetadata?.skills || analyzePostNLP(p.content, p.postType).skills;
      for (const s of skills) {
        skillFreq.set(s, (skillFreq.get(s) || 0) + 1);
      }
    }
    const trendingSkills = [...skillFreq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([skill, count]) => ({ skill, count }));

    res.json({
      modelVersion: MODEL_VERSION,
      userInterests: {
        skills: userProfile.skills.slice(0, 10),
        interests: userProfile.interests.slice(0, 8),
        location: userProfile.location || null,
      },
      trendingSkills,
      evaluation,
    });
  });

  router.post('/api/feed/posts/:id/feedback', (req, res) => {
    const { id } = req.params;
    const { action } = req.body || {};
    const actor = req.user || req.session?.user || { id: 'guest' };
    if (!['not_interested', 'hide', 'mute_author', 'more_like_this'].includes(action)) {
      return res.status(400).json({ error: 'Invalid feedback action' });
    }
    db.feedFeedback = db.feedFeedback || [];
    db.feedFeedback.push({
      id: `fb-${crypto.randomUUID()}`,
      postId: id,
      userId: actor.id,
      action,
      createdAt: new Date().toISOString(),
    });
    res.json({ ok: true, postId: id, action });
  });

  return router;
}
