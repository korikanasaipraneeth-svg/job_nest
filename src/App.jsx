import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Briefcase,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  TrendingUp,
  Sparkles,
  Menu,
  X,
  GitFork,
  Flag,
  Zap,
  ShieldCheck,
  Target,
  CheckCircle2,
  LayoutGrid,
  Share2,
  Users,
  Smartphone,
  Bell,
  Bookmark,
  User,
  Play,
  ChevronUp,
  ArrowUpRight,
} from 'lucide-react';
import heroPersonImg from './assets/hero-person.jpg';
import briefcase3dImg from './assets/briefcase-3d.jpg';
import building3dImg from './assets/building-3d.jpg';
import catFreshersImg from './assets/cat-freshers.jpg';
import catWfhImg from './assets/cat-wfh.jpg';
import catParttimeImg from './assets/cat-parttime.jpg';
import catWomenImg from './assets/cat-women.jpg';
import catFulltimeImg from './assets/cat-fulltime.jpg';
import whyUsualPathImg from './assets/why-usual-path.jpg';
import whyJobnestImg from './assets/why-jobnest.jpg';
import { PageTransition } from './components/PageTransition';
import { TypewriterText } from './components/TypewriterText';
import { useJobNestAnimations } from './hooks/useJobNestAnimations';
import PopupAdModal from './components/PopupAdModal';
import './App.css';

const POPULAR_SEARCHES = [
  'Software Developer',
  'Data Analyst',
  'Python Developer',
  'UI/UX Designer',
  'Digital Marketing',
];

const COMPANIES = [
  { id: 'infosys', name: 'Infosys', type: 'text' },
  { id: 'tcs', name: 'tcs', sub: 'TATA\nCONSULTANCY', type: 'tcs' },
  { id: 'wipro', name: 'wipro', type: 'wipro' },
  { id: 'accenture', name: 'accenture >', type: 'text' },
  { id: 'cognizant', name: 'cognizant', type: 'cognizant' },
  { id: 'flipkart', name: 'Flipkart', type: 'flipkart' },
  { id: 'uber', name: 'Uber', type: 'text' },
  { id: 'bigbasket', name: 'bigbasket', type: 'bigbasket' },
];

const TRENDING_CATEGORIES = [
  {
    rank: 'TRENDING AT #1',
    title: 'Jobs for Freshers',
    watermark: 'Jobs for Freshers',
    accent: 'purple',
    image: catFreshersImg,
    alt: 'Smiling female graduate',
  },
  {
    rank: 'TRENDING AT #2',
    title: 'Work from home Jobs',
    watermark: 'Work from home',
    accent: 'teal',
    image: catWfhImg,
    alt: 'Young man working on laptop',
  },
  {
    rank: 'TRENDING AT #3',
    title: 'Part time Jobs',
    watermark: 'Part time Jobs',
    accent: 'purple',
    image: catParttimeImg,
    alt: 'Young man holding smartphone',
  },
  {
    rank: 'TRENDING AT #4',
    title: 'Jobs for Women',
    watermark: 'Jobs for Women',
    accent: 'teal',
    image: catWomenImg,
    alt: 'Confident businesswoman',
  },
  {
    rank: 'TRENDING AT #5',
    title: 'Full time Jobs',
    watermark: 'Full time Jobs',
    accent: 'purple',
    image: catFulltimeImg,
    alt: 'Male professional with laptop',
  },
];

const TECH_COMPANIES = [
  { id: 'google', name: 'Google', role: 'Software Engineer III', location: 'Bengaluru', bubbleClass: 'bubble-google' },
  { id: 'amazon', name: 'amazon', role: 'SDE II (Cloud)', location: 'Hyderabad', bubbleClass: 'bubble-amazon' },
  { id: 'swiggy', name: 'Swiggy', role: 'Product Designer', location: 'Bengaluru', bubbleClass: 'bubble-swiggy' },
  { id: 'uber', name: 'Uber', role: 'Backend Engineer', location: 'Bengaluru', bubbleClass: 'bubble-uber' },
  { id: 'zoho', name: 'Zoho', role: 'Full Stack Developer', location: 'Chennai', bubbleClass: 'bubble-zoho' },
  { id: 'myntra', name: 'Myntra', role: 'Frontend Engineer', location: 'Bengaluru', bubbleClass: 'bubble-myntra' },
  { id: 'phonepe', name: 'PhonePe', role: 'Data Scientist', location: 'Bengaluru', bubbleClass: 'bubble-phonepe' },
  { id: 'microsoft', name: 'Microsoft', role: 'PM — AI Platform', location: 'Hyderabad', bubbleClass: 'bubble-microsoft' },
];

