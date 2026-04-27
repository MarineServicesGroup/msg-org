'use client';

import { useState, useEffect, useCallback } from 'react';
import { Role, RoleStatus, AnalysisResult } from '@/lib/types';
import { DIVISION_ORDER } from '@/lib/data';

const STATUS: Record<RoleStatus, { label: string; dot: string; bg: string; text: string }> = {
  confirmed: { label: 'Confirmed', dot: '#27AE60', bg: '#f0faf4', text: '#1a7a45' },
  tbc:       { label: 'TBC',       dot: '#E67E22', bg: '#fff7ed', text: '#b45309' },
  tbd:       { label: 'Role open', dot: '#888780', bg: '#f5f5f4', text: '#57534e' },
  potential: { label: 'Potential', dot: '#2980B9', bg: '#eff6ff', text: '#1d4ed8' },
};

export default function OrgManager() {
  const [roles, setRoles] = useState<Role[] | null>(null);
  const [selId, setSelId] = useState('jason_ceo');
  const [view, setView] = useState<'roles' | 'analysis'>('roles');
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [newResp, setNewResp] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', title: '', division: 'Operations', status: 'tbd' as RoleStatus });
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const [editText, setEditText] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [suggesting, setSuggesting] = useState(false);

  useEffect(() => { boot(); }, []);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  }

  async function boot() {
    try {
      const res = await fetch('/api/roles');
      setRoles(await res.json());
    } catch {
      setRoles([]);
    }
    setLoading(false);
  }

  const persist = useCallback(async (next: Role[]) => {
    setRoles(next);
    setSaving(true);
    try {
      await fetch('/api/roles', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next) });
    } catch {
      showToast('Save failed — check your connection');
    } finally {
      setSaving(false);
    }
  }, []);

  const role = roles?.find(r => r.id === selId);

  function upd(field: keyof Role, val: unknown) {
    if (!roles) return;
    persist(roles.map(r => r.id === selId ? { ...r, [field]: val } : r));
  }

  function addR() {
    if (!newResp.trim() || !role) return;
    upd('responsibilities', [...(role.responsibilities || []), newResp.trim()]);
    setNewResp('');
  }

  function delR(i: number) {
    if (!role) return;
    upd('responsibilities', role.responsibilities.filter((_, j) => j !== i));
  }

  function saveEdit(i: number) {
    if (!editText.trim() || !role) return;
    const updated = [...role.responsibilities];
    updated[i] = editText.trim();
    upd('responsibilities', updated);
    setEditIdx(null);
  }

  function createRole() {
    if (!addForm.title.trim() || !roles) return;
    const nr: Role = {
      id: `r_${Date.now()}`, name: addForm.name || 'TBD', title: addForm.title,
      division: addForm.division, status: addForm.status, reportsTo: 'jason_ceo',
      color: '#888780', notes: '', responsibilities: [],
    };
    persist([...roles, nr]);
    setSelId(nr.id);
    setShowAdd(false);
    setAddForm({ name: '', title: '', division: 'Operations', status: 'tbd' });
  }

  async function analyse() {
    if (!roles) return;
    setAnalyzing(true);
    setView('analysis');
    try {
      const res = await fetch('/api/analyse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(roles),
      });
      const result: AnalysisResult = await res.json();
      setAnalysis(result);
    } catch {
      setAnalysis({ error: true } as AnalysisResult);
    }
    setAnalyzing(false);
  }

  async function suggestMore() {
    if (!role) return;
    setSuggesting(true);
    try {
      const res = await fetch('/api/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: role.title, existing: role.responsibilities }),
      });
      const { suggestions } = await res.json();
      if (suggestions?.length) {
        upd('responsibilities', [...(role.responsibilities || []), ...suggestions]);
        showToast(`Added ${suggestions.length} suggestions`);
      }
    } catch {
      showToast('Suggestion failed — try again');
    }
    setSuggesting(false);
  }

  async function copyPrompt(prompt: string) {
    await navigator.clipboard.writeText(prompt);
    showToast('Prompt copied — paste it into Claude');
  }

  if (loading) return (
    <div style={{ padding: '2rem', color: '#78716c', fontSize: 14 }}>
      Loading organisation data...
    </div>
  );

  if (!roles) return null;

  const allDivs = [
    ...DIVISION_ORDER,
    ...[...new Set(roles.map(r => r.division))].filter(d => !DIVISION_ORDER.includes(d)),
  ].filter(d => roles.some(r => r.division === d));

  const confirmedCount = roles.filter(r => r.status === 'confirmed').length;
  const openCount = roles.filter(r => r.status === 'tbd' || r.status === 'tbc' || r.status === 'potential').length;
  const totalResp = roles.reduce((acc, r) => acc + (r.responsibilities?.length || 0), 0);

  return (
    <div style={{ fontFamily: 'system-ui, -apple-system, sans-serif', minHeight: '100vh', background: '#fafaf9' }}>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: '#1c1917', color: '#fafaf9', padding: '10px 18px', borderRadius: 8, fontSize: 13, zIndex: 100, boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}>
          {toast}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid #e7e5e4', background: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, border: '1px solid #C49A2F', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 600, color: '#C49A2F' }}>MSG</div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 500, color: '#1c1917' }}>Marine Services Group</div>
            <div style={{ fontSize: 11, color: '#a8a29e' }}>
              {roles.length} roles · {confirmedCount} confirmed · {openCount} open · {totalResp} responsibilities mapped
              {saving && ' · saving...'}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <button onClick={() => setView('roles')} style={{ padding: '5px 12px', borderRadius: 6, border: `1px solid ${view === 'roles' ? '#3b82f6' : '#e7e5e4'}`, background: view === 'roles' ? '#eff6ff' : 'transparent', color: view === 'roles' ? '#1d4ed8' : '#78716c', fontSize: 12, cursor: 'pointer' }}>Roles</button>
          <button onClick={() => setView('analysis')} style={{ padding: '5px 12px', borderRadius: 6, border: `1px solid ${view === 'analysis' ? '#3b82f6' : '#e7e5e4'}`, background: view === 'analysis' ? '#eff6ff' : 'transparent', color: view === 'analysis' ? '#1d4ed8' : '#78716c', fontSize: 12, cursor: 'pointer' }}>Analysis{analysis && !analysis.error ? ' ✓' : ''}</button>
          <button onClick={analyse} disabled={analyzing} style={{ padding: '5px 14px', borderRadius: 6, border: 'none', background: '#C49A2F', color: '#07152A', fontSize: 12, fontWeight: 600, cursor: analyzing ? 'not-allowed' : 'pointer', opacity: analyzing ? 0.7 : 1 }}>{analyzing ? 'Analysing...' : 'Run analysis'}</button>
        </div>
      </div>

      {/* Roles view */}
      {view === 'roles' && (
        <div style={{ display: 'flex', alignItems: 'flex-start' }}>

          {/* Sidebar */}
          <div style={{ width: 220, borderRight: '1px solid #e7e5e4', flexShrink: 0, paddingBottom: 16, background: '#fff', minHeight: 'calc(100vh - 57px)' }}>
            {allDivs.map(div => (
              <div key={div}>
                <div style={{ padding: '10px 14px 3px', fontSize: 11, color: '#a8a29e', letterSpacing: '0.04em', textTransform: 'uppercase' }}>{div}</div>
                {roles.filter(r => r.division === div).map(r => {
                  const s = STATUS[r.status] || STATUS.tbd;
                  const sel = r.id === selId;
                  return (
                    <div key={r.id} onClick={() => setSelId(r.id)} style={{ padding: '7px 14px', cursor: 'pointer', background: sel ? '#f5f5f4' : 'transparent', borderLeft: `3px solid ${sel ? r.color : 'transparent'}` }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.dot, flexShrink: 0, display: 'inline-block' }} />
                        <span style={{ fontSize: 13, color: r.status === 'tbd' ? '#a8a29e' : '#1c1917', fontWeight: sel ? 500 : 400 }}>{r.name}</span>
                      </div>
                      <div style={{ fontSize: 11, color: '#a8a29e', paddingLeft: 13, marginTop: 1, lineHeight: 1.3 }}>{r.title}</div>
                    </div>
                  );
                })}
              </div>
            ))}
            <div style={{ padding: '10px 14px 0', borderTop: '1px solid #e7e5e4', marginTop: 10 }}>
              <button onClick={() => setShowAdd(!showAdd)} style={{ width: '100%', padding: '7px', borderRadius: 6, border: '1px dashed #d6d3d1', background: 'transparent', color: '#78716c', fontSize: 12, cursor: 'pointer' }}>+ Add role</button>
            </div>
            {showAdd && (
              <div style={{ padding: '10px 14px' }}>
                {([{ p: 'Role title *', k: 'title' }, { p: 'Person name', k: 'name' }, { p: 'Division', k: 'division' }] as { p: string; k: 'title' | 'name' | 'division' }[]).map(f => (
                  <input key={f.k} value={addForm[f.k]} onChange={e => setAddForm(p => ({ ...p, [f.k]: e.target.value }))} placeholder={f.p} style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: '1px solid #e7e5e4', background: '#fafaf9', color: '#1c1917', fontSize: 12, marginBottom: 6, display: 'block', boxSizing: 'border-box' }} />
                ))}
                <select value={addForm.status} onChange={e => setAddForm(p => ({ ...p, status: e.target.value as RoleStatus }))} style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: '1px solid #e7e5e4', background: '#fafaf9', color: '#1c1917', fontSize: 12, marginBottom: 8 }}>
                  {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button onClick={() => setShowAdd(false)} style={{ flex: 1, padding: '7px', borderRadius: 6, border: '1px solid #e7e5e4', background: 'transparent', color: '#78716c', fontSize: 12, cursor: 'pointer' }}>Cancel</button>
                  <button onClick={createRole} style={{ flex: 1, padding: '7px', borderRadius: 6, border: 'none', background: '#C49A2F', color: '#07152A', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Create</button>
                </div>
              </div>
            )}
          </div>

          {/* Detail panel */}
          <div style={{ flex: 1, padding: '20px 24px', minWidth: 0 }}>
            {role ? (
              <>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <div style={{ width: 4, background: role.color, borderRadius: 2, alignSelf: 'stretch', flexShrink: 0, minHeight: 44 }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 11, color: '#a8a29e', marginBottom: 2 }}>{role.division}</div>
                      <div style={{ fontSize: 18, fontWeight: 500, color: '#1c1917' }}>{role.title}</div>
                      <input value={role.name} onChange={e => upd('name', e.target.value)} style={{ fontSize: 13, color: '#78716c', background: 'transparent', border: 'none', padding: 0, marginTop: 2, width: '100%', outline: 'none' }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0, marginLeft: 12 }}>
                    <select value={role.status} onChange={e => upd('status', e.target.value)} style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #e7e5e4', background: STATUS[role.status]?.bg || '#f5f5f4', color: STATUS[role.status]?.text || '#57534e', fontSize: 11, cursor: 'pointer' }}>
                      {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                    </select>
                    <button onClick={suggestMore} disabled={suggesting} style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #e7e5e4', background: 'transparent', color: '#78716c', fontSize: 11, cursor: suggesting ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap', opacity: suggesting ? 0.6 : 1 }}>
                      {suggesting ? 'Suggesting...' : 'Suggest more ↗'}
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, marginBottom: 14 }}>
                  {[
                    { l: 'Responsibilities', v: role.responsibilities?.length || 0 },
                    { l: 'Reports to', v: roles.find(r => r.id === role.reportsTo)?.name || 'Direct to CEO' },
                    { l: 'Status', v: STATUS[role.status]?.label || role.status },
                  ].map(s => (
                    <div key={s.l} style={{ background: '#f5f5f4', borderRadius: 6, padding: '8px 12px' }}>
                      <div style={{ fontSize: 11, color: '#a8a29e', marginBottom: 3 }}>{s.l}</div>
                      <div style={{ fontSize: 13, fontWeight: 500, color: '#1c1917' }}>{s.v}</div>
                    </div>
                  ))}
                </div>

                <div style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: 11, color: '#a8a29e', marginBottom: 5 }}>Strategic notes</div>
                  <textarea value={role.notes || ''} onChange={e => upd('notes', e.target.value)} placeholder="Add strategic notes for this role..." rows={2} style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #e7e5e4', background: '#fafaf9', color: '#1c1917', fontSize: 12, resize: 'vertical', lineHeight: 1.5, boxSizing: 'border-box' }} />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div style={{ fontSize: 11, color: '#a8a29e' }}>Responsibilities & functions</div>
                    <div style={{ fontSize: 11, color: '#a8a29e' }}>{role.responsibilities?.length || 0} items</div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginBottom: 10 }}>
                    {(role.responsibilities || []).map((r, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '6px 10px', borderRadius: 6, border: '1px solid #e7e5e4', background: '#fff' }}>
                        <span style={{ width: 4, height: 4, borderRadius: '50%', background: role.color, marginTop: 7, flexShrink: 0, display: 'inline-block' }} />
                        {editIdx === i ? (
                          <div style={{ flex: 1 }}>
                            <input value={editText} onChange={e => setEditText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') saveEdit(i); if (e.key === 'Escape') setEditIdx(null); }} style={{ width: '100%', padding: '3px 6px', borderRadius: 4, border: '1px solid #3b82f6', background: '#fafaf9', color: '#1c1917', fontSize: 12, boxSizing: 'border-box' }} autoFocus />
                            <div style={{ display: 'flex', gap: 6, marginTop: 5 }}>
                              <button onClick={() => saveEdit(i)} style={{ padding: '2px 8px', borderRadius: 4, border: 'none', background: '#C49A2F', color: '#07152A', fontSize: 11, cursor: 'pointer' }}>Save</button>
                              <button onClick={() => setEditIdx(null)} style={{ padding: '2px 8px', borderRadius: 4, border: '1px solid #e7e5e4', background: 'transparent', color: '#78716c', fontSize: 11, cursor: 'pointer' }}>Cancel</button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <span style={{ flex: 1, fontSize: 12, color: '#1c1917', lineHeight: 1.5 }}>{r}</span>
                            <div style={{ display: 'flex', gap: 3, flexShrink: 0 }}>
                              <button onClick={() => { setEditIdx(i); setEditText(r); }} style={{ padding: '1px 6px', borderRadius: 4, border: '1px solid #e7e5e4', background: 'transparent', color: '#a8a29e', fontSize: 11, cursor: 'pointer' }}>Edit</button>
                              <button onClick={() => delR(i)} style={{ padding: '1px 6px', borderRadius: 4, border: '1px solid #fca5a5', background: 'transparent', color: '#ef4444', fontSize: 11, cursor: 'pointer' }}>×</button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input value={newResp} onChange={e => setNewResp(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addR(); }} placeholder="Add a responsibility or function... (Enter to add)" style={{ flex: 1, padding: '8px 10px', borderRadius: 6, border: '1px solid #e7e5e4', background: '#fafaf9', color: '#1c1917', fontSize: 12 }} />
                    <button onClick={addR} style={{ padding: '8px 14px', borderRadius: 6, border: 'none', background: '#C49A2F', color: '#07152A', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Add</button>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ color: '#a8a29e', fontSize: 13, padding: '2rem 0' }}>Select a role to view and edit details.</div>
            )}
          </div>
        </div>
      )}

      {/* Analysis view */}
      {view === 'analysis' && (
        <div style={{ padding: '20px 24px', maxWidth: 700 }}>
          {analyzing && (
            <div style={{ padding: '40px 0', textAlign: 'center' }}>
              <div style={{ fontSize: 13, color: '#78716c', marginBottom: 6 }}>Analysing {roles.length} roles across the organisation...</div>
              <div style={{ fontSize: 12, color: '#a8a29e' }}>Checking coverage, duplications, and gaps</div>
            </div>
          )}
          {!analysis && !analyzing && (
            <div style={{ padding: '40px 0', textAlign: 'center' }}>
              <div style={{ fontSize: 13, color: '#78716c', marginBottom: 16 }}>Run an AI-powered analysis to check function coverage, responsibility overlaps, structural gaps, and get prioritised recommendations.</div>
              <button onClick={analyse} style={{ padding: '9px 20px', borderRadius: 6, border: 'none', background: '#C49A2F', color: '#07152A', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Run analysis now</button>
            </div>
          )}
          {analysis && !analyzing && !analysis.error && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ background: '#fff', border: '1px solid #e7e5e4', borderRadius: 10, padding: '14px 20px', textAlign: 'center', minWidth: 88, flexShrink: 0 }}>
                  <div style={{ fontSize: 36, fontWeight: 500, color: (analysis.score || 0) >= 70 ? '#16a34a' : (analysis.score || 0) >= 50 ? '#d97706' : '#dc2626' }}>{Math.round(analysis.score || 0)}</div>
                  <div style={{ fontSize: 11, color: '#a8a29e' }}>Org health</div>
                </div>
                <div style={{ background: '#fff', border: '1px solid #e7e5e4', borderRadius: 10, padding: '14px 16px', flex: 1 }}>
                  <div style={{ fontSize: 11, color: '#a8a29e', marginBottom: 5 }}>Summary</div>
                  <div style={{ fontSize: 13, color: '#57534e', lineHeight: 1.6 }}>{analysis.summary}</div>
                  <div style={{ fontSize: 11, color: '#a8a29e', marginTop: 8 }}>{analysis.at ? new Date(analysis.at).toLocaleString() : ''}</div>
                </div>
              </div>

              {(analysis.coverage?.length || 0) > 0 && (
                <div style={{ background: '#fff', border: '1px solid #e7e5e4', borderRadius: 10, padding: '14px 16px' }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: '#1c1917', marginBottom: 10 }}>Function coverage</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    {analysis.coverage.map((c, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '5px 8px', borderRadius: 6, background: '#fafaf9' }}>
                        <span style={{ width: 7, height: 7, borderRadius: '50%', flexShrink: 0, background: c.status === 'covered' ? '#16a34a' : c.status === 'partial' ? '#d97706' : '#dc2626' }} />
                        <span style={{ flex: 1, fontSize: 12, color: '#1c1917' }}>{c.domain}</span>
                        <span style={{ fontSize: 11, color: '#a8a29e' }}>{c.who || ''}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 14, marginTop: 10 }}>
                    {([['covered', '#16a34a'], ['partial', '#d97706'], ['gap', '#dc2626']] as [string, string][]).map(([s, c]) => (
                      <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: c }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: c, display: 'inline-block' }} />{s}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(analysis.gaps?.length || 0) > 0 && (
                <div style={{ background: '#fff', border: '1px solid #e7e5e4', borderRadius: 10, padding: '14px 16px' }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: '#1c1917', marginBottom: 10 }}>Identified gaps</div>
                  {analysis.gaps.map((g, i) => {
                    const c = { critical: '#dc2626', high: '#d97706', medium: '#2563eb', low: '#a8a29e' }[g.priority] || '#78716c';
                    const bg = { critical: '#fef2f2', high: '#fff7ed', medium: '#eff6ff', low: '#fafaf9' }[g.priority] || '#fafaf9';
                    return (
                      <div key={i} style={{ marginBottom: 8, padding: '9px 12px', borderRadius: 6, border: '1px solid #e7e5e4', borderLeft: `3px solid ${c}` }}>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 3 }}>
                          <span style={{ fontSize: 11, padding: '1px 6px', borderRadius: 20, background: bg, color: c }}>{g.priority}</span>
                          <span style={{ fontSize: 12, fontWeight: 500, color: '#1c1917' }}>{g.area}</span>
                        </div>
                        <div style={{ fontSize: 11, color: '#78716c', marginBottom: g.fix ? 3 : 0 }}>{g.detail}</div>
                        {g.fix && <div style={{ fontSize: 11, color: '#2563eb' }}>→ {g.fix}</div>}
                      </div>
                    );
                  })}
                </div>
              )}

              {(analysis.overlaps?.length || 0) > 0 && (
                <div style={{ background: '#fff', border: '1px solid #e7e5e4', borderRadius: 10, padding: '14px 16px' }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: '#1c1917', marginBottom: 10 }}>Responsibility overlaps</div>
                  {analysis.overlaps.map((o, i) => (
                    <div key={i} style={{ marginBottom: 8, padding: '9px 12px', borderRadius: 6, border: '1px solid #e7e5e4', borderLeft: '3px solid #d97706' }}>
                      <div style={{ fontSize: 12, fontWeight: 500, color: '#1c1917', marginBottom: 3 }}>{o.area}</div>
                      <div style={{ fontSize: 11, color: '#d97706', marginBottom: 3 }}>Affects: {Array.isArray(o.roles) ? o.roles.join(', ') : String(o.roles || '')}</div>
                      {o.fix && <div style={{ fontSize: 11, color: '#2563eb' }}>→ {o.fix}</div>}
                    </div>
                  ))}
                </div>
              )}

              {(analysis.risks?.length || 0) > 0 && (
                <div style={{ background: '#fff', border: '1px solid #e7e5e4', borderRadius: 10, padding: '14px 16px' }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: '#1c1917', marginBottom: 10 }}>Operational risks</div>
                  {analysis.risks.map((r, i) => {
                    const c = { high: '#dc2626', medium: '#d97706', low: '#a8a29e' }[r.level] || '#78716c';
                    return (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 8px', borderRadius: 6, background: '#fafaf9', marginBottom: 4 }}>
                        <span style={{ fontSize: 12, color: '#1c1917' }}>{r.risk}</span>
                        <span style={{ fontSize: 11, color: c, flexShrink: 0, marginLeft: 10 }}>{r.level}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {(analysis.actions?.length || 0) > 0 && (
                <div style={{ background: '#fff', border: '1px solid #e7e5e4', borderRadius: 10, padding: '14px 16px' }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: '#1c1917', marginBottom: 10 }}>Recommended actions</div>
                  {analysis.actions.map((a, i) => {
                    const c = { immediate: '#dc2626', 'near-term': '#d97706', future: '#16a34a' }[a.when] || '#78716c';
                    const bg = { immediate: '#fef2f2', 'near-term': '#fff7ed', future: '#f0fdf4' }[a.when] || '#fafaf9';
                    return (
                      <div key={i} style={{ display: 'flex', gap: 10, padding: '7px 8px', borderRadius: 6, background: '#fafaf9', marginBottom: 4, alignItems: 'flex-start' }}>
                        <span style={{ fontSize: 11, padding: '1px 6px', borderRadius: 20, background: bg, color: c, flexShrink: 0, marginTop: 1 }}>{a.when}</span>
                        <span style={{ fontSize: 12, color: '#57534e', lineHeight: 1.5 }}>{a.what}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button onClick={analyse} style={{ padding: '7px 14px', borderRadius: 6, border: '1px solid #e7e5e4', background: 'transparent', color: '#78716c', fontSize: 12, cursor: 'pointer' }}>Re-run analysis</button>
                <button onClick={() => copyPrompt(`Based on the MSG org structure, draft a prioritised 6-month hiring plan with suggested job titles, reporting lines, and key requirements for each open role. Roles: ${JSON.stringify(roles.map(r => ({ title: r.title, status: r.status, division: r.division })))}`)} style={{ padding: '7px 14px', borderRadius: 6, border: '1px solid #bfdbfe', background: 'transparent', color: '#2563eb', fontSize: 12, cursor: 'pointer' }}>Copy hiring plan prompt ↗</button>
                <button onClick={() => copyPrompt(`Write a detailed job description for the People and Culture Manager role at Marine Services Group based on these responsibilities: ${JSON.stringify(roles.find(r => r.id === 'pc_mgr')?.responsibilities)}`)} style={{ padding: '7px 14px', borderRadius: 6, border: '1px solid #bfdbfe', background: 'transparent', color: '#2563eb', fontSize: 12, cursor: 'pointer' }}>Copy P&C JD prompt ↗</button>
              </div>
            </div>
          )}
          {analysis?.error && (
            <div style={{ padding: '12px 16px', borderRadius: 6, background: '#fef2f2', color: '#dc2626', fontSize: 13 }}>Analysis failed. Please try again.</div>
          )}
        </div>
      )}
    </div>
  );
}
