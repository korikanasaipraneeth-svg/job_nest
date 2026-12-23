import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ThumbsUp,
  MessageSquare,
  Repeat2,
  Bookmark,
  MoreHorizontal,
  BadgeCheck,
  Briefcase,
  Flag,
  Pencil,
  Trash2,
  UserPlus,
  UserCheck,
  Send,
  CornerDownRight,
  ArrowUpRight,
  MapPin,
  Clock,
  Wallet,
  Globe,
  Users,
  Lock,
  EyeOff,
  Link2,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  FileText,
  ExternalLink,
  X,
  ThumbsDown,
} from 'lucide-react';
import ImageLightbox from './ImageLightbox';
import './Feed.css';

const POST_TYPE_LABELS = {
  hiring: 'Hiring Announcement',
  internship: 'Internship Announcement',
  job_opportunity: 'Job Opportunity',
  company_update: 'Company Update',
  workplace_event: 'Workplace Event',
  interview_tips: 'Interview Tips',
  career_advice: 'Career Advice',
  achievement: 'Achievement',
  project: 'Project Update',
  certification: 'Certification',
  career_update: 'Career Update',
  tech_discussion: 'Tech Discussion',
  experience: 'Experience',
};

function formatTimeAgo(iso) {
  if (!iso) return 'Just now';
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString();
}

function VisibilityIcon({ visibility }) {
  if (visibility === 'followers') return <Users className="h-3 w-3 text-slate-400" title="Followers only" />;
  if (visibility === 'logged_in') return <Lock className="h-3 w-3 text-slate-400" title="Members only" />;
  return <Globe className="h-3 w-3 text-slate-400" title="Public" />;
}

