-- ============================================================================
-- JOBNEST COMPLETE POSTGRESQL SCHEMA
-- Covers: Candidate Portal, Company / Employer Portal, Super Admin Portal
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. CANDIDATES & PROFILE DATA
CREATE TABLE IF NOT EXISTS candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  mobile VARCHAR(30) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(30) NOT NULL DEFAULT 'Active',
  location VARCHAR(150),
  experience_level VARCHAR(60),
  career_interest VARCHAR(200),
  highest_education VARCHAR(150),
  total_experience VARCHAR(60),
  current_designation VARCHAR(150),
  headline VARCHAR(255),
  summary TEXT,
  photo_url TEXT,
  skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  education JSONB NOT NULL DEFAULT '[]'::jsonb,
  experience JSONB NOT NULL DEFAULT '[]'::jsonb,
  certifications JSONB NOT NULL DEFAULT '[]'::jsonb,
  projects JSONB NOT NULL DEFAULT '[]'::jsonb,
  languages JSONB NOT NULL DEFAULT '["English"]'::jsonb,
  preferred_roles VARCHAR(255),
  preferred_locations VARCHAR(255),
  preferred_employment_type VARCHAR(60) DEFAULT 'Full-time',
  expected_salary VARCHAR(80),
  notice_period VARCHAR(60) DEFAULT 'Immediate',
  profile_visibility VARCHAR(30) DEFAULT 'Public',
  privacy_settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  notification_preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  referral_code VARCHAR(40) UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS candidate_resumes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  file_name VARCHAR(255) NOT NULL,
  file_size VARCHAR(40),
  file_type VARCHAR(100),
  content_text TEXT,
  template_name VARCHAR(80) DEFAULT 'Uploaded',
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. COMPANIES, VERIFICATION & TEAM MEMBERS
CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(200) NOT NULL,
  official_email VARCHAR(255) UNIQUE,
  phone VARCHAR(40),
  website VARCHAR(255),
  industry VARCHAR(120),
  company_size VARCHAR(80),
  country VARCHAR(100) DEFAULT 'India',
  state VARCHAR(100),
  city VARCHAR(100),
  location VARCHAR(255),
  registered_address TEXT,
  registration_number VARCHAR(100),
  description TEXT,
  logo_url TEXT,
  verification_status VARCHAR(60) NOT NULL DEFAULT 'Email Verification Pending',
  verification_documents JSONB NOT NULL DEFAULT '[]'::jsonb,
  verification_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  setup_completed BOOLEAN NOT NULL DEFAULT FALSE,
  subscription JSONB NOT NULL DEFAULT '{"plan":"Starter","status":"Active","credits":10}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS company_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  mobile VARCHAR(30),
  password_hash TEXT NOT NULL,
  role VARCHAR(60) NOT NULL DEFAULT 'Company Owner',
  department VARCHAR(100) DEFAULT 'Executive',
  status VARCHAR(30) NOT NULL DEFAULT 'Active',
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. JOB REQUISITIONS, JOBS, APPLICATIONS, INTERVIEWS & OFFERS
CREATE TABLE IF NOT EXISTS job_requisitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  department VARCHAR(120) NOT NULL,
  headcount INT NOT NULL DEFAULT 1,
  salary_budget VARCHAR(100),
  priority VARCHAR(40) DEFAULT 'Medium',
  status VARCHAR(40) NOT NULL DEFAULT 'Pending Approval',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  location VARCHAR(150),
  work_mode VARCHAR(40) DEFAULT 'Hybrid',
  employment_type VARCHAR(40) DEFAULT 'Full-time',
  experience VARCHAR(60),
  salary VARCHAR(80),
  industry VARCHAR(100),
  skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  description TEXT NOT NULL,
  responsibilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  status VARCHAR(40) NOT NULL DEFAULT 'Active',
  views INT NOT NULL DEFAULT 0,
  posted_at DATE NOT NULL DEFAULT CURRENT_DATE,
  deadline DATE
);

CREATE TABLE IF NOT EXISTS saved_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (candidate_id, job_id)
);

CREATE TABLE IF NOT EXISTS applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  status VARCHAR(40) NOT NULL DEFAULT 'Under Review',
  timeline JSONB NOT NULL DEFAULT '[]'::jsonb,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS interviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  candidate_name VARCHAR(150) NOT NULL,
  job_title VARCHAR(200) NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  mode VARCHAR(40) DEFAULT 'Video',
  meeting_link TEXT,
  status VARCHAR(40) NOT NULL DEFAULT 'Scheduled',
  feedback TEXT
);

