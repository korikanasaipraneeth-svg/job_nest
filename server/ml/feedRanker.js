import { normalizeSkill } from '../networkMlRoutes.js';
import { analyzePostNLP, computeSemanticPostSimilarity } from './nlpEngine.js';

export const MODEL_VERSION = 'v2.1.0-content-hybrid';

export const DEFAULT_RANKING_WEIGHTS = {
  interestMatch: 0.30,
  skillsRelevance: 0.20,
  contentSimilarity: 0.15,
  relationship: 0.10,
  engagementQuality: 0.10,
  freshness: 0.10,
  locationRelevance: 0.05,
};

export function buildUserInterestProfile(user = {}, interactions = {}) {
  const skills = new Set((user.skills || []).map(normalizeSkill).filter(Boolean));
  const interests = new Set(
    [
      ...(user.interests || []),
      ...(user.preferredRoles || []),
      ...(user.careerInterests || []),
    ]
      .map((s) => String(s).trim().toLowerCase())
      .filter(Boolean)
  );

  const likedText = (interactions.likedPosts || []).map((p) => p.content || '').join(' ');
  const appliedText = (interactions.appliedJobs || []).map((j) => `${j.title || ''} ${(j.skills || []).join(' ')}`).join(' ');
  const followedIds = new Set(interactions.followedIds || []);

  const inferredNlp = analyzePostNLP(`${user.headline || ''} ${user.bio || ''} ${likedText} ${appliedText}`);
  for (const s of inferredNlp.skills) skills.add(s);

  return {
    userId: user.id || null,
    skills: [...skills],
    interests: [...interests],
    location: String(user.location || user.preferredLocation || '').toLowerCase(),
    headline: String(user.headline || user.designation || ''),
    bio: String(user.bio || ''),
    followedIds,
    interactionText: `${user.headline || ''} ${user.bio || ''} ${[...skills].join(' ')} ${likedText} ${appliedText}`.trim(),
  };
}

export function scorePostForUser(post, userProfile, weights = DEFAULT_RANKING_WEIGHTS) {
  const postText = `${post.content || ''} ${(post.hashtags || []).join(' ')} ${post.jobAttachment?.title || ''} ${post.media?.ocrText || ''}`;
  const postNlp = post.nlpMetadata || analyzePostNLP(postText, post.postType);

  // 1. User Interest Match (30%)
  const userInterests = new Set([...userProfile.interests, ...userProfile.skills]);
  const postTopics = new Set([
    ...postNlp.skills,
    ...(post.hashtags || []).map((h) => h.replace(/^#/, '').toLowerCase()),
    postNlp.category,
  ]);
  let interestHits = 0;
  for (const t of postTopics) {
    if (userInterests.has(t)) interestHits += 1;
  }
  const interestScore = userInterests.size ? Math.min(1, interestHits / Math.min(4, userInterests.size)) : 0.4;

  // 2. Skills & Career Relevance (20%)
  const candSkills = new Set(userProfile.skills);
  const matchedSkills = postNlp.skills.filter((s) => candSkills.has(s));
  const skillsScore = postNlp.skills.length
    ? Math.min(1, matchedSkills.length / Math.min(3, postNlp.skills.length))
    : 0.35;

  // 3. Content Similarity (15%)
  const contentSim = userProfile.interactionText
    ? computeSemanticPostSimilarity(userProfile.interactionText, postText)
    : 0.3;

  // 4. User-Company / Author Relationship (10%)
  const isFollowing = userProfile.followedIds.has(post.authorId) || Boolean(post.isFollowingAuthor);
  const relationshipScore = isFollowing ? 1.0 : post.authorVerified ? 0.45 : 0.2;

  // 5. Engagement Quality (10%)
  const rawEngagement = (post.likesCount || 0) * 1 + (post.commentsCount || 0) * 2.5 + (post.sharesCount || 0) * 3;
  const engagementScore = Math.min(1, Math.log10(1 + rawEngagement) / 2.5);

  // 6. Post Freshness (10%) - exponential decay over 72h
  const ageHours = Math.max(0, (Date.now() - new Date(post.createdAt || Date.now()).getTime()) / 3600000);
  const freshnessScore = Math.exp(-ageHours / 72);

  // 7. Location Relevance (5%)
  const userLoc = userProfile.location.split(',')[0].trim();
  const postLocs = [
    ...(postNlp.locations || []),
    String(post.jobAttachment?.location || '').toLowerCase(),
  ].join(' ');
  const locationScore =
    postLocs.includes('remote') || (userLoc && postLocs.includes(userLoc)) ? 1.0 : 0.3;

  const totalScore =
    interestScore * weights.interestMatch +
    skillsScore * weights.skillsRelevance +
    contentSim * weights.contentSimilarity +
    relationshipScore * weights.relationship +
    engagementScore * weights.engagementQuality +
    freshnessScore * weights.freshness +
    locationScore * weights.locationRelevance;

  // Determine subtle recommendation badge & explanation
  let recommendationTag = null;
  let recommendationReason = null;

  if (matchedSkills.length >= 1) {
    recommendationTag = 'Recommended for your skills';
    recommendationReason = `Recommended because you have ${matchedSkills.slice(0, 3).join(', ')} in your profile.`;
  } else if (isFollowing) {
    recommendationTag = 'From your network';
    recommendationReason = `From ${post.authorName}, whom you follow.`;
  } else if (['hiring', 'internship', 'job_opportunity'].includes(postNlp.category) && totalScore >= 0.48) {
    recommendationTag = 'Relevant to your career';
    recommendationReason = 'Matches your career interests and recent activity.';
  } else if (engagementScore >= 0.65) {
    recommendationTag = 'Trending in your industry';
    recommendationReason = 'High engagement from professionals in your field.';
  }

  return {
    score: Number(totalScore.toFixed(4)),
    modelVersion: MODEL_VERSION,
    nlpMetadata: postNlp,
    recommendationTag,
    recommendationReason,
  };
}

export function rankFeedPosts(posts = [], userProfile = null, weights = DEFAULT_RANKING_WEIGHTS) {
  const seenContent = new Set();
  const scored = [];

  for (const post of posts) {
    // Duplicate-content suppression
    const sig = String(post.content || '').trim().toLowerCase().slice(0, 120);
    if (sig && seenContent.has(sig)) continue;
    if (sig) seenContent.add(sig);

    const ml = userProfile
      ? scorePostForUser(post, userProfile, weights)
      : { score: 0.5, modelVersion: MODEL_VERSION, nlpMetadata: analyzePostNLP(post.content, post.postType), recommendationTag: null, recommendationReason: null };

    scored.push({
      ...post,
      mlScore: ml.score,
      modelVersion: ml.modelVersion,
      nlpMetadata: ml.nlpMetadata,
      recommendationTag: ml.recommendationTag,
      recommendationReason: ml.recommendationReason,
    });
  }

  // Sort by ML score descending
  scored.sort((a, b) => b.mlScore - a.mlScore);

  // Light diversity pass: avoid >2 consecutive posts from same author
  const diversified = [];
  const deferred = [];
  for (const item of scored) {
    const len = diversified.length;
    if (len >= 2 && diversified[len - 1].authorId === item.authorId && diversified[len - 2].authorId === item.authorId) {
      deferred.push(item);
    } else {
      diversified.push(item);
    }
  }
  return [...diversified, ...deferred];
}