export default function FeedPostCard({
  post,
  currentUserId,
  apiFetch,
  onHashtagClick,
  onPostUpdated,
  onPostDeleted,
  onFollowToggled,
}) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content);
  const [savingEdit, setSavingEdit] = useState(false);

  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyToId, setReplyToId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentText, setEditingCommentText] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const carouselRef = useRef(null);

  if (hidden) return null;

  const isOwner = currentUserId && post.authorId === currentUserId;
  const initial = (post.authorName || 'U').charAt(0).toUpperCase();

  const mediaList =
    Array.isArray(post.mediaItems) && post.mediaItems.length > 0
      ? post.mediaItems
      : post.media && post.media.dataUrl
      ? [post.media]
      : [];

  const handleLike = async () => {
    if (pendingAction === 'like') return;
    setPendingAction('like');
    try {
      const res = await apiFetch(`/api/feed/posts/${post.id}/like`, { method: 'POST' });
      onPostUpdated?.({
        ...post,
        isLiked: res.isLiked,
        likesCount: res.likesCount,
      });
    } catch {
      setActionNotice('Could not update like. Please try again.');
      setTimeout(() => setActionNotice(''), 2500);
    } finally {
      setPendingAction(null);
    }
  };

  const handleSave = async () => {
    if (pendingAction === 'save') return;
    setPendingAction('save');
    try {
      const res = await apiFetch(`/api/feed/posts/${post.id}/save`, { method: 'POST' });
      onPostUpdated?.({ ...post, isSaved: res.isSaved });
      setActionNotice(res.isSaved ? 'Post saved' : 'Removed from saved');
      setTimeout(() => setActionNotice(''), 2000);
    } catch {
      setActionNotice('Could not save post.');
      setTimeout(() => setActionNotice(''), 2500);
    } finally {
      setPendingAction(null);
    }
  };

  const handleRepost = async () => {
    if (pendingAction === 'repost') return;
    setPendingAction('repost');
    try {
      const res = await apiFetch(`/api/feed/posts/${post.id}/share`, { method: 'POST' });
      onPostUpdated?.({ ...post, sharesCount: res.sharesCount ?? (post.sharesCount || 0) + 1 });
      setActionNotice('Post reposted to your network');
      setTimeout(() => setActionNotice(''), 2000);
    } catch {
      setActionNotice('Could not repost.');
      setTimeout(() => setActionNotice(''), 2500);
    } finally {
      setPendingAction(null);
    }
  };

  const handleSend = () => {
    navigate('/candidate/communication', {
      state: {
        sharedPost: {
          id: post.id,
          authorName: post.authorName,
          content: post.content?.slice(0, 180) || '',
        },
      },
    });
  };

  const handleCopyLink = async () => {
    try {
      const url = `${window.location.origin}${window.location.pathname}?post=${post.id}`;
      await navigator.clipboard.writeText(url);
      setActionNotice('Post link copied');
      setTimeout(() => setActionNotice(''), 2000);
    } catch {
      setActionNotice('Unable to copy link');
    }
    setMenuOpen(false);
  };

  const handleFollow = async () => {
    if (pendingAction === 'follow') return;
    setPendingAction('follow');
    try {
      const res = await apiFetch('/api/feed/follow', {
        method: 'POST',
        body: JSON.stringify({ targetId: post.authorId }),
      });
      onFollowToggled?.(post.authorId, res.isFollowing);
    } catch {
      setActionNotice('Could not update follow status.');
      setTimeout(() => setActionNotice(''), 2000);
    } finally {
      setPendingAction(null);
    }
  };

  const handleSaveEdit = async () => {
    if (!editContent.trim() || savingEdit) return;
    setSavingEdit(true);
    try {
      const res = await apiFetch(`/api/feed/posts/${post.id}`, {
        method: 'PUT',
        body: JSON.stringify({ content: editContent.trim() }),
      });
      onPostUpdated?.({ ...post, ...res.post });
      setEditing(false);
      setActionNotice('Post updated');
      setTimeout(() => setActionNotice(''), 2000);
    } catch {
      setActionNotice('Failed to update post');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    setMenuOpen(false);
    try {
      await apiFetch(`/api/feed/posts/${post.id}`, { method: 'DELETE' });
      onPostDeleted?.(post.id);
    } catch {
      setActionNotice('Failed to delete post');
    }
  };

  const handleReport = async () => {
    setMenuOpen(false);
    try {
      await apiFetch(`/api/feed/posts/${post.id}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Inappropriate or spam content' }),
      });
      setActionNotice('Post reported for review');
      setTimeout(() => setActionNotice(''), 2500);
    } catch {
      setActionNotice('Could not submit report');
    }
  };

  const toggleComments = async () => {
    const next = !showComments;
    setShowComments(next);
    if (next && comments.length === 0) {
      setLoadingComments(true);
      try {
        const res = await apiFetch(`/api/feed/posts/${post.id}/comments`);
        setComments(res.comments || []);
      } catch {
        setActionNotice('Could not load comments');
      } finally {
        setLoadingComments(false);
      }
    }
  };

  const handleAddComment = async (e, parentId = null) => {
    e.preventDefault();
    const text = (parentId ? replyText : commentText).trim();
    if (!text) return;
    try {
      const res = await apiFetch(`/api/feed/posts/${post.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content: text, parentId }),
      });
      if (res.comment) {
        setComments((prev) => [...prev, res.comment]);
        onPostUpdated?.({ ...post, commentsCount: (post.commentsCount || 0) + 1 });
      }
      if (parentId) {
        setReplyText('');
        setReplyToId(null);
      } else {
        setCommentText('');
      }
    } catch {
      setActionNotice('Could not post comment');
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await apiFetch(`/api/feed/comments/${commentId}`, { method: 'DELETE' });
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      onPostUpdated?.({ ...post, commentsCount: Math.max(0, (post.commentsCount || 1) - 1) });
    } catch {
      setActionNotice('Could not delete comment');
    }
  };

  const renderContentWithLinksAndTags = (text = '') => {
    const parts = String(text).split(/(#[a-zA-Z0-9_]+|https?:\/\/[^\s]+)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('#')) {
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onHashtagClick?.(part.toLowerCase())}
            className="font-medium text-indigo-600 hover:underline"
          >
            {part}
          </button>
        );
      }
      if (part.startsWith('http://') || part.startsWith('https://')) {
        return (
          <a
            key={idx}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-600 hover:underline break-all"
          >
            {part}
          </a>
        );
      }
      return part;
    });
  };

  const isLongText = (post.content || '').length > 260;
  const visibleContent =
    isLongText && !expanded ? `${post.content.slice(0, 260)}...` : post.content;

  return (
    <article className="feed-post">
      {(post.recommendationTag || post.contextLabel || post.isSponsored) && (
        <div className="feed-post-context" title={post.recommendationReason || ''}>
          <div className="feed-post-context-left">
            <Sparkles size={13} color="#0a66c2" />
            <strong>{post.contextLabel || post.recommendationTag || 'Suggested'}</strong>
            {post.recommendationReason && <span>• {post.recommendationReason}</span>}
          </div>
          {!isOwner && (
            <button
              type="button"
              className="feed-post-context-dismiss"
              aria-label="Not interested"
              title="Not interested"
              onClick={() => {
                setHidden(true);
                apiFetch?.(`/api/feed/posts/${post.id}/feedback`, {
                  method: 'POST',
                  body: JSON.stringify({ action: 'not_interested' }),
                }).catch(() => {});
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>
      )}

      {/* 1. POST HEADER */}
      <div className="feed-post-header">
        <div className="feed-post-author">
          {post.authorAvatar ? (
            <img src={post.authorAvatar} alt={post.authorName} className="feed-avatar" />
          ) : (
            <div className="feed-avatar">{initial}</div>
          )}

          <div className="feed-post-author-meta">
            <div className="feed-post-author-row">
              <span className="feed-post-author-name">{post.authorName}</span>
              {post.authorVerified && <BadgeCheck size={15} color="#4f46e5" title="Verified" />}
              {post.postType && post.postType !== 'text' && POST_TYPE_LABELS[post.postType] && (
                <span className="feed-post-badge">{POST_TYPE_LABELS[post.postType]}</span>
              )}
            </div>
            <p className="feed-post-designation">
              {post.authorDesignation || post.authorCompany || 'Member'}
            </p>
            <div className="feed-post-time">
              {post.isSponsored || post.isPromoted ? (
                <span className="feed-sponsored-label">Promoted</span>
              ) : (
                <>
                  <span>{formatTimeAgo(post.createdAt)}</span>
                  <span>•</span>
                  <VisibilityIcon visibility={post.visibility} />
                  {post.isEdited && <span>• Edited</span>}
                </>
              )}
            </div>
          </div>
        </div>

        <div className="feed-post-header-actions">
          {!isOwner && (
            <button
              type="button"
              onClick={handleFollow}
              className={`feed-follow-btn ${post.isFollowingAuthor ? 'following' : ''}`}
            >
              {post.isFollowingAuthor ? (
                <>
                  <UserCheck size={14} />
                  Following
                </>
              ) : (
                <>
                  <UserPlus size={14} />
                  Follow
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="feed-icon-btn"
            aria-label="Post options"
          >
            <MoreHorizontal size={18} />
          </button>

          {menuOpen && (
            <div className="feed-menu-dropdown">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  handleSave();
                }}
                className="feed-menu-item"
              >
                <Bookmark size={14} />
                {post.isSaved ? 'Unsave post' : 'Save post'}
              </button>
              <button type="button" onClick={handleCopyLink} className="feed-menu-item">
                <Link2 size={14} />
                Copy post link
              </button>
              {isOwner ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setEditing(true);
                    }}
                    className="feed-menu-item"
                  >
                    <Pencil size={14} />
                    Edit post
                  </button>
                  <button type="button" onClick={handleDelete} className="feed-menu-item danger">
                    <Trash2 size={14} />
                    Delete post
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setHidden(true);
                    }}
                    className="feed-menu-item"
                  >
                    <EyeOff size={14} />
                    Hide post
                  </button>
                  <button type="button" onClick={handleReport} className="feed-menu-item danger">
                    <Flag size={14} />
                    Report post
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 2. POST CONTENT */}
      <div className="feed-post-body">
        {editing ? (
          <div className="space-y-2">
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={4}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={savingEdit}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {savingEdit ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        ) : (
          <div>
            {renderContentWithLinksAndTags(visibleContent)}
            {isLongText && (
              <button
                type="button"
                onClick={() => setExpanded((e) => !e)}
                className="feed-see-more-btn"
              >
                {expanded ? 'See less' : '...more'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* 3. IMAGE-FIRST MEDIA PRESENTATION & HORIZONTAL CAROUSEL */}
      {mediaList.length === 1 && mediaList[0].mimeType?.startsWith('video/') && (
        <div className="feed-video-wrap">
          <video controls preload="metadata" poster={mediaList[0].posterUrl || undefined}>
            <source src={mediaList[0].dataUrl} type={mediaList[0].mimeType} />
          </video>
        </div>
      )}

      {mediaList.length === 1 && !mediaList[0].mimeType?.startsWith('video/') && (
        <div
          className="feed-media-single"
          onClick={() => setLightboxIndex(0)}
        >
          <img
            src={mediaList[0].dataUrl}
            alt={mediaList[0].altText || mediaList[0].caption || `${post.authorName} post image`}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>
      )}

      {mediaList.length > 1 && (
        <div className="feed-carousel-wrap">
          <span className="feed-carousel-counter">
            {carouselIndex + 1} / {mediaList.length}
          </span>

          {carouselIndex > 0 && (
            <button
              type="button"
              className="feed-carousel-nav-btn prev"
              aria-label="Previous image"
              onClick={() => {
                const nextIdx = Math.max(0, carouselIndex - 1);
                setCarouselIndex(nextIdx);
                carouselRef.current?.children[nextIdx]?.scrollIntoView({
                  behavior: 'smooth',
                  inline: 'start',
                  block: 'nearest',
                });
              }}
            >
              <ChevronLeft size={18} />
            </button>
          )}

          <div
            ref={carouselRef}
            className="feed-carousel-track"
            onScroll={(e) => {
              const el = e.currentTarget;
              const slideWidth = el.firstElementChild?.clientWidth || 1;
              const idx = Math.round(el.scrollLeft / slideWidth);
              if (idx !== carouselIndex && idx >= 0 && idx < mediaList.length) {
                setCarouselIndex(idx);
              }
            }}
          >
            {mediaList.map((item, idx) => (
              <div
                key={idx}
                className="feed-carousel-slide"
                onClick={() => setLightboxIndex(idx)}
              >
                <div className="feed-carousel-slide-img-wrap">
                  <img
                    src={item.dataUrl}
                    alt={item.altText || item.caption || `Slide ${idx + 1}`}
                    loading="lazy"
                  />
                </div>
                {(item.caption || item.altText) && (
                  <div className="feed-carousel-slide-caption">
                    {item.caption || item.altText}
                  </div>
                )}
              </div>
            ))}
          </div>

          {carouselIndex < mediaList.length - 1 && (
            <button
              type="button"
              className="feed-carousel-nav-btn next"
              aria-label="Next image"
              onClick={() => {
                const nextIdx = Math.min(mediaList.length - 1, carouselIndex + 1);
                setCarouselIndex(nextIdx);
                carouselRef.current?.children[nextIdx]?.scrollIntoView({
                  behavior: 'smooth',
                  inline: 'start',
                  block: 'nearest',
                });
              }}
            >
              <ChevronRight size={18} />
            </button>
          )}
        </div>
      )}

      {/* 4. PROMOTIONAL / JOB / INTERNSHIP CTA BAR */}
      {(post.jobAttachment || post.ctaUrl || post.promoHeadline) && (
        <div className="feed-promo-bar">
          <div className="feed-promo-meta">
            <p className="feed-promo-title">
              {post.promoHeadline || post.jobAttachment?.title || 'Opportunity'}
            </p>
            <p className="feed-promo-sub">
              {post.submissionsCount
                ? `${Number(post.submissionsCount).toLocaleString()} submits`
                : [
                    post.jobAttachment?.location,
                    post.jobAttachment?.workMode,
                    post.jobAttachment?.salary,
                  ]
                    .filter(Boolean)
                    .join(' • ') || post.authorCompany || post.authorName}
            </p>
          </div>
          {post.ctaUrl ? (
            <a
              href={post.ctaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="feed-promo-cta"
            >
              {post.ctaLabel || 'Apply Now'}
              <ArrowUpRight size={14} />
            </a>
          ) : (
            <button
              type="button"
              onClick={() =>
                navigate(
                  post.jobAttachment?.jobId
                    ? `/candidate/jobs?jobId=${post.jobAttachment.jobId}`
                    : '/candidate/jobs'
                )
              }
              className="feed-promo-cta"
            >
              {post.ctaLabel || 'Apply Now'}
              <ArrowUpRight size={14} />
            </button>
          )}
        </div>
      )}

      {/* 4b. EXTERNAL LINK / ARTICLE / DOCUMENT PREVIEW */}
      {post.externalLink && (
        <a
          href={post.externalLink.url || post.externalLink}
          target="_blank"
          rel="noopener noreferrer"
          className="feed-link-preview"
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#111827' }}>
              {post.externalLink.title || 'View External Resource'}
            </div>
            {post.externalLink.description && (
              <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                {post.externalLink.description}
              </div>
            )}
          </div>
          <ExternalLink size={16} color="#6b7280" style={{ flexShrink: 0 }} />
        </a>
      )}

      {post.documentMeta && (
        <a
          href={post.documentMeta.url}
          target="_blank"
          rel="noopener noreferrer"
          download={post.documentMeta.fileName || true}
          className="feed-link-preview"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <FileText size={20} color="#0a66c2" style={{ flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: '#111827' }}>
                {post.documentMeta.title || post.documentMeta.fileName || 'Document'}
              </div>
              <div style={{ fontSize: 12, color: '#6b7280' }}>
                {post.documentMeta.fileSize || 'PDF Document'} • Click to view or download
              </div>
            </div>
          </div>
          <ArrowUpRight size={16} color="#0a66c2" style={{ flexShrink: 0 }} />
        </a>
      )}

      {/* 5. ENGAGEMENT COUNTS */}
      <div className="feed-stats-row">
        <div className="feed-stats-likes">
          <span className="feed-like-pill">
            <ThumbsUp size={10} />
          </span>
          <span>{post.likesCount || 0} likes</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={toggleComments}
            style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}
          >
            {post.commentsCount || 0} comments
          </button>
          <span>•</span>
          <span>{post.sharesCount || 0} reposts</span>
        </div>
      </div>

      {/* 6. FOUR EQUALLY ALIGNED INTERACTION BUTTONS */}
      <div className="feed-actions-bar">
        <button
          type="button"
          onClick={handleLike}
          className={`feed-action-btn ${post.isLiked ? 'liked' : ''}`}
        >
          <ThumbsUp size={16} />
          <span>Like</span>
        </button>

        <button type="button" onClick={toggleComments} className="feed-action-btn">
          <MessageSquare size={16} />
          <span>Comment</span>
        </button>

        <button type="button" onClick={handleRepost} className="feed-action-btn">
          <Repeat2 size={16} />
          <span>Repost</span>
        </button>

        <button type="button" onClick={handleSend} className="feed-action-btn">
          <Send size={16} />
          <span>Send</span>
        </button>

        <button
          type="button"
          onClick={handleSave}
          className={`feed-bookmark-btn ${post.isSaved ? 'saved' : ''}`}
          aria-label={post.isSaved ? 'Unsave post' : 'Save post'}
          title={post.isSaved ? 'Saved' : 'Save post'}
        >
          <Bookmark size={16} fill={post.isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      {post.recommendationTag && !isOwner && (
        <div className="feed-valuable-bar">
          <span>Do you find this post valuable?</span>
          <div className="feed-valuable-actions">
            <button
              type="button"
              className="feed-valuable-btn"
              onClick={() => {
                setActionNotice('Thanks for your feedback!');
                setTimeout(() => setActionNotice(''), 2000);
                apiFetch?.(`/api/feed/posts/${post.id}/feedback`, {
                  method: 'POST',
                  body: JSON.stringify({ action: 'more_like_this' }),
                }).catch(() => {});
              }}
            >
              Yes
            </button>
            <button
              type="button"
              className="feed-valuable-btn"
              onClick={() => {
                setHidden(true);
                apiFetch?.(`/api/feed/posts/${post.id}/feedback`, {
                  method: 'POST',
                  body: JSON.stringify({ action: 'not_interested' }),
                }).catch(() => {});
              }}
            >
              No
            </button>
          </div>
        </div>
      )}

      {actionNotice && (
        <div className="px-4 pb-2 text-xs font-medium text-indigo-600">{actionNotice}</div>
      )}

      {/* COMMENTS SECTION */}
      {showComments && (
        <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-3 space-y-3 rounded-b-xl">
          <form onSubmit={(e) => handleAddComment(e, null)} className="flex gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Add a comment..."
              className="flex-1 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Post
            </button>
          </form>

          {loadingComments ? (
            <p className="text-xs text-slate-400">Loading comments...</p>
          ) : comments.length === 0 ? (
            <p className="text-xs text-slate-400">No comments yet. Be the first to comment.</p>
          ) : (
            <div className="space-y-2.5">
              {comments.map((c) => (
                <div key={c.id} className="rounded-lg bg-white p-2.5 border border-slate-200/80 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{c.authorName}</span>
                    <div className="flex items-center gap-2 text-slate-400">
                      <span>{formatTimeAgo(c.createdAt)}</span>
                      {c.authorId === currentUserId && (
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(c.id)}
                          className="text-rose-500 hover:underline"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-slate-700">{c.content}</p>
                  <button
                    type="button"
                    onClick={() => setReplyToId(replyToId === c.id ? null : c.id)}
                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-indigo-600"
                  >
                    <CornerDownRight className="h-3 w-3" />
                    Reply
                  </button>
                  {replyToId === c.id && (
                    <form onSubmit={(e) => handleAddComment(e, c.id)} className="mt-2 flex gap-2">
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write a reply..."
                        className="flex-1 rounded-full border border-slate-300 px-3 py-1 text-xs focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-full bg-indigo-600 px-3 py-1 text-xs text-white"
                      >
                        Reply
                      </button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* FULL-SCREEN IMAGE VIEWER */}
      {lightboxIndex !== null && (
        <ImageLightbox
          images={mediaList}
          initialIndex={lightboxIndex}
          post={post}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </article>
  );
}