CREATE TABLE IF NOT EXISTS offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  candidate_name VARCHAR(150) NOT NULL,
  job_title VARCHAR(200) NOT NULL,
  salary VARCHAR(80) NOT NULL,
  joining_date DATE,
  status VARCHAR(40) NOT NULL DEFAULT 'Sent',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. SUPER ADMINS, MASTER DATA, CONTENT, ADS, SUPPORT & AUDIT
CREATE TABLE IF NOT EXISTS super_admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(80) NOT NULL DEFAULT 'Super Admin',
  status VARCHAR(30) NOT NULL DEFAULT 'Active',
  mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS master_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category VARCHAR(80) NOT NULL,
  name VARCHAR(150) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS website_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type VARCHAR(60) NOT NULL,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'Published',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS advertisements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  advertiser VARCHAR(150) NOT NULL,
  placement VARCHAR(80) DEFAULT 'Homepage',
  status VARCHAR(40) NOT NULL DEFAULT 'Active',
  impressions INT NOT NULL DEFAULT 0,
  clicks INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source VARCHAR(30) NOT NULL,
  owner_id UUID NOT NULL,
  subject VARCHAR(255) NOT NULL,
  category VARCHAR(80) DEFAULT 'General',
  description TEXT NOT NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'Open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope VARCHAR(30) NOT NULL,
  actor_id UUID,
  company_id UUID,
  action VARCHAR(120) NOT NULL,
  details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_jobs_company_id ON jobs(company_id);
CREATE INDEX IF NOT EXISTS idx_applications_candidate_id ON applications(candidate_id);
CREATE INDEX IF NOT EXISTS idx_applications_job_id ON applications(job_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_scope ON audit_logs(scope);
CREATE INDEX IF NOT EXISTS idx_interviews_company_id ON interviews(company_id);
CREATE INDEX IF NOT EXISTS idx_offers_company_id ON offers(company_id);

CREATE TABLE IF NOT EXISTS company_team (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL,
  department TEXT DEFAULT 'Talent Acquisition',
  status TEXT NOT NULL DEFAULT 'Pending',
  token_hash TEXT,
  expires_at TIMESTAMPTZ,
  last_error TEXT,
  email_message_id TEXT,
  invited_by UUID,
  invited_at TIMESTAMPTZ DEFAULT NOW(),
  joined_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_company_team_company_id ON company_team(company_id);
CREATE INDEX IF NOT EXISTS idx_company_team_token_hash ON company_team(token_hash);


-- 7. PROFESSIONAL SOCIAL FEED (POSTS, ATTACHMENTS, INTERACTIONS, FOLLOWS, REPORTS)
CREATE TABLE IF NOT EXISTS feed_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL,
  author_role VARCHAR(30) NOT NULL,
  author_name VARCHAR(150) NOT NULL,
  author_designation VARCHAR(150),
  author_company VARCHAR(200),
  author_avatar TEXT,
  author_verified BOOLEAN NOT NULL DEFAULT FALSE,
  post_type VARCHAR(40) NOT NULL DEFAULT 'text',
  visibility VARCHAR(30) NOT NULL DEFAULT 'public',
  content TEXT NOT NULL,
  hashtags JSONB NOT NULL DEFAULT '[]'::jsonb,
  media JSONB,
  external_link TEXT,
  job_attachment JSONB,
  is_draft BOOLEAN NOT NULL DEFAULT FALSE,
  likes_count INT NOT NULL DEFAULT 0,
  comments_count INT NOT NULL DEFAULT 0,
  shares_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS feed_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES feed_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS feed_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES feed_posts(id) ON DELETE CASCADE,
  parent_comment_id UUID REFERENCES feed_comments(id) ON DELETE CASCADE,
  author_id UUID NOT NULL,
  author_role VARCHAR(30) NOT NULL,
  author_name VARCHAR(150) NOT NULL,
  author_designation VARCHAR(150),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS feed_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES feed_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS feed_saved_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES feed_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS feed_follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID NOT NULL,
  target_id UUID NOT NULL,
  target_type VARCHAR(30) NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (follower_id, target_id)
);

CREATE TABLE IF NOT EXISTS feed_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES feed_posts(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_feed_posts_created_at ON feed_posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feed_posts_author ON feed_posts(author_id, author_role);
CREATE INDEX IF NOT EXISTS idx_feed_comments_post_id ON feed_comments(post_id);
CREATE INDEX IF NOT EXISTS idx_feed_follows_follower ON feed_follows(follower_id);
