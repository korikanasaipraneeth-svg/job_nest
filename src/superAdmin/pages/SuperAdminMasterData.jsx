import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useSuperAdminAuth } from '../context/SuperAdminAuthContext';

export default function SuperAdminMasterData() {
  const { apiFetch } = useSuperAdminAuth();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ category: 'Skill', name: '' });

  const load = () => {
    apiFetch('/api/super-admin/master-data').then((d) => setItems(d.items || []));
  };

  useEffect(() => {
    load();
  }, [apiFetch]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    await apiFetch('/api/super-admin/master-data', { method: 'POST', body: JSON.stringify(form) });
    setForm({ ...form, name: '' });
    load();
  };

  return (
    <div className="cp-card">
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Master Data Management</h1>
      <form onSubmit={handleAdd} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <select className="cp-select" style={{ width: 160 }} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          <option value="Skill">Skill</option>
          <option value="Industry">Industry</option>
          <option value="Work Mode">Work Mode</option>
        </select>
        <input className="cp-input" placeholder="Value name..." value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <button type="submit" className="cp-btn cp-btn-primary"><Plus size={16} /> Add</button>
      </form>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {items.map((i) => (
          <span key={i.id} className="cp-badge cp-badge-neutral">{i.category}: {i.name}</span>
        ))}
      </div>
    </div>
  );
}
