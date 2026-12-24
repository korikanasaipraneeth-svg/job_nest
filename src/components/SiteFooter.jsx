import { useNavigate } from 'react-router-dom';
import { ChevronDown, Mail, Smartphone } from 'lucide-react';
import { ECOSYSTEM_PARTNERS } from '../utils/companyLogos';

const FOOTER_COLUMNS = [
  {
    title: 'Important Links',
    links: [
      { label: 'Employer Home', to: '/company/login' },
      { label: 'About Us', to: '/about-us' },
      { label: 'Contact Us', to: '/contact-us' },
      { label: 'Fraud Alert', to: '/fraud-alert' },
    ],
  },
  {
    title: 'Job Seekers',
    links: [
      { label: 'Register / Login', to: '/candidate/login' },
      { label: 'Job Search', to: '/jobs' },
      { label: 'Create Free Job Alert', to: '/job-alerts' },
      { label: 'Career Solutions', to: '/career-solutions' },
      { label: 'Skill Assessments', to: '/candidate/interviews' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Career Insights', to: '/career-insights' },
      { label: 'Salary Guide', to: '/salary-guide' },
      { label: 'Interview Prep', to: '/interview-prep' },
      { label: 'FAQs', to: '/faqs' },
    ],
  },
  {
    title: 'Employers',
    links: [
      { label: 'Employer Login', to: '/company/login' },
      { label: 'Recruiter India', to: '/recruiter-india' },
      { label: 'Post a Job', to: '/company/jobs' },
      { label: 'Hiring Plans', to: '/recruiter-india' },
    ],
  },
];

const SOCIAL_LINKS = [
  {
    name: 'LinkedIn',
    href: 'https://linkedin.com',
    svg: (
      <path
        d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"
        fill="currentColor"
      />
    ),
  },
  {
    name: 'X',
    href: 'https://x.com',
    svg: (
      <path
        d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
        fill="currentColor"
      />
    ),
  },
  {
    name: 'Instagram',
    href: 'https://instagram.com',
    svg: (
      <path
        d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0 3.675a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zm0 10.162a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm7.846-10.405a1.44 1.44 0 1 1-2.88 0 1.44 1.44 0 0 1 2.88 0z"
        fill="currentColor"
      />
    ),
  },
  {
    name: 'YouTube',
    href: 'https://youtube.com',
    svg: (
      <path
        d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"
        fill="currentColor"
      />
    ),
  },
];

export default function SiteFooter({ onGetApp, className = '' }) {
  const navigate = useNavigate();

  return (
    <footer className={`jn-site-footer ${className}`.trim()}>
      <style>{`
        .jn-site-footer {
          background: #1A132F;
          color: #E2E0EC;
          width: 100%;
          padding: 46px 24px 26px;
          box-sizing: border-box;
          margin-top: auto;
        }
        .jn-sf-inner {
          max-width: 1200px;
          margin: 0 auto;
        }
        .jn-sf-top-grid {
          display: grid;
          grid-template-columns: 1.15fr repeat(4, minmax(0, 1fr));
          gap: 28px;
          padding-bottom: 30px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }
        .jn-sf-accordion {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: none;
          border: none;
          border-bottom: 1px solid rgba(255, 255, 255, 0.09);
          color: #FFFFFF;
          font-size: 13.5px;
          font-weight: 700;
          padding: 10px 0;
          cursor: pointer;
          text-align: left;
        }
        .jn-sf-col-title {
          font-size: 13px;
          font-weight: 700;
          color: #FFFFFF;
          margin: 0 0 12px;
        }
        .jn-sf-col-links {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .jn-sf-link {
          background: none;
          border: none;
          padding: 0;
          color: #C7C4D8;
          font-size: 13px;
          cursor: pointer;
          text-align: left;
          transition: color 0.15s ease;
        }
        .jn-sf-link:hover {
          color: #FFFFFF;
        }
        .jn-sf-mid-row {
          display: grid;
          grid-template-columns: 320px minmax(0, 1fr);
          gap: 26px;
          align-items: center;
          padding: 24px 0;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }
        .jn-sf-app-box {
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.09);
          border-radius: 14px;
          padding: 14px 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .jn-sf-app-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          border: none;
          border-radius: 999px;
          background: #007C69;
          color: #FFFFFF;
          font-size: 12.5px;
          font-weight: 700;
          padding: 8px 14px;
          cursor: pointer;
          white-space: nowrap;
        }
        .jn-sf-eco-header {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 12px;
        }
        .jn-sf-eco-line {
          flex: 1;
          height: 1px;
          background: rgba(255, 255, 255, 0.14);
        }
        .jn-sf-eco-label {
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.04em;
          color: #FFFFFF;
          white-space: nowrap;
        }
        .jn-sf-viewport {
          width: 100%;
          overflow: hidden;
          -webkit-mask-image: linear-gradient(to right, transparent, #000 8%, #000 92%, transparent);
          mask-image: linear-gradient(to right, transparent, #000 8%, #000 92%, transparent);
        }
        @keyframes jn-sf-marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
        .jn-sf-track {
          display: flex;
          align-items: center;
          gap: 12px;
          width: max-content;
          animation: jn-sf-marquee 30s linear infinite;
        }
        .jn-sf-viewport:hover .jn-sf-track {
          animation-play-state: paused;
        }
        .jn-sf-partner-card {
          background: #FFFFFF;
          border-radius: 10px;
          padding: 8px 18px;
          min-width: 128px;
          height: 48px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .jn-sf-bottom {
          padding-top: 18px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 14px;
          font-size: 12.5px;
          color: #A9A6BE;
        }
        .jn-sf-socials {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .jn-sf-social-btn {
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.09);
          color: #FFFFFF;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          text-decoration: none;
          transition: background 0.15s ease;
        }
        .jn-sf-social-btn:hover {
          background: #6900C7;
        }
        .jn-sf-legal {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 16px;
        }
        @media (max-width: 960px) {
          .jn-sf-top-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .jn-sf-mid-row {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 600px) {
          .jn-site-footer {
            padding: 34px 16px 22px;
          }
          .jn-sf-top-grid {
            grid-template-columns: 1fr;
            gap: 20px;
          }
        }
      `}</style>

      <div className="jn-sf-inner">
        <div className="jn-sf-top-grid">
          <div>
            <button type="button" className="jn-sf-accordion" onClick={() => navigate('/trending-blogs')}>
              <span>Trending Blogs</span>
              <ChevronDown size={15} />
            </button>
            <button type="button" className="jn-sf-accordion" onClick={() => navigate('/trending-jobs')}>
              <span>Trending Jobs</span>
              <ChevronDown size={15} />
            </button>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, marginTop: 16, fontSize: 12.5, color: '#C7C4D8' }}>
              <Mail size={14} />
              <span>support@jobnest.in</span>
            </div>
          </div>

          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="jn-sf-col-title">{col.title}</h3>
              <ul className="jn-sf-col-links">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <button type="button" className="jn-sf-link" onClick={() => navigate(link.to)}>
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="jn-sf-mid-row">
          <div className="jn-sf-app-box">
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: '#FFFFFF', marginBottom: 2 }}>
                Get the JobNest App
              </div>
              <div style={{ fontSize: 12, color: '#A9A6BE' }}>
                Apply on the go, get instant alerts.
              </div>
            </div>
            <button
              type="button"
              className="jn-sf-app-btn"
              onClick={() => (onGetApp ? onGetApp() : navigate('/job-alerts'))}
            >
              <Smartphone size={14} /> Get App
            </button>
          </div>

          <div style={{ minWidth: 0 }}>
            <div className="jn-sf-eco-header">
              <span className="jn-sf-eco-line" />
              <span className="jn-sf-eco-label">Our Ecosystem</span>
              <span className="jn-sf-eco-line" />
            </div>
            <div className="jn-sf-viewport">
              <div className="jn-sf-track">
                {[...ECOSYSTEM_PARTNERS, ...ECOSYSTEM_PARTNERS.map((p) => ({ ...p, dup: true }))].map((p) => (
                  <div
                    key={p.dup ? `${p.name}-dup` : p.name}
                    className="jn-sf-partner-card"
                    title={p.name}
                  >
                    <img
                      src={p.logo}
                      alt={p.name}
                      style={{
                        height: p.height,
                        width: 'auto',
                        maxWidth: 108,
                        objectFit: 'contain',
                        borderRadius: p.rounded ? 6 : 0,
                        display: 'block',
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="jn-sf-bottom">
          <div>&copy; {new Date().getFullYear()} JobNest. All rights reserved.</div>
          <div className="jn-sf-socials">
            {SOCIAL_LINKS.map((s) => (
              <a
                key={s.name}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.name}
                className="jn-sf-social-btn"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                  {s.svg}
                </svg>
              </a>
            ))}
          </div>
          <div className="jn-sf-legal">
            <button type="button" className="jn-sf-link" onClick={() => navigate('/legal/privacy')}>
              Privacy Policy
            </button>
            <button type="button" className="jn-sf-link" onClick={() => navigate('/legal/terms')}>
              Terms of Use
            </button>
            <button type="button" className="jn-sf-link" onClick={() => navigate('/fraud-alert')}>
              Fraud Alert
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
