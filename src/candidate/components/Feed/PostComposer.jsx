import { useRef, useState } from 'react';
import {
  Image as ImageIcon,
  Briefcase,
  Globe,
  Users,
  Lock,
  X,
  Sparkles,
  Send,
  Loader2,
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
  { value: 'logged_in', label: 'Members only', icon: Users },
  { value: 'followers', label: 'Followers only', icon: Lock },
];

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGES = 6;

export default function PostComposer({
  actor,
  actorRole = 'candidate',
  apiFetch,
  onPostCreated,
}) {
  const fileInputRef = useRef(null);
  const [content, setContent] = useState('');
  const [postType, setPostType] = useState(actorRole === 'candidate' ? 'text' : 'hiring');
  const [visibility, setVisibility] = useState('public');
  const [mediaItems, setMediaItems] = useState([]);
  const [showJobForm, setShowJobForm] = useState(false);
  const [jobTitle, setJobTitle] = useState('');
  const [jobLocation, setJobLocation] = useState('');
  const [jobWorkMode, setJobWorkMode] = useState('Hybrid');
  const [jobSalary, setJobSalary] = useState('');
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const [ocrSuggestion, setOcrSuggestion] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const postTypes = actorRole === 'candidate' ? CANDIDATE_POST_TYPES : COMPANY_POST_TYPES;

  const handleFilesSelected = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setError('');

    const existingNames = new Set(mediaItems.map((m) => `${m.filename}:${m.size}`));
    const toAdd = [];

    for (const file of files) {
      if (mediaItems.length + toAdd.length >= MAX_IMAGES) {
        setError(`You can attach up to ${MAX_IMAGES} images per post.`);
        break;
      }
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        setError(`Unsupported format: ${file.name}. Use JPG, PNG, WebP, or GIF.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        setError(`${file.name} exceeds the 5MB size limit.`);
        continue;
      }
      const sig = `${file.name}:${file.size}`;
      if (existingNames.has(sig)) {
        setError(`Duplicate image skipped: ${file.name}`);
        continue;
      }
      existingNames.add(sig);

      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(file);
      });

      toAdd.push({
        dataUrl,
        mimeType: file.type,
        filename: file.name,
        size: file.size,
        caption: '',
        description: '',
        altText: '',
        ocrText: '',
      });
    }

    if (toAdd.length > 0) {
      setMediaItems((prev) => [...prev, ...toAdd]);
      // Run OCR + NLP intelligence on the first newly added image
      const first = toAdd[0];
      setAnalyzingImage(true);
      try {
        const res = await apiFetch('/api/feed/posts/analyze-image', {
          method: 'POST',
          body: JSON.stringify({
            dataUrl: first.dataUrl,
            filename: first.filename,
            mimeType: first.mimeType,
          }),
        });
        if (res?.analysis) {
          setOcrSuggestion(res.analysis);
          setMediaItems((prev) =>
            prev.map((m) =>
              m.filename === first.filename
                ? {
                    ...m,
                    altText: m.altText || res.analysis.suggestedAltText || '',
                    ocrText: res.analysis.ocrText || '',
                  }
                : m
            )
          );
        }
      } catch {
        // OCR is optional; ignore failure
      } finally {
        setAnalyzingImage(false);
      }
    }
  };

  const updateMediaField = (idx, field, value) => {
    setMediaItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    );
  };

  const removeMedia = (idx) => {
    setMediaItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const applyOcrSuggestion = () => {
    if (!ocrSuggestion) return;
    if (
      ocrSuggestion.suggestedCategory &&
      postTypes.some((t) => t.value === ocrSuggestion.suggestedCategory)
    ) {
      setPostType(ocrSuggestion.suggestedCategory);
    }
    if (!content.trim() && ocrSuggestion.ocrText) {
      setContent(ocrSuggestion.ocrText.slice(0, 500));
    }
    setOcrSuggestion(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!content.trim() && mediaItems.length === 0 && !jobTitle.trim()) {
      setError('Please write something, attach an image, or add job details.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        content: content.trim(),
        postType,
        visibility,
        mediaItems: mediaItems.map(({ size, ...rest }) => rest),
        media: mediaItems[0] ? { ...mediaItems[0] } : null,
        jobAttachment:
          actorRole !== 'candidate' && showJobForm && jobTitle.trim()
            ? {
                title: jobTitle.trim(),
                location: jobLocation.trim(),
                workMode: jobWorkMode,
                salary: jobSalary.trim(),
              }
            : null,
      };

      const res = await apiFetch('/api/feed/posts', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res?.post) {
        onPostCreated?.(res.post);
        setContent('');
        setMediaItems([]);
        setOcrSuggestion(null);
        setShowJobForm(false);
        setJobTitle('');
        setJobLocation('');
        setJobSalary('');
      }
    } catch (err) {
      // Preserve uploaded images on failure
      setError(err.message || 'Failed to publish post. Your images are preserved.');
    } finally {
      setSubmitting(false);
    }
  };

  const initial = (actor?.name || 'U').charAt(0).toUpperCase();

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
    >
      <div className="flex items-start gap-3">
        {actor?.avatar ? (
          <img
            src={actor.avatar}
            alt={actor.name}
            className="h-11 w-11 rounded-full object-cover border border-slate-200 shrink-0"
          />
        ) : (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-sm font-bold text-indigo-700 border border-indigo-100">
            {initial}
          </div>
        )}

        <div className="flex-1 space-y-2">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={3}
            placeholder="Share a career update, hiring announcement, or technical insight... Use #hashtags"
            className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={postType}
              onChange={(e) => setPostType(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              {postTypes.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>

            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              {VISIBILITY_OPTIONS.map((v) => (
                <option key={v.value} value={v.value}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* OCR Poster Intelligence Banner */}
      {analyzingImage && (
        <div className="flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-700">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>Analyzing uploaded image with OCR & NLP...</span>
        </div>
      )}

      {ocrSuggestion && (ocrSuggestion.isRecruitmentPoster || ocrSuggestion.extractedSkills?.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs text-indigo-900">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600 shrink-0" />
            <span>
              Detected <strong>{ocrSuggestion.suggestedCategory.replace('_', ' ')}</strong>
              {ocrSuggestion.extractedSkills?.length > 0 &&
                ` • Skills: ${ocrSuggestion.extractedSkills.slice(0, 4).join(', ')}`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={applyOcrSuggestion}
              className="rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={() => setOcrSuggestion(null)}
              className="text-slate-500 hover:text-slate-700"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Image Previews & Metadata */}
      {mediaItems.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {mediaItems.map((item, idx) => (
            <div
              key={idx}
              className="relative rounded-xl border border-slate-200 bg-slate-50 p-2.5 space-y-2"
            >
              <button
                type="button"
                onClick={() => removeMedia(idx)}
                className="absolute right-2 top-2 z-10 rounded-full bg-slate-900/75 p-1 text-white hover:bg-rose-600"
                aria-label="Remove image"
              >
                <X className="h-3.5 w-3.5" />
              </button>
              <img
                src={item.dataUrl}
                alt={item.altText || item.filename}
                className="max-h-48 w-full rounded-lg object-contain bg-white"
              />
              <input
                type="text"
                value={item.caption}
                onChange={(e) => updateMediaField(idx, 'caption', e.target.value)}
                placeholder="Image caption (optional)"
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs focus:border-indigo-500 focus:outline-none"
              />
              <input
                type="text"
                value={item.altText}
                onChange={(e) => updateMediaField(idx, 'altText', e.target.value)}
                placeholder="Alt text for accessibility (optional)"
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs focus:border-indigo-500 focus:outline-none"
              />
            </div>
          ))}
        </div>
      )}

      {/* Optional Job Attachment for Companies/Recruiters */}
      {actorRole !== 'candidate' && showJobForm && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <input
            type="text"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="Job Title (e.g. Senior React Developer)"
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
          />
          <input
            type="text"
            value={jobLocation}
            onChange={(e) => setJobLocation(e.target.value)}
            placeholder="Location (e.g. Bengaluru)"
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
          />
          <select
            value={jobWorkMode}
            onChange={(e) => setJobWorkMode(e.target.value)}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="Hybrid">Hybrid</option>
            <option value="Remote">Remote</option>
            <option value="Onsite">Onsite</option>
          </select>
          <input
            type="text"
            value={jobSalary}
            onChange={(e) => setJobSalary(e.target.value)}
            placeholder="Salary Range (optional)"
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

      {/* Action Bar */}
      <div className="flex items-center justify-between border-t border-slate-100 pt-2.5">
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            onChange={handleFilesSelected}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
          >
            <ImageIcon className="h-4 w-4 text-indigo-600" />
            <span>Photo ({mediaItems.length}/{MAX_IMAGES})</span>
          </button>

          {actorRole !== 'candidate' && (
            <button
              type="button"
              onClick={() => setShowJobForm((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <Briefcase className="h-4 w-4 text-emerald-600" />
              <span>Attach Job</span>
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{submitting ? 'Publishing...' : 'Post'}</span>
        </button>
      </div>
    </form>
  );
}