export default function App() {
  const navigate = useNavigate();
  const [jobQuery, setJobQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [experience, setExperience] = useState('');
  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [companyOffset, setCompanyOffset] = useState(0);
  const [techOffset, setTechOffset] = useState(0);
  const [selectedTechCompany, setSelectedTechCompany] = useState(null);
  const [exploreTab, setExploreTab] = useState('Jobs by Skills');
  const [exploreOpen, setExploreOpen] = useState(true);
  const [toastMessage, setToastMessage] = useState('');
  const [isExiting] = useState(false);

  useJobNestAnimations();

  useEffect(() => {
    const timer = setInterval(() => {
      setTechOffset((prev) => (prev + 1) % TECH_COMPANIES.length);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  const orderedTechCompanies = [
    ...TECH_COMPANIES.slice(techOffset),
    ...TECH_COMPANIES.slice(0, techOffset),
  ];

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 3000);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (jobQuery.trim()) params.set('q', jobQuery.trim());
    if (locationQuery.trim()) params.set('loc', locationQuery.trim());
    if (experience) params.set('exp', experience);
    const qs = params.toString();
    navigate(qs ? `/candidate/jobs?${qs}` : '/candidate/jobs');
  };

  const handlePopularClick = (term) => {
    setJobQuery(term);
  };

  const handlePrevCompanies = () => {
    setCompanyOffset((prev) => (prev - 1 + COMPANIES.length) % COMPANIES.length);
  };

  const handleNextCompanies = () => {
    setCompanyOffset((prev) => (prev + 1) % COMPANIES.length);
  };

  const orderedCompanies = [
    ...COMPANIES.slice(companyOffset),
    ...COMPANIES.slice(0, companyOffset),
  ];

  const toggleDropdown = (name) => {
    setOpenDropdown((prev) => (prev === name ? null : name));
  };

  return (
    <div className="jobnest-page">
      <PageTransition isExiting={isExiting} />
      {/* SECTION 1: TOP NAVIGATION BAR */}
      <header className="navbar-wrapper">
        <nav className="navbar" aria-label="Main Navigation">
          <div
            className="nav-logo"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <div className="nav-logo-icon">J</div>
            <span className="nav-logo-text">JobNest</span>
          </div>

          <ul className="nav-links">
            <li className="nav-item">
              <button
                type="button"
                className="nav-link-btn"
                onClick={() => toggleDropdown('jobs')}
                aria-expanded={openDropdown === 'jobs'}
              >
                Jobs <ChevronDown size={14} />
              </button>
              {openDropdown === 'jobs' && (
                <div className="nav-dropdown">
                  <button
                    type="button"
                    className="nav-dropdown-item"
                    onClick={() => {
                      setOpenDropdown(null);
                      showToast('Browsing Recommended Jobs');
                    }}
                  >
                    Recommended Jobs
                  </button>
                  <button
                    type="button"
                    className="nav-dropdown-item"
                    onClick={() => {
                      setOpenDropdown(null);
                      navigate('/trending-jobs');
                    }}
                  >
                    Remote &amp; Hybrid
                  </button>
                  <button
                    type="button"
                    className="nav-dropdown-item"
                    onClick={() => {
                      setOpenDropdown(null);
                      navigate('/trending-jobs');
                    }}
                  >
                    Fresher Openings
                  </button>
                </div>
              )}
            </li>
            <li className="nav-item">
              <button
                type="button"
                className="nav-link-btn"
                onClick={() => navigate('/companies')}
              >
                Companies
              </button>
            </li>
            <li className="nav-item">
              <button
                type="button"
                className="nav-link-btn"
                onClick={() => navigate('/career-solutions')}
              >
                Career Solutions
              </button>
            </li>
            <li className="nav-item">
              <button
                type="button"
                className="nav-link-btn"
                onClick={() => toggleDropdown('resources')}
                aria-expanded={openDropdown === 'resources'}
              >
                Resources <ChevronDown size={14} />
              </button>
              {openDropdown === 'resources' && (
                <div className="nav-dropdown">
                  <button
                    type="button"
                    className="nav-dropdown-item"
                    onClick={() => {
                      setOpenDropdown(null);
                      navigate('/career-solutions');
                    }}
                  >
                    Resume Builder
                  </button>
                  <button
                    type="button"
                    className="nav-dropdown-item"
                    onClick={() => {
                      setOpenDropdown(null);
                      navigate('/interview-prep');
                    }}
                  >
                    Interview Prep
                  </button>
                  <button
                    type="button"
                    className="nav-dropdown-item"
                    onClick={() => {
                      setOpenDropdown(null);
                      navigate('/salary-guide');
                    }}
                  >
                    Salary Insights
                  </button>
                </div>
              )}
            </li>
          </ul>

          <div className="nav-actions">
            <button
              type="button"
              className="btn-employer-login"
              onClick={() => navigate('/company/login')}
            >
              Employer Login
            </button>
            <button
              type="button"
              className="btn-candidate-login"
              onClick={() => navigate('/candidate/login')}
            >
              Candidate Login
            </button>
            <button
              type="button"
              className="btn-register"
              onClick={() => navigate('/candidate/register')}
            >
              Register <ArrowRight size={14} />
            </button>
          </div>

          <button
            type="button"
            className="mobile-menu-toggle"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </nav>

        {mobileMenuOpen && (
          <div className="mobile-drawer">
            <button
              type="button"
              className="mobile-drawer-link"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/trending-jobs');
              }}
            >
              Jobs
            </button>
            <button
              type="button"
              className="mobile-drawer-link"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/companies');
              }}
            >
              Companies
            </button>
            <button
              type="button"
              className="mobile-drawer-link"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/career-solutions');
              }}
            >
              Career Solutions
            </button>
            <button
              type="button"
              className="mobile-drawer-link"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/interview-prep');
              }}
            >
              Resources
            </button>
            <div className="mobile-drawer-actions">
              <button
                type="button"
                className="btn-employer-login"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/company/login');
                }}
              >
                Employer Login
              </button>
              <button
                type="button"
                className="btn-candidate-login"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/candidate/login');
                }}
              >
                Candidate Login
              </button>
              <button
                type="button"
                className="btn-register"
                style={{ justifyContent: 'center' }}
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/candidate/register');
                }}
              >
                Register <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="container">
        {/* SECTION 2: HERO SECTION */}
        <section className="hero-section">
          <div className="hero-content">
            <div className="hero-badge">
              <Sparkles size={13} />
              INDIA&apos;S CAREER OPPORTUNITY PLATFORM
            </div>

            <h1 className="hero-title">
              <span className="hero-title-navy">Discover Opportunities.</span>
              <span className="hero-title-purple">
                <TypewriterText
                  phrases={[
                    'Build Your Future.',
                    'Land Your Dream Role.',
                    'Grow With Top Teams.',
                    'Find Verified Jobs.',
                  ]}
                />
              </span>
            </h1>

            <p className="hero-description">
              Explore thousands of verified job opportunities and connect with
              companies that value your skills.
            </p>

            <form className="search-bar" onSubmit={handleSearch}>
              <div className="search-field">
                <Search size={16} className="search-field-icon" />
                <input
                  type="text"
                  className="search-input"
                  placeholder="Job title, skills or company"
                  value={jobQuery}
                  onChange={(e) => setJobQuery(e.target.value)}
                  aria-label="Job title, skills or company"
                />
              </div>

              <div className="search-divider" />

              <div className="search-field">
                <MapPin size={16} className="search-field-icon" />
                <input
                  type="text"
                  className="search-input"
                  placeholder="Location"
                  value={locationQuery}
                  onChange={(e) => setLocationQuery(e.target.value)}
                  aria-label="Location"
                />
              </div>

              <div className="search-divider" />

              <div className="search-field">
                <Briefcase size={16} className="search-field-icon" />
                <select
                  className="search-select"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  aria-label="Experience"
                >
                  <option value="">Experience</option>
                  <option value="Fresher">Fresher (0-1 yrs)</option>
                  <option value="1-3 years">1-3 years</option>
                  <option value="3-5 years">3-5 years</option>
                  <option value="5+ years">5+ years</option>
                </select>
              </div>

              <button type="submit" className="btn-search-jobs">
                Search Jobs <ArrowRight size={15} />
              </button>
            </form>

            <div className="popular-searches">
              <span className="popular-label">Popular Searches:</span>
              {POPULAR_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  className="popular-chip"
                  onClick={() => handlePopularClick(term)}
                >
                  {term}
                </button>
              ))}
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-blob-purple" />
            <div className="hero-blob-mint" />
            <img
              src={heroPersonImg}
              alt="Young professional holding a laptop"
              className="hero-person-img"
            />

            {/* Floating Notification Card 1: New Job Opportunity */}
            <div className="float-card float-card-opportunity">
              <div className="float-icon-purple">
                <Briefcase size={16} />
              </div>
              <div className="float-text-group">
                <span className="float-label-muted">New Job Opportunity</span>
                <span className="float-title-purple">Software Developer</span>
                <span className="float-label-muted">at TCS</span>
              </div>
              <ArrowRight size={14} color="#777487" />
            </div>

            {/* Floating Notification Card 2: Application Submitted */}
            <div className="float-card float-card-submitted">
              <div className="float-icon-teal">
                <Check size={15} strokeWidth={3} />
              </div>
              <div className="float-text-group">
                <span className="float-title-navy">Application</span>
                <span className="float-label-muted">Submitted!</span>
              </div>
            </div>

            {/* Floating Notification Card 3: Grow Your Career */}
            <div className="float-card float-card-career">
              <div className="float-icon-trend">
                <TrendingUp size={15} />
              </div>
              <div className="float-text-group">
                <span className="float-title-navy">Grow Your</span>
                <span className="float-title-purple">Career</span>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: TRUSTED COMPANIES */}
        <section className="trusted-section" aria-label="Trusted Companies">
          <h2 className="trusted-heading">Trusted by Leading Companies</h2>
          <div className="trusted-carousel">
            <button
              type="button"
              className="carousel-arrow-btn"
              onClick={handlePrevCompanies}
              aria-label="Previous companies"
            >
              <ChevronLeft size={16} />
            </button>

            <div className="trusted-logos-row">
              <div className="trusted-logos-track">
                {[...orderedCompanies, ...orderedCompanies].map((company, idx) => (
                  <div key={`${company.id}-${idx}`} className="company-logo-item">
                  {company.type === 'tcs' && (
                    <span className="company-tcs">
                      <span style={{ color: '#6900C7', fontWeight: 800 }}>tcs</span>
                      <span className="company-tcs-sub">
                        TATA
                        <br />
                        CONSULTANCY
                      </span>
                    </span>
                  )}
                  {company.type === 'wipro' && (
                    <span>
                      <span className="company-dot-purple" /> {company.name}
                    </span>
                  )}
                  {company.type === 'cognizant' && (
                    <span>
                      <span className="company-ring-teal" /> {company.name}
                    </span>
                  )}
                  {company.type === 'flipkart' && (
                    <span className="company-flipkart">{company.name}</span>
                  )}
                  {company.type === 'bigbasket' && (
                    <span>
                      <span className="company-bb-badge">bb</span> {company.name}
                    </span>
                  )}
                  {company.type === 'text' && <span>{company.name}</span>}
                </div>
              ))}
              </div>
            </div>

            <button
              type="button"
              className="carousel-arrow-btn"
              onClick={handleNextCompanies}
              aria-label="Next companies"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </section>

        {/* SECTION 4: CHOOSE YOUR PATH */}
        <section className="path-section">
          <div className="path-header">
            <h2 className="path-title">Choose Your Path</h2>
            <p className="path-subtitle">
              Let&apos;s get you closer to your dream career.
            </p>
          </div>

          <div className="path-cards-grid">
            {/* Card 1: Job Seeker */}
            <div className="path-card path-card-seeker">
              <div className="path-illustration-box">
                <img src={briefcase3dImg} alt="3D Purple Briefcase" />
              </div>
              <div className="path-card-content">
                <h3 className="path-card-title">I&apos;m a Job Seeker</h3>
                <p className="path-card-desc">
                  Find the right job, grow your career.
                </p>
                <button
                  type="button"
                  className="btn-path btn-path-purple"
                  onClick={() => navigate('/candidate/login')}
                >
                  Explore Jobs <ArrowRight size={15} />
                </button>
              </div>
            </div>

            {/* Card 2: Employer */}
            <div className="path-card path-card-employer">
              <div className="path-illustration-box">
                <img src={building3dImg} alt="3D Teal Office Building" />
              </div>
              <div className="path-card-content">
                <h3 className="path-card-title">I&apos;m an Employer</h3>
                <p className="path-card-desc">
                  Hire top talent, build your team.
                </p>
                <button
                  type="button"
                  className="btn-path btn-path-teal"
                  onClick={() => navigate('/company/login')}
                >
                  Post a Job <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: POPULAR SEARCHES ON JOBNEST */}
        <section className="trending-section" aria-label="Popular Searches on JobNest">
          <div className="trending-grid">
            <div className="trending-intro">
              <div className="trending-badge">
                <TrendingUp size={13} />
                TRENDING CATEGORIES
              </div>
              <h2 className="trending-title">
                Popular
                <br />
                Searches on
                <br />
                <span className="trending-title-purple">JobNest</span>
              </h2>
              <p className="trending-subtitle">
                Jump straight into the most sought-after roles and work styles
                across India.
              </p>
            </div>

            {TRENDING_CATEGORIES.map((cat) => (
              <div
                key={cat.rank}
                className="trending-card"
                onClick={() => navigate('/candidate/jobs')}
              >
                <div className="trending-card-header">
                  <span
                    className={`trending-rank ${
                      cat.accent === 'teal'
                        ? 'trending-rank-teal'
                        : 'trending-rank-purple'
                    }`}
                  >
                    {cat.rank}
                  </span>
                  <h3 className="trending-card-title">{cat.title}</h3>
                </div>

                <span className="trending-watermark" aria-hidden="true">
                  {cat.watermark}
                </span>

                <img
                  src={cat.image}
                  alt={cat.alt}
                  className="trending-person-img"
                />

                <div className="trending-card-footer">
                  <button
                    type="button"
                    className={`trending-view-all ${
                      cat.accent === 'teal'
                        ? 'trending-view-all-teal'
                        : 'trending-view-all-purple'
                    }`}
                  >
                    View all <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 6: WHY JOBNEST (SKIP THE DETOURS) */}
        <section className="why-section" aria-label="Why JobNest">
          <div className="why-header">
            <div className="why-badge">
              <GitFork size={13} />
              WHY JOBNEST
            </div>
            <h2 className="why-title">
              Skip the Detours.
              <span className="why-title-purple">Reach Your Right Job.</span>
            </h2>
            <p className="why-subtitle">
              Compare the cluttered traditional job hunt with JobNest&apos;s direct
              path to verified hiring teams.
            </p>
          </div>

          <div className="why-comparison">
            {/* Left Column: The usual path */}
            <div className="why-col">
              <h3 className="why-col-title">The usual path</h3>
              <p className="why-col-desc">
                Scattered applications, cold outreach, and endless detours.
              </p>

              <div className="why-tags-row">
                <span className="why-tag">
                  <LayoutGrid size={13} /> JOB BOARDS
                </span>
                <span className="why-tag">
                  <Share2 size={13} /> SOCIAL NETWORKS
                </span>
                <span className="why-tag">
                  <Users size={13} /> RECRUITMENT CONSULTANTS
                </span>
              </div>

              <div className="why-illustration-wrap">
                <img
                  src={whyUsualPathImg}
                  alt="Tangled maze of traditional job search"
                />
              </div>

              <div className="why-bottom-row">
                <span className="why-endpoint">
                  <Flag size={13} /> YOU
                </span>
                <span className="why-status-muted">Loops, delays &amp; no clarity</span>
                <span className="why-endpoint">
                  <Flag size={13} /> THE RIGHT JOB
                </span>
              </div>
            </div>

            {/* Center Vertical Divider */}
            <div className="why-divider" aria-hidden="true" />

            {/* Right Column: JobNest */}
            <div className="why-col">
              <h3 className="why-col-title why-col-title-purple">JobNest</h3>
              <p className="why-col-desc">
                One direct flight straight to verified hiring teams.
              </p>

              <div className="why-tags-row">
                <span className="why-tag why-tag-purple">
                  <Zap size={13} /> DIRECT HIRING
                </span>
                <span className="why-tag why-tag-teal">
                  <ShieldCheck size={13} /> VERIFIED ROLES
                </span>
                <span className="why-tag why-tag-purple">
                  <Target size={13} /> SKILL-MATCHED
                </span>
              </div>

              <div className="why-illustration-wrap">
                <img
                  src={whyJobnestImg}
                  alt="Direct paper airplane flight to the right job"
                />
              </div>

              <div className="why-bottom-row">
                <span className="why-endpoint why-endpoint-purple">
                  <Flag size={13} /> YOU
                </span>
                <span className="why-status-teal">
                  Fast, transparent responses
                </span>
                <span className="why-endpoint why-endpoint-teal">
                  <CheckCircle2 size={13} /> THE RIGHT JOB
                </span>
              </div>

              <button
                type="button"
                className="btn-path btn-path-purple"
                onClick={() => navigate('/candidate/login')}
              >
                Explore Jobs <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 7: JOBNEST MOBILE APP */}
        <section className="app-section" aria-label="JobNest Mobile App">
          <div className="app-content">
            <div className="app-badge">
              <Smartphone size={13} />
              JOBNEST MOBILE APP
            </div>
            <h2 className="app-title">
              Your Next Opportunity,
              <span className="app-title-purple">Always in Your Pocket.</span>
            </h2>
            <p className="app-desc">
              Get instant job alerts, apply in one tap, and track every
              application in real time with the JobNest app for iOS and Android.
            </p>

            <div className="app-features-row">
              <span className="app-feature-pill">
                <Bell size={13} color="#6900C7" /> Instant Job Alerts
              </span>
              <span className="app-feature-pill">
                <Zap size={13} color="#007C69" /> 1-Tap Apply
              </span>
              <span className="app-feature-pill">
                <Target size={13} color="#6900C7" /> Live Status Updates
              </span>
            </div>

            <div className="app-store-buttons">
              <button
                type="button"
                className="btn-store btn-store-play"
                onClick={() => showToast('Opening Google Play Store...')}
              >
                <Play size={16} fill="currentColor" />
                <span>
                  <span className="btn-store-sub">Get it on</span>
                  <span className="btn-store-main">Google Play</span>
                </span>
              </button>
              <button
                type="button"
                className="btn-store btn-store-apple"
                onClick={() => showToast('Opening Apple App Store...')}
              >
                <Smartphone size={16} />
                <span>
                  <span className="btn-store-sub">Download on the</span>
                  <span className="btn-store-main">App Store</span>
                </span>
              </button>
            </div>
          </div>

          <div className="app-mockup-wrap">
            <div className="phone-frame">
              <div className="phone-header">
                <div className="phone-brand">
                  <span className="phone-brand-dot">J</span>
                  JobNest
                </div>
                <div className="phone-bell">
                  <Bell size={14} />
                </div>
              </div>

              <div className="phone-search">
                <Search size={12} />
                Product Engineer, Bengaluru
              </div>

              <div className="phone-job-card">
                <div className="phone-job-top">
                  <div>
                    <div className="phone-job-title">
                      {selectedTechCompany ? selectedTechCompany.role : 'Software Developer'}
                    </div>
                    <div className="phone-job-company">
                      {selectedTechCompany
                        ? `${selectedTechCompany.name} • ${selectedTechCompany.location}`
                        : 'TCS • Bengaluru'}
                    </div>
                  </div>
                  <span className="phone-badge-new">New</span>
                </div>
                <div className="phone-job-bottom">
                  <span className="phone-job-meta">Hybrid &bull; Full-time</span>
                  <button
                    type="button"
                    className="phone-btn-apply"
                    onClick={() => showToast('1-Tap Apply triggered!')}
                  >
                    1-Tap Apply
                  </button>
                </div>
              </div>

              <div className="phone-job-card">
                <div className="phone-job-top">
                  <div>
                    <div className="phone-job-title">UI/UX Designer</div>
                    <div className="phone-job-company">Flipkart &bull; Remote</div>
                  </div>
                  <Bookmark size={14} color="#6900C7" />
                </div>
                <div className="phone-job-bottom">
                  <span className="phone-job-meta">
                    <CheckCircle2 size={12} /> Applied
                  </span>
                  <button
                    type="button"
                    className="phone-btn-track"
                    onClick={() => showToast('Tracking application status...')}
                  >
                    Track Status
                  </button>
                </div>
              </div>

              <div className="phone-bottom-nav">
                <div className="phone-nav-item active">
                  <Briefcase size={14} />
                  <span>Jobs</span>
                </div>
                <div className="phone-nav-item">
                  <Bookmark size={14} />
                  <span>Saved</span>
                </div>
                <div className="phone-nav-item">
                  <CheckCircle2 size={14} />
                  <span>Applied</span>
                </div>
                <div className="phone-nav-item">
                  <User size={14} />
                  <span>Profile</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 8: WHERE INDIA'S PRODUCT & TECH TALENT CONNECTS */}
        <section
          className="tech-connect-section"
          aria-label="Where India's Product & Tech Talent Connects"
        >
          <h2 className="tech-connect-title">
            Where India&apos;s Product &amp; Tech Talent Connects
          </h2>
          <p className="tech-connect-sub">
            Discover open roles and direct hiring alerts from leading technology
            teams.
          </p>

          <div className="tech-bubbles-row">
            {orderedTechCompanies.map((comp) => (
              <div
                key={comp.id}
                className={`tech-bubble ${comp.bubbleClass}${
                  selectedTechCompany?.id === comp.id ? ' active' : ''
                }`}
                onClick={() => {
                  setSelectedTechCompany(comp);
                  showToast(`${comp.name}: ${comp.role} (${comp.location})`);
                }}
              >
                {comp.id === 'google' && (
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.8c2.2-2.1 3.6-5.1 3.6-8.7z" />
                    <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.8-3c-1.1.7-2.5 1.2-4.2 1.2-3.2 0-5.9-2.2-6.9-5.1H1.2v3.1C3.2 21.2 7.3 24 12 24z" />
                    <path fill="#FBBC05" d="M5.1 14.1c-.2-.7-.4-1.4-.4-2.1s.2-1.4.4-2.1V6.8H1.2C.4 8.4 0 10.1 0 12s.4 3.6 1.2 5.2l3.9-3.1z" />
                    <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.5-3.5C18 1.1 15.2 0 12 0 7.3 0 3.2 2.8 1.2 6.8l3.9 3.1c1-2.9 3.7-5.1 6.9-5.1z" />
                  </svg>
                )}
                {comp.id === 'amazon' && (
                  <svg width="28" height="10" viewBox="0 0 48 14" aria-hidden="true">
                    <path d="M4 3 C16 12, 30 12, 42 4" stroke="#FF9900" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                    <path d="M38 2 L44 4 L40 9" stroke="#FF9900" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                {comp.id === 'swiggy' && (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7z" fill="#6900C7" />
                    <circle cx="12" cy="9" r="2.5" fill="#FFFFFF" />
                  </svg>
                )}
                {comp.id === 'uber' && (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="4" stroke="#FFFFFF" strokeWidth="2" />
                    <rect x="9" y="9" width="6" height="6" rx="1" fill="#FFFFFF" />
                  </svg>
                )}
                {comp.id === 'zoho' && (
                  <svg width="20" height="8" viewBox="0 0 36 12" fill="none" aria-hidden="true">
                    <rect x="1" y="2" width="7" height="8" rx="1.5" stroke="#E42527" strokeWidth="1.6" />
                    <rect x="10" y="2" width="7" height="8" rx="1.5" stroke="#089949" strokeWidth="1.6" />
                    <rect x="19" y="2" width="7" height="8" rx="1.5" stroke="#226DB4" strokeWidth="1.6" />
                    <rect x="28" y="2" width="7" height="8" rx="1.5" stroke="#F4B400" strokeWidth="1.6" />
                  </svg>
                )}
                {comp.id === 'myntra' && (
                  <svg width="18" height="14" viewBox="0 0 24 18" fill="none" aria-hidden="true">
                    <path d="M2 15 L6 3 L12 11 L18 3 L22 15" stroke="#007C69" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                {comp.id === 'phonepe' && (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" fill="#FFFFFF" />
                    <text x="12" y="16" textAnchor="middle" fontSize="11" fontWeight="800" fill="#6900C7">Pe</text>
                  </svg>
                )}
                {comp.id === 'microsoft' && (
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="1" y="1" width="10" height="10" fill="#F25022" />
                    <rect x="13" y="1" width="10" height="10" fill="#7FBA00" />
                    <rect x="1" y="13" width="10" height="10" fill="#00A4EF" />
                    <rect x="13" y="13" width="10" height="10" fill="#FFB900" />
                  </svg>
                )}
                <span>{comp.name}</span>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 9: BOTTOM TRUST MESSAGE */}
        <div className="bottom-trust">
          <span className="bottom-trust-line" />
          <span className="bottom-trust-text">
            Trusted &bull; Secure &bull; For a Better Tomorrow
          </span>
          <span className="bottom-trust-line" />
        </div>

        {/* SECTION 10: EXPLORE JOBS DIRECTORY */}
        <section className="explore-section" aria-label="Explore Jobs Directory">
          <div className="explore-header">
            <h2 className="explore-title">
              Explore Jobs by Skills, Location, Companies &amp; More
            </h2>
            <button
              type="button"
              className="explore-toggle-btn"
              onClick={() => setExploreOpen((prev) => !prev)}
              aria-label="Toggle explore jobs directory"
            >
              {exploreOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>
          </div>

          {exploreOpen && (
            <>
              <div className="explore-tabs">
                {[
                  'Jobs by Skills',
                  'Jobs by Designation',
                  'Jobs by City',
                  'Jobs by Company',
                  'Jobs by Industry',
                  'Popular Jobs',
                ].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    className={`explore-tab${exploreTab === tab ? ' active' : ''}`}
                    onClick={() => setExploreTab(tab)}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="explore-links-grid">
                {(
                  {
                    'Jobs by Skills': [
                      'React Jobs', 'TypeScript Jobs', 'Node.js Jobs', 'Python Jobs', 'Java Jobs',
                      'SQL Jobs', 'AWS Jobs', 'Docker Jobs', 'Machine Learning Jobs', 'Data Science Jobs',
                      'C++ Jobs', '.NET Jobs', 'React Native Jobs', 'Digital Marketing Jobs', 'UI/UX Design Jobs',
                    ],
                    'Jobs by Designation': [
                      'Software Engineer Jobs', 'Frontend Developer Jobs', 'Backend Developer Jobs', 'Full Stack Developer Jobs', 'Data Analyst Jobs',
                      'Product Manager Jobs', 'DevOps Engineer Jobs', 'QA Automation Engineer Jobs', 'Business Analyst Jobs', 'HR Executive Jobs',
                      'Sales Manager Jobs', 'Content Writer Jobs', 'Graphic Designer Jobs', 'Accountant Jobs', 'Operations Manager Jobs',
                    ],
                    'Jobs by City': [
                      'Jobs in Bengaluru', 'Jobs in Hyderabad', 'Jobs in Pune', 'Jobs in Mumbai', 'Jobs in Delhi NCR',
                      'Jobs in Chennai', 'Jobs in Gurugram', 'Jobs in Noida', 'Jobs in Kolkata', 'Jobs in Ahmedabad',
                      'Jobs in Jaipur', 'Jobs in Kochi', 'Jobs in Chandigarh', 'Jobs in Indore', 'Remote Jobs in India',
                    ],
                    'Jobs by Company': [
                      'TCS Digital Jobs', 'Flipkart Jobs', 'Swiggy Jobs', 'PhonePe Jobs', 'Zoho Jobs',
                      'Infosys Jobs', 'Wipro Jobs', 'Accenture Jobs', 'Amazon India Jobs', 'Microsoft India Jobs',
                      'Google India Jobs', 'Razorpay Jobs', 'Cred Jobs', 'Meesho Jobs', 'Zomato Jobs',
                    ],
                    'Jobs by Industry': [
                      'IT & Software Jobs', 'Fintech Jobs', 'E-Commerce Jobs', 'SaaS & Cloud Jobs', 'EdTech Jobs',
                      'Healthcare & BioTech Jobs', 'Banking & Finance Jobs', 'Consulting Jobs', 'Telecom Jobs', 'Media & Entertainment Jobs',
                      'Manufacturing Jobs', 'Logistics & Supply Chain Jobs', 'EV & Automotive Jobs', 'Cybersecurity Jobs', 'AI & Robotics Jobs',
                    ],
                    'Popular Jobs': [
                      'Accounting Jobs', 'Banking Jobs', 'Civil Engineering Jobs', 'C++ Jobs', 'Data Analysis Jobs',
                      'Typing Jobs', 'Data Analytics Jobs', 'Content Marketing Jobs', 'Digital Marketing Jobs', 'Java Jobs',
                      'Data Science Jobs', 'Python Jobs', 'React Native Jobs', 'Enterprise Sales Jobs', '.NET Jobs',
                    ],
                  }[exploreTab] || []
                ).map((item) => (
                  <button
                    key={item}
                    type="button"
                    className="explore-link-item"
                    onClick={() => showToast(`Browsing ${item}...`)}
                  >
                    <span className="explore-dot" />
                    {item}
                  </button>
                ))}
                <button
                  type="button"
                  className="explore-link-item explore-view-all"
                  onClick={() => navigate('/trending-jobs')}
                >
                  <span className="explore-dot explore-dot-teal" />
                  View All
                </button>
              </div>
            </>
          )}
        </section>
      </main>

      {/* SECTION 11: DARK FOOTER */}
      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-top-grid">
            <div>
              <button
                type="button"
                className="footer-accordion-btn"
                onClick={() => navigate('/trending-blogs')}
              >
                Trending Blogs <ChevronDown size={15} />
              </button>
              <button
                type="button"
                className="footer-accordion-btn"
                onClick={() => navigate('/trending-jobs')}
              >
                Trending Jobs <ChevronDown size={15} />
              </button>
            </div>

            <div>
              <h3 className="footer-col-title">Important Links</h3>
              <ul className="footer-col-links">
                {[
                  { label: 'Employer Home', to: '/company/login' },
                  { label: 'About Us', to: '/about-us' },
                  { label: 'Contact Us', to: '/contact-us' },
                  { label: 'Fraud Alert', to: '/fraud-alert' },
                ].map((link) => (
                  <li key={link.label}>
                    <button
                      type="button"
                      className="footer-link-btn"
                      onClick={() => navigate(link.to)}
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="footer-col-title">Job Seekers</h3>
              <ul className="footer-col-links">
                {[
                  { label: 'Register / Login', to: '/candidate/login' },
                  { label: 'Job Search', to: '/candidate/jobs' },
                  { label: 'Create Free Job Alert', to: '/job-alerts' },
                  { label: 'Career Solutions', to: '/career-solutions' },
                  { label: 'Skill Assessments', to: '/candidate/interviews' },
                ].map((link) => (
                  <li key={link.label}>
                    <button
                      type="button"
                      className="footer-link-btn"
                      onClick={() => navigate(link.to)}
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="footer-col-title">Resources</h3>
              <ul className="footer-col-links">
                {[
                  { label: 'Career Insights', to: '/career-insights' },
                  { label: 'Salary Guide', to: '/salary-guide' },
                  { label: 'Interview Prep', to: '/interview-prep' },
                  { label: 'FAQs', to: '/faqs' },
                ].map((link) => (
                  <li key={link.label}>
                    <button
                      type="button"
                      className="footer-link-btn"
                      onClick={() => navigate(link.to)}
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="footer-col-title">Employers</h3>
              <ul className="footer-col-links">
                {[
                  { label: 'Employer Login', to: '/company/login' },
                  { label: 'Recruiter India', to: '/recruiter-india' },
                  { label: 'Post a Job', to: '/company/jobs' },
                ].map((link) => (
                  <li key={link.label}>
                    <button
                      type="button"
                      className="footer-link-btn"
                      onClick={() => navigate(link.to)}
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="footer-mid-row">
            <div className="footer-app-box">
              <div>
                <div className="footer-app-title">Download JobNest App</div>
                <div className="footer-app-sub">
                  Get the latest job updates instantly on the JobNest App
                </div>
              </div>
              <button
                type="button"
                className="footer-get-app-btn"
                onClick={() => showToast('Opening JobNest App download...')}
              >
                Get App <ArrowUpRight size={15} />
              </button>
            </div>

            <div className="footer-ecosystem">
              <div className="footer-eco-header">
                <span className="footer-eco-line" />
                <span className="footer-eco-label">Our Partner Sites</span>
                <span className="footer-eco-line" />
              </div>
              <div className="footer-partners-viewport">
                <div className="footer-partners-track">
                  {[
                    { id: 'livemint', label: 'livemint', color: '#F58220', prefix: 'live', prefixColor: '#171B3A' },
                    { id: 'hindustan', label: 'हिन्दुस्तान', color: '#D32F2F', prefix: 'Live ', prefixColor: '#171B3A' },
                    { id: 'ottplay', label: 'OTTplay', color: '#6900C7', prefix: '▶ ', prefixColor: '#00C853' },
                    { id: 'fabplay', label: 'fab PLAY', color: '#E51937', prefix: '', prefixColor: '#171B3A' },
                    { id: 'ht', label: 'Hindustan Times', color: '#171B3A', prefix: 'HT ', prefixColor: '#0096D6' },
                    { id: 'livemint-2', label: 'livemint', color: '#F58220', prefix: 'live', prefixColor: '#171B3A' },
                    { id: 'hindustan-2', label: 'हिन्दुस्तान', color: '#D32F2F', prefix: 'Live ', prefixColor: '#171B3A' },
                    { id: 'ottplay-2', label: 'OTTplay', color: '#6900C7', prefix: '▶ ', prefixColor: '#00C853' },
                    { id: 'fabplay-2', label: 'fab PLAY', color: '#E51937', prefix: '', prefixColor: '#171B3A' },
                    { id: 'ht-2', label: 'Hindustan Times', color: '#171B3A', prefix: 'HT ', prefixColor: '#0096D6' },
                  ].map((partner) => (
                    <button
                      key={partner.id}
                      type="button"
                      className="footer-partner-card"
                      onClick={() => showToast(`Opening ${partner.prefix}${partner.label}...`)}
                    >
                      {partner.prefix && (
                        <span style={{ color: partner.prefixColor }}>{partner.prefix}</span>
                      )}
                      <span style={{ color: partner.color }}>{partner.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="footer-bottom-bar">
            <div className="footer-copy">
              <div className="nav-logo-icon" style={{ width: 22, height: 22, fontSize: 11 }}>
                J
              </div>
              <span>&copy; 2026 JobNest &bull; All Rights Reserved</span>
            </div>
            <div className="footer-legal-links">
              <button type="button" className="footer-link-btn" onClick={() => navigate('/legal/terms')}>T&amp;C</button>
              <span>|</span>
              <button type="button" className="footer-link-btn" onClick={() => navigate('/legal/privacy')}>Privacy Policy</button>
              <span>|</span>
              <button type="button" className="footer-link-btn" onClick={() => navigate('/legal/cookies')}>Cookie Policy</button>
              <span>|</span>
              <button type="button" className="footer-link-btn" onClick={() => navigate('/legal/report-job')}>Report Job Posting</button>
            </div>
          </div>
        </div>
      </footer>

      {toastMessage && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}
      <PopupAdModal />
    </div>
  );
}
