import { useCallback, useEffect, useRef, useState } from 'react';
import { Search, X, RefreshCw, Newspaper, Sparkles } from 'lucide-react';
import PostComposer from './PostComposer';
import FeedPostCard from './FeedPostCard';

const FEED_CATEGORIES = [
  { id: 'for_you', label: 'For You', sort: 'for_you', category: 'all' },
  { id: 'following', label: 'Following', sort: 'latest', category: 'following' },
  { id: 'all', label: 'Latest', sort: 'latest', category: 'all' },
  { id: 'jobs', label: 'Jobs & Internships', sort: 'latest', category: 'jobs' },
  { id: 'companies', label: 'Companies', sort: 'latest', category: 'companies' },
  { id: 'recommended', label: 'Recommended', sort: 'for_you', category: 'recommended' },
  { id: 'saved', label: 'Saved', sort: 'latest', category: 'saved' },
];

export default function SocialFeedSection({
  actor,
  actorRole = 'candidate',
  apiFetch,
  activeHashtag = '',
  onClearHashtag,
  onSelectHashtag,
}) {
  const [category, setCategory] = useState('for_you');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sort, setSort] = useState('for_you');
  const [mlInsights, setMlInsights] = useState(null);
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const loadMoreRef = useRef(null);

  const fetchFeed = useCallback(
    async (targetPage = 1, append = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError('');

      try {
        const activeTab = FEED_CATEGORIES.find((c) => c.id === category) || FEED_CATEGORIES[0];
        const params = new URLSearchParams({
          category: activeTab.category === 'saved' ? 'all' : activeTab.category,
          savedOnly: activeTab.category === 'saved' ? 'true' : 'false',
          search: searchQuery,
          hashtag: activeHashtag,
          sort: sort || activeTab.sort,
          page: String(targetPage),
          limit: '6',
        });

        const res = await apiFetch(`/api/feed/posts?${params.toString()}`);
        const incoming = res.posts || [];

        setPosts((prev) => {
          if (!append) return incoming;
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...incoming.filter((p) => !seen.has(p.id))];
        });
        setPage(targetPage);
        setHasMore(Boolean(res.pagination?.hasMore));
      } catch (err) {
        setError(err.message || 'Unable to load professional feed.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [apiFetch, category, searchQuery, activeHashtag, sort]
  );

  useEffect(() => {
    fetchFeed(1, false);
  }, [fetchFeed]);

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !hasMore || loadingMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          fetchFeed(page + 1, true);
        }
      },
      { rootMargin: '240px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, page, fetchFeed]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
  };

  const handlePostCreated = (newPost) => {
    setPosts((prev) => [newPost, ...prev.filter((p) => p.id !== newPost.id)]);
  };

  const handlePostUpdated = (updated) => {
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handlePostDeleted = (deletedId) => {
    setPosts((prev) => prev.filter((p) => p.id !== deletedId));
  };

  const handleFollowToggled = (authorId, isFollowing) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.authorId === authorId ? { ...p, isFollowingAuthor: isFollowing } : p
      )
    );
  };

  return (
    <div className="cp-feed-container">
      <PostComposer
        actor={actor}
        actorRole={actorRole}
        apiFetch={apiFetch}
        onPostCreated={handlePostCreated}
      />

      {/* FEED CONTROLS: SEARCH, SORT, CATEGORY FILTERS */}
      <div className="cp-card cp-feed-controls-card">
        <div className="cp-feed-search-sort-row">
          <form className="cp-feed-search-form" onSubmit={handleSearchSubmit}>
            <Search size={15} color="var(--cp-text-muted)" />
            <input
              type="text"
              placeholder="Search posts, people, companies, or #topics..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchInput('');
                  setSearchQuery('');
                }}
              >
                <X size={14} />
              </button>
            )}
          </form>

          <select
            className="cp-select cp-select-sm"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort feed"
          >
            <option value="for_you">Top Ranked</option>
            <option value="latest">Latest</option>
            <option value="relevant">Relevant</option>
          </select>
        </div>

        <div className="cp-feed-filter-pills">
          {FEED_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`cp-feed-filter-pill ${category === cat.id ? 'active' : ''}`}
              onClick={() => setCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {activeHashtag && (
          <div className="cp-feed-active-tag-row">
            <span>Filtering by topic:</span>
            <span className="cp-badge cp-badge-primary">
              {activeHashtag}
              <button
                type="button"
                onClick={onClearHashtag}
                style={{
                  background: 'none',
                  border: 'none',
                  marginLeft: 6,
                  cursor: 'pointer',
                  color: 'inherit',
                  display: 'inline-flex',
                }}
                aria-label="Clear topic filter"
              >
                <X size={12} />
              </button>
            </span>
          </div>
        )}
      </div>

      {/* FEED STATES */}
      {loading ? (
        <div className="cp-feed-skeleton-list">
          {[1, 2, 3].map((n) => (
            <div key={n} className="cp-card cp-feed-skeleton-card">
              <div className="cp-feed-skel-row">
                <div className="cp-feed-skel-avatar" />
                <div style={{ flex: 1 }}>
                  <div className="cp-feed-skel-line short" />
                  <div className="cp-feed-skel-line shorter" />
                </div>
              </div>
              <div className="cp-feed-skel-line" />
              <div className="cp-feed-skel-line medium" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="cp-card cp-feed-empty-state">
          <p style={{ color: 'var(--cp-error)', marginBottom: 10 }}>{error}</p>
          <button
            type="button"
            className="cp-btn cp-btn-secondary cp-btn-sm"
            onClick={() => fetchFeed(1, false)}
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      ) : posts.length === 0 ? (
        <div className="cp-card cp-feed-empty-state">
          <Newspaper size={28} color="var(--cp-text-muted)" style={{ marginBottom: 8 }} />
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
            No matching posts yet
          </h3>
          <p style={{ fontSize: 13, color: 'var(--cp-text-muted)' }}>
            Try adjusting your filters or be the first to share a professional update!
          </p>
        </div>
      ) : (
        <>
          <div className="cp-feed-posts-list">
            {posts.map((post) => (
              <FeedPostCard
                key={post.id}
                post={post}
                currentUserId={actor?.id}
                apiFetch={apiFetch}
                onHashtagClick={onSelectHashtag}
                onPostUpdated={handlePostUpdated}
                onPostDeleted={handlePostDeleted}
                onFollowToggled={handleFollowToggled}
              />
            ))}
          </div>

          {hasMore && (
            <div ref={loadMoreRef} style={{ textAlign: 'center', marginTop: 14, paddingBottom: 12 }}>
              <button
                type="button"
                className="cp-btn cp-btn-secondary"
                onClick={() => fetchFeed(page + 1, true)}
                disabled={loadingMore}
              >
                {loadingMore ? 'Loading more...' : 'Load more posts'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
