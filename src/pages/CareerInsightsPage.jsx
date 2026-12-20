import { useState } from 'react';
import { TrendingUp, Cpu, Cloud, Layers, BarChart3 } from 'lucide-react';
import PublicPageLayout from '../components/PublicPageLayout';

const INSIGHTS = [
  {
    category: 'Engineering',
    icon: Cpu,
    title: 'Applied AI & Full-Stack Engineering Lead 2026–2027 Demand',
    metric: '+42% YoY Openings',
    summary: 'Companies across Bengaluru, Hyderabad, and Pune are prioritizing engineers who can ship production React/Node.js applications integrated with LLM workflows.',
    tags: ['React 19', 'Node.js', 'TypeScript', 'Applied AI'],
  },
  {
    category: 'Cloud & DevOps',
    icon: Cloud,
    title: 'Platform Engineering & Kubernetes Adoption Surges',
    metric: '+35% YoY Openings',
    summary: 'Mid-to-senior cloud engineers skilled in Terraform, Docker, Kubernetes, and observability pipelines command top-quartile compensation.',
    tags: ['AWS / GCP', 'Kubernetes', 'Terraform', 'CI/CD'],
  },
  {
    category: 'Hiring Trends',
    icon: BarChart3,
    title: 'Skill-First Hiring Replaces Resume Keyword Stuffing',
    metric: '68% of Recruiters',
    summary: 'Over two-thirds of hiring managers on JobNest now shortlist candidates based on verified coding assessments and live GitHub projects.',
    tags: ['Proctored Tests', 'GitHub', 'System Design'],
  },
  {
    category: 'Product & Data',
    icon: Layers,
    title: 'Data Engineering & Product Analytics Become Core Functions',
    metric: '+29% YoY Openings',
    summary: 'Organizations are investing heavily in real-time data pipelines, SQL mastery, and experimentation-driven product managers.',
    tags: ['SQL', 'Python', 'dbt', 'Product Analytics'],
  },
];

export default function CareerInsightsPage() {
  const [filter, setFilter] = useState('All');
  const categories = ['All', 'Engineering', 'Cloud & DevOps', 'Hiring Trends', 'Product & Data'];

  const visible = filter === 'All' ? INSIGHTS : INSIGHTS.filter((i) => i.category === filter);

  return (
    <PublicPageLayout
      badge="Resources • Market Intelligence"
      title="Career Insights (2026–2027)"
      subtitle="Data-backed hiring trends, in-demand skills, and placement strategies across India's tech and product ecosystem."
      icon={TrendingUp}
    >
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            style={{
              padding: '8px 16px',
              borderRadius: 999,
              border: filter === cat ? '1px solid #4338CA' : '1px solid rgba(148,163,184,0.3)',
              background: filter === cat ? '#4338CA' : '#fff',
              color: filter === cat ? '#fff' : '#334155',
              fontWeight: 600,
              fontSize: 13.5,
              cursor: 'pointer',
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
        {visible.map((item) => {
          const Icon = item.icon;
          return (
            <article key={item.title} style={{ background: '#fff', borderRadius: 18, padding: 24, border: '1px solid rgba(148,163,184,0.22)', boxShadow: '0 6px 22px rgba(15,23,42,0.04)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700, color: '#4338CA', background: '#EEF2FF', padding: '4px 10px', borderRadius: 999 }}>
                  <Icon size={14} /> {item.category}
                </span>
                <span style={{ fontSize: 13, fontWeight: 800, color: '#16A34A' }}>{item.metric}</span>
              </div>
              <h2 style={{ margin: '0 0 10px', fontSize: 18, fontWeight: 800, color: '#0F172A', lineHeight: 1.35 }}>{item.title}</h2>
              <p style={{ margin: '0 0 16px', fontSize: 14, color: '#475569', lineHeight: 1.6 }}>{item.summary}</p>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {item.tags.map((tag) => (
                  <span key={tag} style={{ fontSize: 12, fontWeight: 600, color: '#334155', background: '#F1F5F9', padding: '4px 10px', borderRadius: 8 }}>
                    {tag}
                  </span>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </PublicPageLayout>
  );
}
