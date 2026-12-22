import { useParams, Link } from 'react-router-dom';
import { FileText, ShieldCheck, Cookie, Flag } from 'lucide-react';
import PublicPageLayout from '../components/PublicPageLayout';

const LEGAL_DOCS = {
  terms: {
    title: 'Terms & Conditions',
    badge: 'Legal • Platform Terms',
    icon: FileText,
    subtitle: 'Terms governing candidate, employer, and administrator use of JobNest.',
    sections: [
      {
        heading: '1. Account Responsibilities',
        body: 'Users must provide accurate information, keep login credentials confidential, and comply with all applicable employment and data laws.',
      },
      {
        heading: '2. Job Postings & Recruitment Conduct',
        body: 'Employers may only post genuine, authorized openings. Charging candidates application, training, or placement fees is strictly prohibited.',
      },
      {
        heading: '3. Platform Availability',
        body: 'We strive for continuous availability but may perform scheduled maintenance or security updates to protect user accounts and data.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    badge: 'Legal • Data Protection',
    icon: ShieldCheck,
    subtitle: 'How JobNest collects, protects, and uses your personal and career data.',
    sections: [
      {
        heading: '1. Information We Collect',
        body: 'We store account credentials (salted scrypt hashes), profile details, resumes, job applications, and proctoring consent records where applicable.',
      },
      {
        heading: '2. How Your Data Is Used',
        body: 'Your data powers job matching, application tracking, recruiter communication, and platform security. We never sell personal data to third parties.',
      },
      {
        heading: '3. Your Controls',
        body: 'You can update profile visibility, notification preferences, or request account assistance anytime from Account & Support.',
      },
    ],
  },
  cookies: {
    title: 'Cookie Policy',
    badge: 'Legal • Cookies & Storage',
    icon: Cookie,
    subtitle: 'How JobNest uses browser storage and essential session cookies.',
    sections: [
      {
        heading: '1. Essential Storage',
        body: 'JobNest uses localStorage/sessionStorage strictly to maintain authenticated sessions, UI theme preferences, and dismissed popup state.',
      },
      {
        heading: '2. Managing Preferences',
        body: 'You can clear stored session tokens anytime by signing out or clearing site data in your browser settings.',
      },
    ],
  },
  'report-job': {
    title: 'Report a Suspicious Job Posting',
    badge: 'Trust & Safety',
    icon: Flag,
    subtitle: 'Help keep JobNest safe by reporting fraudulent or misleading job listings.',
    sections: [
      {
        heading: 'Common Warning Signs',
        body: 'Requests for registration fees, OTPs, bank details, or off-platform payments are strong indicators of recruitment fraud.',
      },
      {
        heading: 'How to Report',
        body: 'Submit the job title, company name, and any evidence through our Fraud Alert page so our Trust & Safety team can investigate promptly.',
      },
    ],
  },
};

export default function LegalPage() {
  const { doc } = useParams();
  const content = LEGAL_DOCS[doc] || LEGAL_DOCS.terms;

  return (
    <PublicPageLayout
      badge={content.badge}
      title={content.title}
      subtitle={content.subtitle}
      icon={content.icon}
    >
      <div className="jn-public-card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {content.sections.map((section) => (
          <section key={section.heading}>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--jn-navy)', marginBottom: 8 }}>
              {section.heading}
            </h2>
            <p style={{ fontSize: 14.5, lineHeight: 1.7, color: 'var(--jn-muted)' }}>
              {section.body}
            </p>
          </section>
        ))}

        {doc === 'report-job' && (
          <div style={{ paddingTop: 8 }}>
            <Link
              to="/fraud-alert"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                background: 'var(--jn-purple)',
                color: '#FFFFFF',
                padding: '10px 20px',
                borderRadius: 999,
                fontWeight: 600,
                fontSize: 14,
              }}
            >
              Open Fraud Report Form →
            </Link>
          </div>
        )}

        <div style={{ borderTop: '1px solid var(--jn-border)', paddingTop: 14, fontSize: 12.5, color: 'var(--jn-muted)' }}>
          Last updated: December 2026 • Questions? Visit <Link to="/contact-us" style={{ color: 'var(--jn-purple)', fontWeight: 600 }}>Contact Us</Link>.
        </div>
      </div>
    </PublicPageLayout>
  );
}
