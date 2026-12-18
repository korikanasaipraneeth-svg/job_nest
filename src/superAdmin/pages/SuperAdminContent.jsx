import { useEffect, useState } from 'react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export default function SuperAdminContent() {
  const { apiFetch } = useSuperAdminAuth();
  const [content, setContent] = useState([]);
  const [title, setTitle] = useState('');

  const load = () => {
    apiFetch('/api/super-admin/content').then((d) => setContent(d.content || []));
  };

  useEffect(() => {
    load();
  }, [apiFetch]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    await apiFetch('/api/super-admin/content', { method: 'POST', body: JSON.stringify({ type: 'Announcement', title }) });
    setTitle('');
    load();
  };

  return (
    <div className="cp-card">
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Website &amp; Content Management</h1>
      <form onSubmit={handleAdd} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input className="cp-input" placeholder="New banner or announcement title..." value={title} onChange={(e) => setTitle(e.target.value)} />
        <button type="submit" className="cp-btn cp-btn-primary">Publish</button>
      </form>
      {content.map((c) => (
        <div key={c.id} style={{ padding: 10, borderBottom: '1px solid var(--cp-border)', display: 'flex', justifyContent: 'space-between' }}>
          <span><strong>{c.type}:</strong> {c.title}</span>
          <span className="cp-badge cp-badge-success">{c.status}</span>
        </div>
      ))}
    </div>
  );
}
