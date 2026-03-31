import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

const API = 'http://localhost:8080/api';

const Teams = () => {
  const { user } = useAuth();
  const headers      = { 'Content-Type': 'application/json', Authorization: `Bearer ${user?.token}` };
  const authHeaders  = { Authorization: `Bearer ${user?.token}` };

  const [myTeam,     setMyTeam]     = useState(null);    // null = not loaded, 'NONE' = no team
  const [allTeams,   setAllTeams]   = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');

  const [newTeamName,  setNewTeamName]  = useState('');
  const [inviteInput,  setInviteInput]  = useState('');
  const [inviteMsg,    setInviteMsg]    = useState('');
  const [createMsg,    setCreateMsg]    = useState('');

  // ── fetch data ────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [myRes, allRes] = await Promise.all([
        fetch(`${API}/teams/my-team`, { headers: authHeaders }),
        fetch(`${API}/teams`,         { headers: authHeaders }),
      ]);
      const myData  = await myRes.text();
      const allData = await allRes.json();

      setMyTeam(myData === '"NO_TEAM"' || myData === 'NO_TEAM' ? 'NONE'
                : JSON.parse(myData));
      setAllTeams(allData);
    } catch (e) {
      setError('Failed to load team data.');
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  // ── create team ───────────────────────────────────────────────────────────
  const createTeam = async (e) => {
    e.preventDefault();
    setCreateMsg('');
    const res = await fetch(`${API}/teams`, {
      method: 'POST', headers,
      body: JSON.stringify({ name: newTeamName }),
    });
    const text = await res.text();
    if (res.ok) {
      setCreateMsg('✅ Team created!');
      setNewTeamName('');
      load();
    } else {
      setCreateMsg('❌ ' + text);
    }
  };

  // ── invite member ─────────────────────────────────────────────────────────
  const inviteMember = async (e) => {
    e.preventDefault();
    if (myTeam === 'NONE' || !myTeam) return;
    setInviteMsg('');
    const res = await fetch(`${API}/teams/${myTeam.id}/invite/${inviteInput}`, {
      method: 'POST', headers: authHeaders,
    });
    const text = await res.text();
    if (res.ok) {
      setInviteMsg('✅ ' + inviteInput + ' added to the team!');
      setInviteInput('');
      load();
    } else {
      setInviteMsg('❌ ' + text);
    }
  };

  // ── remove member ─────────────────────────────────────────────────────────
  const removeMember = async (memberId) => {
    if (!myTeam || myTeam === 'NONE') return;
    await fetch(`${API}/teams/${myTeam.id}/members/${memberId}`, {
      method: 'DELETE', headers: authHeaders,
    });
    load();
  };

  // ── delete team ───────────────────────────────────────────────────────────
  const deleteTeam = async (teamId) => {
    if (!window.confirm('Delete this team? This cannot be undone.')) return;
    await fetch(`${API}/teams/${teamId}`, { method: 'DELETE', headers: authHeaders });
    load();
  };

  // ── join team ─────────────────────────────────────────────────────────────
  const joinTeam = async (teamId) => {
    setError('');
    const res = await fetch(`${API}/teams/${teamId}/join`, {
      method: 'POST', headers: authHeaders,
    });
    const text = await res.text();
    if (res.ok) {
      load();
    } else {
      setError('❌ ' + text);
    }
  };

  const isCaptain = myTeam && myTeam !== 'NONE'
    && myTeam.captain?.username === user?.username;

  const isManager = user?.roles?.includes('ROLE_MANAGER');
  const isAdmin   = user?.roles?.includes('ROLE_ADMIN');

  // ── styles ────────────────────────────────────────────────────────────────
  const card = {
    padding: '1.25rem', borderRadius: '10px',
    background: 'rgba(0, 0, 0,0.04)',
    border: '1px solid rgba(0, 0, 0,0.07)',
    marginBottom: '0.6rem',
  };
  const tag = (color) => ({
    display: 'inline-block', padding: '2px 10px',
    borderRadius: '999px', fontSize: '0.72rem', fontWeight: 600,
    background: color + '22', color, border: `1px solid ${color}44`,
    marginLeft: '8px',
  });
  const msgStyle = (txt) => ({
    marginTop: '0.6rem', fontSize: '0.85rem',
    color: txt?.startsWith('✅') ? '#4ade80' : '#f87171',
  });

  // ── render ────────────────────────────────────────────────────────────────
  return (
    <div style={{ marginTop: '2rem', paddingBottom: '4rem' }}>
      {/* Header */}
      <div className="glass-panel" style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ marginBottom: '0.25rem' }}>⚔️ Teams</h1>
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>
          Create a team, invite players, and manage your roster.
        </p>
      </div>

      {error && (
        <div style={{ padding: '1rem', background: 'rgba(220,38,38,0.1)', color: '#f87171',
                      borderRadius: '8px', border: '1px solid rgba(220,38,38,0.3)', marginBottom: '1.5rem' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="glass-panel" style={{ textAlign: 'center' }}>Loading…</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>

          {/* ── LEFT COLUMN ── */}
          <div>
            {/* My Team */}
            <div className="glass-panel" style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ marginBottom: '1rem', borderBottom: '1px solid rgba(0, 0, 0,0.08)', paddingBottom: '0.6rem' }}>
                🏅 My Team
              </h3>

              {myTeam === 'NONE' ? (
                <>
                  <p style={{ color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
                    You are not in a team yet. Create one below.
                  </p>
                  <form onSubmit={createTeam}>
                    <input
                      className="input-field"
                      placeholder="Team name…"
                      value={newTeamName}
                      onChange={e => setNewTeamName(e.target.value)}
                      required
                      style={{ marginBottom: '0.5rem' }}
                    />
                    <button className="btn-primary" type="submit" style={{ width: '100%' }}>
                      Create Team
                    </button>
                    {createMsg && <p style={msgStyle(createMsg)}>{createMsg}</p>}
                  </form>
                </>
              ) : (
                <>
                  <div style={{ marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '1.3rem', fontWeight: 800 }}>{myTeam.name}</span>
                    {isCaptain && <span style={tag('#f59e0b')}>Captain</span>}
                  </div>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: '1rem' }}>
                    {myTeam.members?.length || 0} member{myTeam.members?.length !== 1 ? 's' : ''}
                  </p>

                  {/* Roster */}
                  {myTeam.members?.map(m => (
                    <div key={m.id} style={{ ...card, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 600 }}>{m.username}
                          {myTeam.captain?.id === m.id && <span style={tag('#f59e0b')}>👑</span>}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{m.email}</div>
                      </div>
                      {(isCaptain || isManager || isAdmin) && myTeam.captain?.id !== m.id && (
                        <button
                          onClick={() => removeMember(m.id)}
                          style={{ background: 'rgba(239,68,68,0.15)', color: '#f87171',
                                   border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px',
                                   padding: '4px 12px', cursor: 'pointer', fontSize: '0.8rem' }}>
                          Remove
                        </button>
                      )}
                    </div>
                  ))}

                  {/* Invite */}
                  {(isCaptain || isManager || isAdmin) && (
                    <form onSubmit={inviteMember} style={{ marginTop: '1rem' }}>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <input
                          className="input-field"
                          placeholder="Invite by username…"
                          value={inviteInput}
                          onChange={e => setInviteInput(e.target.value)}
                          required
                          style={{ marginBottom: 0, flex: 1 }}
                        />
                        <button className="btn-primary" type="submit"
                          style={{ whiteSpace: 'nowrap', padding: '0 1.2rem' }}>
                          + Invite
                        </button>
                      </div>
                      {inviteMsg && <p style={msgStyle(inviteMsg)}>{inviteMsg}</p>}
                    </form>
                  )}

                  {/* Delete team */}
                  {(isCaptain || isAdmin) && (
                    <button
                      onClick={() => deleteTeam(myTeam.id)}
                      style={{ marginTop: '1.25rem', width: '100%',
                               background: 'rgba(239,68,68,0.1)', color: '#f87171',
                               border: '1px solid rgba(239,68,68,0.3)', borderRadius: '8px',
                               padding: '10px', cursor: 'pointer', fontWeight: 600 }}>
                      🗑 Disband Team
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* ── RIGHT COLUMN — All Teams ── */}
          <div className="glass-panel" style={{ alignSelf: 'start' }}>
            <h3 style={{ marginBottom: '1rem', borderBottom: '1px solid rgba(0, 0, 0,0.08)', paddingBottom: '0.6rem' }}>
              🌐 All Teams ({allTeams.length})
            </h3>

            {allTeams.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No teams have been created yet.</p>
            ) : (
              allTeams.map(t => (
                <div key={t.id} style={card}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{t.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        Captain: <strong>{t.captain?.username || '—'}</strong>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {t.members?.length || 0} member{t.members?.length !== 1 ? 's' : ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {(!myTeam || myTeam === 'NONE') && (
                        <button
                          onClick={() => joinTeam(t.id)}
                          className="btn-primary"
                          style={{ padding: '6px 14px', fontSize: '0.8rem', boxShadow: 'none' }}>
                          Join Team
                        </button>
                      )}
                      {isAdmin && (
                        <button
                          onClick={() => deleteTeam(t.id)}
                          style={{ background: 'rgba(239,68,68,0.12)', color: '#f87171',
                                   border: '1px solid rgba(239,68,68,0.25)', borderRadius: '6px',
                                   padding: '4px 12px', cursor: 'pointer', fontSize: '0.78rem' }}>
                          Delete
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Members pill list */}
                  {t.members?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '0.7rem' }}>
                      {t.members.map(m => (
                        <span key={m.id} style={{
                          padding: '3px 10px', borderRadius: '999px',
                          background: 'rgba(139,92,246,0.15)',
                          border: '1px solid rgba(139,92,246,0.3)',
                          fontSize: '0.75rem', fontWeight: 500
                        }}>
                          {m.username}
                          {t.captain?.id === m.id ? ' 👑' : ''}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Teams;
