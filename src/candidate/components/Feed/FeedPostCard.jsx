import { useState } from 'react';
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
} from 'lucide-react';
import ImageLightbox from './ImageLightbox';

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
    <article className="bg-white border-b border-slate-200 sm:border sm:border-slate-200/90 sm:rounded-lg transition-colors">
      {/* Subtle ML Recommendation Banner */}
      {post.recommendationTag && (
        <div
          className="flex items-center gap-1.5 border-b border-slate-100 px-4 py-2 text-xs text-slate-500"
          title={post.recommendationReason || ''}
        >
          <Sparkles className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
          <span className="font-medium text-slate-700">{post.recommendationTag}</span>
          {post.recommendationReason && (
            <span className="hidden sm:inline text-slate-400 truncate">
              • {post.recommendationReason}
            </span>
          )}
        </div>
      )}

      {/* 1. POST HEADER */}
      <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-2">
        <div className="flex items-start gap-3 min-w-0">
          {post.authorAvatar ? (
            <img
              src={post.authorAvatar}
              alt={post.authorName}
              className="h-12 w-12 rounded-full object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-base font-bold text-indigo-700 border border-indigo-100">
              {initial}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-semibold text-slate-900 text-sm truncate">
                {post.authorName}
              </span>
              {post.authorVerified && (
                <BadgeCheck className="h-4 w-4 text-indigo-600 shrink-0" title="Verified" />
              )}
              {post.postType && post.postType !== 'text' && POST_TYPE_LABELS[post.postType] && (
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                  {POST_TYPE_LABELS[post.postType]}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 truncate">
              {post.authorDesignation || post.authorCompany || 'Member'}
            </p>
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
              <span>{formatTimeAgo(post.createdAt)}</span>
              <span>•</span>
              <VisibilityIcon visibility={post.visibility} />
              {post.isEdited && <span>• Edited</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 relative">
          {!isOwner && (
            <button
              type="button"
              onClick={handleFollow}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                post.isFollowingAuthor
                  ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  : 'text-indigo-600 hover:bg-indigo-50'
              }`}
            >
              {post.isFollowingAuthor ? (
                <>
                  <UserCheck className="h-3.5 w-3.5" />
                  Following
                </>
              ) : (
                <>
                  <UserPlus className="h-3.5 w-3.5" />
                  Follow
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
            aria-label="Post options"
          >
            <MoreHorizontal className="h-5 w-5" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-9 z-30 w-48 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg text-xs text-slate-700">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  handleSave();
                }}
                className="flex w-full items-center gap-2 px-3.5 py-2 hover:bg-slate-50"
              >
                <Bookmark className="h-3.5 w-3.5" />
                {post.isSaved ? 'Unsave post' : 'Save post'}
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex w-full items-center gap-2 px-3.5 py-2 hover:bg-slate-50"
              >
                <Link2 className="h-3.5 w-3.5" />
                Copy post link
              </button>
              {isOwner && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setEditing(true);
                    }}
                    className="flex w-full items-center gap-2 px-3.5 py-2 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit post
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete post
                  </button>
                </>
              )}
              {!isOwner && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setHidden(true);
                    }}
                    className="flex w-full items-center gap-2 px-3.5 py-2 hover:bg-slate-50"
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    Hide post
                  </button>
                  <button
                    type="button"
                    onClick={handleReport}
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-rose-600 hover:bg-rose-50"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    Report post
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 2. POST CONTENT */}
      <div className="px-4 pb-3">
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
          <div className="text-sm leading-relaxed text-slate-800 whitespace-pre-line">
            {renderContentWithLinksAndTags(visibleContent)}
            {isLongText && (
              <button
                type="button"
                onClick={() => setExpanded((e) => !e)}
                className="ml-1.5 font-semibold text-slate-500 hover:text-indigo-600"
              >
                {expanded ? 'See less' : '...see more'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* 3. IMAGE-FIRST MEDIA PRESENTATION (Edge-to-edge, original aspect ratio, no decorative card) */}
      {mediaList.length === 1 && (
        <div
          className="w-full bg-slate-50 cursor-pointer overflow-hidden"
          onClick={() => setLightboxIndex(0)}
        >
          <img
            src={mediaList[0].dataUrl}
            alt={mediaList[0].altText || mediaList[0].caption || `${post.authorName} post image`}
            className="w-full max-h-[640px] object-contain mx-auto block"
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>
      )}

      {mediaList.length > 1 && (
        <div
          className={`grid gap-1 border-y border-slate-100 bg-slate-100 ${
            mediaList.length === 2 ? 'grid-cols-2' : 'grid-cols-2'
          }`}
        >
          {mediaList.slice(0, 4).map((item, idx) => {
            const remaining = mediaList.length - 4;
            const isLastVisible = idx === 3 && remaining > 0;
            return (
              <div
                key={idx}
                className="relative cursor-pointer bg-slate-50 overflow-hidden flex items-center justify-center min-h-[200px] max-h-[320px]"
                onClick={() => setLightboxIndex(idx)}
              >
                <img
                  src={item.dataUrl}
                  alt={item.altText || item.caption || `Image ${idx + 1}`}
                  className="h-full w-full object-contain"
                  loading="lazy"
                />
                {isLastVisible && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-900/65 text-2xl font-bold text-white">
                    +{remaining}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 4. INLINE COMPACT JOB ATTACHMENT (No nested bordered box) */}
      {post.jobAttachment && (
        <div className="mx-4 mt-2.5 flex flex-wrap items-center justify-between gap-2 border-l-2 border-indigo-500 pl-3 py-1">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Briefcase className="h-4 w-4 text-indigo-600 shrink-0" />
              <span className="truncate">{post.jobAttachment.title}</span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
              {post.jobAttachment.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {post.jobAttachment.location}
                </span>
              )}
              {post.jobAttachment.workMode && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {post.jobAttachment.workMode}
                </span>
              )}
              {post.jobAttachment.salary && (
                <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                  <Wallet className="h-3 w-3" />
                  {post.jobAttachment.salary}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              navigate(
                post.jobAttachment.jobId
                  ? `/candidate/jobs?jobId=${post.jobAttachment.jobId}`
                  : '/candidate/jobs'
              )
            }
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            View Job
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 5. ENGAGEMENT COUNTS */}
      <div className="flex items-center justify-between px-4 py-2.5 text-xs text-slate-500 border-b border-slate-100">
        <div className="flex items-center gap-1.5">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-white">
            <ThumbsUp className="h-2.5 w-2.5" />
          </span>
          <span>{post.likesCount || 0} likes</span>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={toggleComments} className="hover:underline">
            {post.commentsCount || 0} comments
          </button>
          <span>•</span>
          <span>{post.sharesCount || 0} reposts</span>
        </div>
      </div>

      {/* 6. FOUR EQUALLY ALIGNED INTERACTION BUTTONS */}
      <div className="grid grid-cols-4 gap-1 px-2 py-1.5">
        <button
          type="button"
          onClick={handleLike}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs sm:text-sm font-medium transition-colors ${
            post.isLiked
              ? 'text-indigo-600 bg-indigo-50/70'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ThumbsUp className="h-4 w-4" />
          <span>Like</span>
        </button>

        <button
          type="button"
          onClick={toggleComments}
          className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
        >
          <MessageSquare className="h-4 w-4" />
          <span>Comment</span>
        </button>

        <button
          type="button"
          onClick={handleRepost}
          className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
        >
          <Repeat2 className="h-4 w-4" />
          <span>Repost</span>
        </button>

        <button
          type="button"
          onClick={handleSend}
          className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs sm:text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
        >
          <Send className="h-4 w-4" />
          <span>Send</span>
        </button>
      </div>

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
