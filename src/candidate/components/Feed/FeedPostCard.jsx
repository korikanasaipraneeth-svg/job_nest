import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ThumbsUp,
  MessageSquare,
  Share2,
  Bookmark,
  MoreHorizontal,
  BadgeCheck,
  Briefcase,
  ExternalLink,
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
  Building2,
} from 'lucide-react';

const POST_TYPE_LABELS = {
  hiring: 'Hiring Announcement',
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
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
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

  const isOwner = currentUserId && post.authorId === currentUserId;
  const initial = (post.authorName || 'U').charAt(0).toUpperCase();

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
      setActionNotice(res.isSaved ? 'Post saved to your bookmarks' : 'Removed from saved');
      setTimeout(() => setActionNotice(''), 2000);
    } catch {
      setActionNotice('Could not save post. Please try again.');
      setTimeout(() => setActionNotice(''), 2500);
    } finally {
      setPendingAction(null);
    }
  };

  const handleShare = async () => {
    try {
      const res = await apiFetch(`/api/feed/posts/${post.id}/share`, { method: 'POST' });
      onPostUpdated?.({ ...post, sharesCount: res.sharesCount });
      if (navigator.clipboard) {
        navigator.clipboard.writeText(window.location.href).catch(() => {});
      }
      setActionNotice('Post link copied & shared!');
      setTimeout(() => setActionNotice(''), 2500);
    } catch {
      // ignore
    }
  };

  const handleFollow = async () => {
    try {
      const res = await apiFetch('/api/feed/follow', {
        method: 'POST',
        body: JSON.stringify({
          targetId: post.authorId,
          targetType: post.authorRole === 'company' ? 'company' : 'user',
        }),
      });
      onFollowToggled?.(post.authorId, res.isFollowing);
    } catch {
      // ignore
    }
  };

  const handleSaveEdit = async () => {
    if (!editContent.trim()) return;
    setSavingEdit(true);
    try {
      const res = await apiFetch(`/api/feed/posts/${post.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ content: editContent.trim() }),
      });
      onPostUpdated?.({ ...post, ...res.post });
      setEditing(false);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeletePost = async () => {
    setMenuOpen(false);
    try {
      await apiFetch(`/api/feed/posts/${post.id}`, { method: 'DELETE' });
      onPostDeleted?.(post.id);
    } catch {
      // ignore
    }
  };

  const handleReportPost = async () => {
    setMenuOpen(false);
    try {
      await apiFetch(`/api/feed/posts/${post.id}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Inappropriate or spam content' }),
      });
      setActionNotice('Post reported for review.');
      setTimeout(() => setActionNotice(''), 2500);
    } catch {
      // ignore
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
      } finally {
        setLoadingComments(false);
      }
    }
  };

  const handleAddComment = async (e, parentCommentId = null) => {
    e.preventDefault();
    const text = parentCommentId ? replyText : commentText;
    if (!text.trim()) return;

    const res = await apiFetch(`/api/feed/posts/${post.id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content: text.trim(), parentCommentId }),
    });
    setComments((prev) => [...prev, res.comment]);
    onPostUpdated?.({ ...post, commentsCount: res.commentsCount });
    if (parentCommentId) {
      setReplyText('');
      setReplyToId(null);
    } else {
      setCommentText('');
    }
  };

  const handleSaveCommentEdit = async (commentId) => {
    if (!editingCommentText.trim()) return;
    const res = await apiFetch(`/api/feed/comments/${commentId}`, {
      method: 'PATCH',
      body: JSON.stringify({ content: editingCommentText.trim() }),
    });
    setComments((prev) =>
      prev.map((c) => (c.id === commentId ? res.comment : c))
    );
    setEditingCommentId(null);
    setEditingCommentText('');
  };

  const handleDeleteComment = async (commentId) => {
    const res = await apiFetch(`/api/feed/comments/${commentId}`, {
      method: 'DELETE',
    });
    setComments((prev) => prev.filter((c) => c.id !== commentId));
    onPostUpdated?.({ ...post, commentsCount: res.commentsCount });
  };

  const renderContentWithHashtags = (text) => {
    if (!text) return null;
    const parts = text.split(/(#[a-zA-Z0-9_]+)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('#')) {
        return (
          <button
            key={idx}
            type="button"
            className="cp-feed-hashtag-link"
            onClick={() => onHashtagClick?.(part.toLowerCase())}
          >
            {part}
          </button>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  const topComments = comments.filter((c) => !c.parentCommentId);
  const repliesByParent = comments.reduce((acc, c) => {
    if (c.parentCommentId) {
      acc[c.parentCommentId] = acc[c.parentCommentId] || [];
      acc[c.parentCommentId].push(c);
    }
    return acc;
  }, {});

  return (
    <article className="cp-card cp-feed-post-card">
      {/* HEADER */}
      <div className="cp-feed-post-header">
        <div className="cp-feed-post-author">
          <div className="cp-feed-avatar">
            {post.authorAvatar ? (
              <img src={post.authorAvatar} alt={post.authorName} loading="lazy" />
            ) : (
              <span>{initial}</span>
            )}
          </div>
          <div className="cp-feed-author-meta">
            <div className="cp-feed-author-name-row">
              <strong>{post.authorName}</strong>
              {post.authorVerified && (
                <BadgeCheck size={15} color="var(--cp-primary)" title="Verified" />
              )}
              {POST_TYPE_LABELS[post.postType] && (
                <span className="cp-feed-type-pill">
                  {POST_TYPE_LABELS[post.postType]}
                </span>
              )}
            </div>
            <div className="cp-feed-author-sub">
              {post.authorDesignation}
              {post.authorCompany && post.authorCompany !== post.authorName
                ? ` • ${post.authorCompany}`
                : ''}
            </div>
            <div className="cp-feed-timestamp">{formatTimeAgo(post.createdAt)}</div>
          </div>
        </div>

        <div className="cp-feed-header-actions">
          {!isOwner && (
            <button
              type="button"
              className={`cp-feed-follow-btn ${post.isFollowingAuthor ? 'following' : ''}`}
              onClick={handleFollow}
            >
              {post.isFollowingAuthor ? (
                <>
                  <UserCheck size={14} /> Following
                </>
              ) : (
                <>
                  <UserPlus size={14} /> Follow
                </>
              )}
            </button>
          )}

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="cp-feed-more-btn"
              aria-label="More post actions"
              onClick={() => setMenuOpen((o) => !o)}
            >
              <MoreHorizontal size={18} />
            </button>
            {menuOpen && (
              <div className="cp-feed-dropdown-menu">
                {isOwner ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setEditing(true);
                        setEditContent(post.content);
                      }}
                    >
                      <Pencil size={14} /> Edit post
                    </button>
                    <button type="button" className="danger" onClick={handleDeletePost}>
                      <Trash2 size={14} /> Delete post
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={handleReportPost}>
                    <Flag size={14} /> Report post
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* BODY */}
      {editing ? (
        <div className="cp-feed-edit-box">
          <textarea
            className="cp-textarea"
            rows={3}
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
            <button
              type="button"
              className="cp-btn cp-btn-secondary cp-btn-sm"
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="cp-btn cp-btn-primary cp-btn-sm"
              onClick={handleSaveEdit}
              disabled={savingEdit}
            >
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      ) : (
        <div className="cp-feed-post-content">
          {post.content && post.content.length > 260 && !expanded ? (
            <>
              {renderContentWithHashtags(`${post.content.slice(0, 260)}...`)}
              <button
                type="button"
                className="cp-feed-see-more"
                onClick={() => setExpanded(true)}
              >
                See more
              </button>
            </>
          ) : (
            <>
              {renderContentWithHashtags(post.content)}
              {post.content && post.content.length > 260 && (
                <button
                  type="button"
                  className="cp-feed-see-more"
                  onClick={() => setExpanded(false)}
                >
                  Show less
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* MEDIA ATTACHMENT */}
      {post.media?.dataUrl && (
        <div className="cp-feed-post-media">
          {post.media.kind === 'video' ? (
            <video src={post.media.dataUrl} controls preload="metadata" />
          ) : (
            <img
              src={post.media.dataUrl}
              alt={post.media.fileName || 'Post attachment'}
              loading="lazy"
            />
          )}
        </div>
      )}

      {/* EXTERNAL LINK */}
      {post.externalLink && (
        <a
          href={post.externalLink}
          target="_blank"
          rel="noopener noreferrer"
          className="cp-feed-link-card"
        >
          <ExternalLink size={15} />
          <span>{post.externalLink}</span>
        </a>
      )}

      {/* EMBEDDED JOB CARD (LinkedIn Reference Style) */}
      {post.jobAttachment && (
        <div
          className="cp-feed-job-card"
          role="button"
          tabIndex={0}
          onClick={() =>
            navigate(
              post.jobAttachment.jobId
                ? `/candidate/jobs?jobId=${encodeURIComponent(post.jobAttachment.jobId)}`
                : '/candidate/jobs'
            )
          }
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              navigate(
                post.jobAttachment.jobId
                  ? `/candidate/jobs?jobId=${encodeURIComponent(post.jobAttachment.jobId)}`
                  : '/candidate/jobs'
              );
            }
          }}
        >
          <div className="cp-feed-job-top">
            <div className="cp-feed-job-icon-box">
              <Briefcase size={18} />
            </div>
            <div className="cp-feed-job-info">
              <div className="cp-feed-job-title">
                <strong>{post.jobAttachment.title}</strong>
              </div>
              <div className="cp-feed-job-meta">
                <span>
                  <MapPin size={13} /> {post.jobAttachment.location || 'Remote'}
                </span>
                <span>•</span>
                <span>{post.jobAttachment.workMode || 'Hybrid'}</span>
                <span>•</span>
                <span>
                  <Clock size={13} /> {post.jobAttachment.employmentType || 'Full time'}
                </span>
              </div>
            </div>
          </div>

          {(post.jobAttachment.salary || post.hashtags?.length > 0) && (
            <div className="cp-feed-job-details">
              {post.jobAttachment.salary && (
                <div className="cp-feed-job-salary">
                  <span className="cp-feed-job-salary-label">Remuneration</span>
                  <strong>
                    <Wallet size={14} /> {post.jobAttachment.salary}
                  </strong>
                </div>
              )}
              <div className="cp-feed-job-actions" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className="cp-btn cp-btn-secondary cp-btn-sm"
                  onClick={() => navigate('/candidate/communication')}
                >
                  <MessageSquare size={14} /> Message
                </button>
                <button
                  type="button"
                  className="cp-btn cp-btn-primary cp-btn-sm cp-feed-view-job-btn"
                  onClick={() =>
                    navigate(
                      post.jobAttachment.jobId
                        ? `/candidate/jobs?jobId=${encodeURIComponent(post.jobAttachment.jobId)}`
                        : '/candidate/jobs'
                    )
                  }
                >
                  View Job <ArrowUpRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {actionNotice && <div className="cp-feed-notice-success">{actionNotice}</div>}

      {/* COUNTS */}
      <div className="cp-feed-counts-row">
        <span>{post.likesCount || 0} likes</span>
        <span>
          {post.commentsCount || 0} comments • {post.sharesCount || 0} shares
        </span>
      </div>

      {/* ACTION BAR */}
      <div className="cp-feed-actions-bar">
        <button
          type="button"
          className={`cp-feed-action-btn ${post.isLiked ? 'active' : ''}`}
          onClick={handleLike}
        >
          <ThumbsUp size={16} />
          <span>{post.isLiked ? 'Liked' : 'Like'}</span>
        </button>
        <button type="button" className="cp-feed-action-btn" onClick={toggleComments}>
          <MessageSquare size={16} />
          <span>Comment</span>
        </button>
        <button type="button" className="cp-feed-action-btn" onClick={handleShare}>
          <Share2 size={16} />
          <span>Share</span>
        </button>
        <button
          type="button"
          className={`cp-feed-action-btn ${post.isSaved ? 'active' : ''}`}
          onClick={handleSave}
        >
          <Bookmark size={16} />
          <span>{post.isSaved ? 'Saved' : 'Save'}</span>
        </button>
      </div>

      {/* COMMENTS SECTION */}
      {showComments && (
        <div className="cp-feed-comments-section">
          <form className="cp-feed-comment-form" onSubmit={(e) => handleAddComment(e, null)}>
            <input
              type="text"
              className="cp-input"
              placeholder="Write a professional comment..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
            />
            <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm">
              <Send size={14} />
            </button>
          </form>

          {loadingComments ? (
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', padding: '8px 0' }}>
              Loading comments...
            </div>
          ) : topComments.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--cp-text-muted)', padding: '8px 0' }}>
              No comments yet. Start the conversation!
            </div>
          ) : (
            <div className="cp-feed-comments-list">
              {topComments.map((c) => {
                const isCommentOwner = currentUserId && c.authorId === currentUserId;
                const replies = repliesByParent[c.id] || [];
                return (
                  <div key={c.id} className="cp-feed-comment-item">
                    <div className="cp-feed-comment-bubble">
                      <div className="cp-feed-comment-header">
                        <strong>{c.authorName}</strong>
                        <span>{formatTimeAgo(c.createdAt)}</span>
                      </div>
                      {editingCommentId === c.id ? (
                        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                          <input
                            className="cp-input"
                            value={editingCommentText}
                            onChange={(e) => setEditingCommentText(e.target.value)}
                          />
                          <button
                            type="button"
                            className="cp-btn cp-btn-primary cp-btn-sm"
                            onClick={() => handleSaveCommentEdit(c.id)}
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <p className="cp-feed-comment-text">{c.content}</p>
                      )}
                    </div>

                    <div className="cp-feed-comment-actions">
                      <button
                        type="button"
                        onClick={() =>
                          setReplyToId(replyToId === c.id ? null : c.id)
                        }
                      >
                        Reply
                      </button>
                      {isCommentOwner && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCommentId(c.id);
                              setEditingCommentText(c.content);
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(c.id)}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>

                    {replyToId === c.id && (
                      <form
                        className="cp-feed-reply-form"
                        onSubmit={(e) => handleAddComment(e, c.id)}
                      >
                        <CornerDownRight size={14} color="var(--cp-text-muted)" />
                        <input
                          type="text"
                          className="cp-input"
                          placeholder={`Reply to ${c.authorName}...`}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                        />
                        <button type="submit" className="cp-btn cp-btn-primary cp-btn-sm">
                          Reply
                        </button>
                      </form>
                    )}

                    {replies.length > 0 && (
                      <div className="cp-feed-replies-list">
                        {replies.map((r) => (
                          <div key={r.id} className="cp-feed-comment-bubble reply">
                            <div className="cp-feed-comment-header">
                              <strong>{r.authorName}</strong>
                              <span>{formatTimeAgo(r.createdAt)}</span>
                            </div>
                            <p className="cp-feed-comment-text">{r.content}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
