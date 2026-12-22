import { useRef, useState } from 'react';
import {
  Image as ImageIcon,
  Video,
  Link2,
  Briefcase,
  Globe,
  Users,
  Lock,
  X,
  Sparkles,
  Send,
  Save,
} from 'lucide-react';

const CANDIDATE_POST_TYPES = [
  { value: 'text', label: 'General Update' },
  { value: 'achievement', label: 'Achievement' },
  { value: 'project', label: 'Project Update' },
  { value: 'certification', label: 'Certification' },
  { value: 'career_update', label: 'Career Update' },
  { value: 'tech_discussion', label: 'Tech Discussion' },
  { value: 'experience', label: 'Professional Experience' },
];

const COMPANY_POST_TYPES = [
  { value: 'hiring', label: 'Hiring Announcement' },
  { value: 'job_opportunity', label: 'Job Opportunity' },
  { value: 'company_update', label: 'Company Update' },
  { value: 'workplace_event', label: 'Workplace Event' },
  { value: 'interview_tips', label: 'Interview Tips' },
  { value: 'career_advice', label: 'Career Advice' },
  { value: 'text', label: 'General Update' },
];

const VISIBILITY_OPTIONS = [
  { value: 'public', label: 'Public', icon: Globe },
  { value: 'logged_in', label: 'Logged-in users', icon: Users },
  { value: 'followers', label: 'Followers only', icon: Lock },
];

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export default function PostComposer({
  actor,
  actorRole = 'candidate',
  apiFetch,
  onPostCreated,
}) {
  const [expanded, setExpanded] = useState(false);
  const [content, setContent] = useState('');
  const [postType, setPostType] = useState(
    actorRole === 'candidate' ? 'achievement' : 'hiring'
  );
  const [visibility, setVisibility] = useState('public');
  const [media, setMedia] = useState(null);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [externalLink, setExternalLink] = useState('');
  const [showJobFields, setShowJobFields] = useState(false);
  const [jobTitle, setJobTitle] = useState('');
  const [jobLocation, setJobLocation] = useState('');
  const [jobSalary, setJobSalary] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [draftNotice, setDraftNotice] = useState('');

  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);

  const postTypes = actorRole === 'candidate' ? CANDIDATE_POST_TYPES : COMPANY_POST_TYPES;
  const initial = (actor?.fullName || actor?.name || 'U').charAt(0).toUpperCase();

  const handleFileSelect = (e, expectedKind) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    if (expectedKind === 'image' && !isImage) {
      setError('Please select a valid image file (JPEG, PNG, WebP, GIF).');
      return;
    }
    if (expectedKind === 'video' && !isVideo) {
      setError('Please select a valid video file (MP4, WebM).');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('File size must be under 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setMedia({
        kind: expectedKind,
        mimeType: file.type,
        fileName: file.name,
        dataUrl: reader.result,
      });
      setExpanded(true);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const resetForm = () => {
    setContent('');
    setMedia(null);
    setExternalLink('');
    setShowLinkInput(false);
    setShowJobFields(false);
    setJobTitle('');
    setJobLocation('');
    setJobSalary('');
    setError('');
    setExpanded(false);
  };

  const handleSubmit = async (isDraft = false) => {
    setError('');
    setDraftNotice('');
    if (!content.trim() && !media && !jobTitle.trim()) {
      setError('Please write something or attach media before publishing.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        content: content.trim(),
        postType,
        visibility,
        media,
        externalLink: externalLink.trim() || null,
        jobAttachment:
          actorRole !== 'candidate' && showJobFields && jobTitle.trim()
            ? {
                title: jobTitle.trim(),
                location: jobLocation.trim() || 'India',
                salary: jobSalary.trim() || 'Competitive',
                workMode: 'Hybrid',
              }
            : null,
        isDraft,
      };

      const res = await apiFetch('/api/feed/posts', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (isDraft) {
        setDraftNotice('Draft saved.');
        resetForm();
      } else {
        onPostCreated?.(res.post);
        resetForm();
      }
    } catch (err) {
      setError(err.message || 'Failed to publish post.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cp-card cp-feed-composer">
      <div className="cp-feed-composer-top">
        <div className="cp-feed-avatar" aria-hidden="true">
          {actor?.photoUrl ? (
            <img src={actor.photoUrl} alt={actor.fullName || 'User'} />
          ) : (
            <span>{initial}</span>
          )}
        </div>
        <button
          type="button"
          className="cp-feed-composer-trigger"
          onClick={() => setExpanded(true)}
        >
          {actorRole === 'candidate'
            ? 'Share an achievement, project, or career update...'
            : 'Share a hiring announcement, job opening, or company update...'}
        </button>
      </div>

      {draftNotice && (
        <div className="cp-feed-notice-success">{draftNotice}</div>
      )}

      {!expanded ? (
        <div className="cp-feed-composer-quick-actions">
          <button
            type="button"
            className="cp-feed-quick-btn"
            onClick={() => imageInputRef.current?.click()}
          >
            <ImageIcon size={16} color="#2563EB" />
            <span>Photo</span>
          </button>
          <button
            type="button"
            className="cp-feed-quick-btn"
            onClick={() => videoInputRef.current?.click()}
          >
            <Video size={16} color="#16A36A" />
            <span>Video</span>
          </button>
          <button
            type="button"
            className="cp-feed-quick-btn"
            onClick={() => {
              setExpanded(true);
              setShowLinkInput(true);
            }}
          >
            <Link2 size={16} color="#EA580C" />
            <span>Link</span>
          </button>
          {actorRole !== 'candidate' ? (
            <button
              type="button"
              className="cp-feed-quick-btn"
              onClick={() => {
                setExpanded(true);
                setShowJobFields(true);
                setPostType('job_opportunity');
              }}
            >
              <Briefcase size={16} color="#5428DC" />
              <span>Job Post</span>
            </button>
          ) : (
            <button
              type="button"
              className="cp-feed-quick-btn"
              onClick={() => {
                setExpanded(true);
                setPostType('achievement');
              }}
            >
              <Sparkles size={16} color="#5428DC" />
              <span>Achievement</span>
            </button>
          )}
        </div>
      ) : (
        <div className="cp-feed-composer-body">
          <div className="cp-feed-composer-meta-row">
            <select
              className="cp-select cp-select-sm"
              value={postType}
              onChange={(e) => setPostType(e.target.value)}
              aria-label="Post type"
            >
              {postTypes.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>

            <select
              className="cp-select cp-select-sm"
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
              aria-label="Post visibility"
            >
              {VISIBILITY_OPTIONS.map((v) => (
                <option key={v.value} value={v.value}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          <textarea
            className="cp-textarea cp-feed-textarea"
            rows={4}
            placeholder="Write your professional update... Use #hashtags like #ReactJS #Hiring #CareerGrowth"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />

          {media && (
            <div className="cp-feed-media-preview">
              <button
                type="button"
                className="cp-feed-media-remove"
                onClick={() => setMedia(null)}
                aria-label="Remove media"
              >
                <X size={14} />
              </button>
              {media.kind === 'image' ? (
                <img src={media.dataUrl} alt={media.fileName} />
              ) : (
                <video src={media.dataUrl} controls />
              )}
            </div>
          )}

          {showLinkInput && (
            <div className="cp-feed-inline-field">
              <Link2 size={15} color="var(--cp-text-muted)" />
              <input
                type="url"
                className="cp-input"
                placeholder="https://example.com/article-or-portfolio"
                value={externalLink}
                onChange={(e) => setExternalLink(e.target.value)}
              />
            </div>
          )}

          {actorRole !== 'candidate' && showJobFields && (
            <div className="cp-feed-job-fields">
              <input
                type="text"
                className="cp-input"
                placeholder="Job Title (e.g. Senior React Engineer)"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <input
                  type="text"
                  className="cp-input"
                  placeholder="Location (e.g. Bengaluru)"
                  value={jobLocation}
                  onChange={(e) => setJobLocation(e.target.value)}
                />
                <input
                  type="text"
                  className="cp-input"
                  placeholder="Salary (e.g. ₹18L - ₹25L)"
                  value={jobSalary}
                  onChange={(e) => setJobSalary(e.target.value)}
                />
              </div>
            </div>
          )}

          {error && <div className="cp-feed-error">{error}</div>}

          <div className="cp-feed-composer-footer">
            <div className="cp-feed-composer-tools">
              <button
                type="button"
                className="cp-feed-tool-icon"
                title="Add photo"
                onClick={() => imageInputRef.current?.click()}
              >
                <ImageIcon size={17} />
              </button>
              <button
                type="button"
                className="cp-feed-tool-icon"
                title="Add video"
                onClick={() => videoInputRef.current?.click()}
              >
                <Video size={17} />
              </button>
              <button
                type="button"
                className="cp-feed-tool-icon"
                title="Add external link"
                onClick={() => setShowLinkInput((s) => !s)}
              >
                <Link2 size={17} />
              </button>
              {actorRole !== 'candidate' && (
                <button
                  type="button"
                  className="cp-feed-tool-icon"
                  title="Attach job opportunity"
                  onClick={() => setShowJobFields((s) => !s)}
                >
                  <Briefcase size={17} />
                </button>
              )}
            </div>

            <div className="cp-feed-composer-submit-group">
              <button
                type="button"
                className="cp-btn cp-btn-secondary cp-btn-sm"
                onClick={resetForm}
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="cp-btn cp-btn-secondary cp-btn-sm"
                onClick={() => handleSubmit(true)}
                disabled={submitting}
              >
                <Save size={14} /> Save Draft
              </button>
              <button
                type="button"
                className="cp-btn cp-btn-primary cp-btn-sm"
                onClick={() => handleSubmit(false)}
                disabled={submitting}
              >
                <Send size={14} /> {submitting ? 'Publishing...' : 'Publish'}
              </button>
            </div>
          </div>
        </div>
      )}

      <input
        ref={imageInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        hidden
        onChange={(e) => handleFileSelect(e, 'image')}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/mp4,video/webm"
        hidden
        onChange={(e) => handleFileSelect(e, 'video')}
      />
    </div>
  );
}
