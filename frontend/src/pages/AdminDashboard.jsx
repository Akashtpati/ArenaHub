import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const API = 'http://localhost:8080/api';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [allUsers,    setAllUsers]    = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [myTeam,      setMyTeam]      = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState('');
  const [msg,         setMsg]         = useState('');

  // Tournament form state
  const [tName,    setTName]    = useState('');
  const [tGame,    setTGame]    = useState('');
  const [tRules,   setTRules]   = useState('');
  const [tPrize,   setTPrize]   = useState('');

  const authHeaders = { Authorization: `Bearer ${user?.token}` };

  const loadData = async () => {
    setLoading(true);
    try {
      const [uRes, tRes, myTRes] = await Promise.all([
        fetch(`${API}/users/all`,      { headers: authHeaders }).then(r => r.json()),
        fetch(`${API}/tournaments`,    { headers: authHeaders }).then(r => r.json()),
        fetch(`${API}/teams/my-team`,  { headers: authHeaders }).then(r => r.text())
      ]);
      setAllUsers(uRes);
      setTournaments(tRes);
      setMyTeam(myTRes === '"NO_TEAM"' || myTRes === 'NO_TEAM' ? 'NONE' : JSON.parse(myTRes));
    } catch (err) {
      setError('Failed to load portal data.');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user?.token) loadData();
  }, [user]);

  const createTournament = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      const res = await fetch(`${API}/tournaments`, {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: tName,
          gameTitle: tGame,
          description: tRules,
          prizePool: parseFloat(tPrize) || 0
        })
      });
      const data = await res.json();
      if (res.ok) {
        setMsg(`✅ Tournament "${tName}" created successfully!`);
        setTName(''); setTGame(''); setTRules(''); setTPrize('');
        loadData(); // Refresh list to show new tournament
      } else {
        setError('❌ Failed to create tournament: ' + (data.message || 'Error'));
      }
    } catch (err) {
      setError('❌ Connection error while creating tournament.');
    }
  };

  const generateSchedule = async (tournamentId) => {
    setMsg(''); 
    setError('');
    const res = await fetch(`${API}/tournaments/${tournamentId}/matches/generate`, {
      method: 'POST', headers: authHeaders
    });
    if (res.ok) {
      setMsg('✅ Bracket generated successfully!');
      loadData();
    } else {
      const txt = await res.text();
      setError(`❌ Scheduling failed: ${txt}`);
    }
  };

  const invitePlayer = async (username) => {
    setMsg('');
    if (myTeam === 'NONE') {
      setError('❌ You are not in a team. Join or create one first to invite others.');
      return;
    }
    const res = await fetch(`${API}/teams/${myTeam.id}/invite/${username}`, {
      method: 'POST', headers: authHeaders
    });
    if (res.ok) {
      setMsg(`✅ Invited ${username}!`);
      loadData();
    } else {
      const txt = await res.text();
      setMsg(`❌ ${txt}`);
    }
  };

  const removeMember = async (userId) => {
    if (myTeam === 'NONE') return;
    const res = await fetch(`${API}/teams/${myTeam.id}/members/${userId}`, {
      method: 'DELETE', headers: authHeaders
    });
    if (res.ok) {
      setMsg('✅ User removed from team.');
      loadData();
    }
  };

  const players  = allUsers.filter(u => u.role === 'ROLE_PLAYER');
  const managers = allUsers.filter(u => u.role === 'ROLE_MANAGER');
  const admins   = allUsers.filter(u => u.role === 'ROLE_ADMIN');

  const roleColor = { ROLE_PLAYER: '#7c3aed', ROLE_MANAGER: '#0891b2', ROLE_ADMIN: '#dc2626' };
  const roleBadge = (role) => ({
    display: 'inline-block', padding: '2px 10px', borderRadius: '999px',
    fontSize: '0.75rem', fontWeight: 600, background: roleColor[role] + '11',
    color: roleColor[role], border: `1px solid ${roleColor[role]}33`,
  });

  const UserCard = ({ u }) => {
    const inMyTeam = myTeam !== 'NONE' && myTeam?.members?.some(m => m.id === u.id);
    const isMe = u.username === user?.username;
    const isCaptainOfMyTeam = myTeam !== 'NONE' && myTeam?.captain?.id === u.id;

    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0.85rem 1rem', borderRadius: '8px',
        background: 'rgba(0, 0, 0,0.04)', marginBottom: '0.5rem',
        border: '1px solid rgba(0, 0, 0,0.06)'
      }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600 }}>{u.username} <span style={roleBadge(u.role)}>{u.role.replace('ROLE_', '')}</span>
            {inMyTeam && <span style={{ fontSize: '0.72rem', color: 'var(--primary)', marginLeft: '8px' }}>(Your Team)</span>}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{u.email}</div>
        </div>

        <div>
          {!isMe && (
            inMyTeam ? (
              <button 
                onClick={() => removeMember(u.id)}
                style={{ 
                  background: 'rgba(239,68,68,0.15)', color: '#f87171', 
                  border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', 
                  padding: '4px 12px', cursor: 'pointer', fontSize: '0.78rem' 
                }}>
                Remove {isCaptainOfMyTeam ? 'Leader' : ''}
              </button>
            ) : (
              myTeam !== 'NONE' && (
                <button 
                  onClick={() => invitePlayer(u.username)}
                  className="btn-primary"
                  style={{ padding: '4px 12px', fontSize: '0.78rem', boxShadow: 'none' }}>
                  + Invite
                </button>
              )
            )
          )}
          {!isMe && inMyTeam && isCaptainOfMyTeam && <span style={{ marginLeft: '6px' }}>👑</span>}
        </div>
      </div>
    );
  };

  return (
    <div style={{ marginTop: '2rem', paddingBottom: '4rem' }}>
      <div className="glass-panel" style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ marginBottom: '0.25rem' }}>Administrator Dashboard</h1>
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>Full platform overview — all registered users</p>
      </div>

      {(error || msg) && (
        <div style={{ 
          padding: '1rem', 
          background: error ? 'rgba(220,38,38,0.1)' : 'rgba(74,222,128,0.1)', 
          color: error ? '#f87171' : '#4ade80', 
          borderRadius: '8px', 
          border: `1px solid ${error ? 'rgba(220,38,38,0.3)' : 'rgba(74,222,128,0.3)'}`, 
          marginBottom: '1.5rem' 
        }}>
          {error || msg}
        </div>
      )}

      {loading ? (
        <div className="glass-panel" style={{ textAlign: 'center' }}>Loading portal…</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem' }}>
          
          {/* LEFT: Stats & Users */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
              {[
                { label: 'Players',  count: players.length,  color: '#7c3aed' },
                { label: 'Managers', count: managers.length, color: '#0891b2' },
                { label: 'Admins',   count: admins.length,   color: '#dc2626' },
              ].map(s => (
                <div key={s.label} className="glass-panel" style={{ textAlign: 'center', padding: '1rem' }}>
                  <p style={{ color: 'var(--text-muted)', margin: '0 0 0.5rem', fontSize: '0.8rem' }}>{s.label}</p>
                  <h2 style={{ color: s.color, margin: 0, fontSize: '1.8rem' }}>{s.count}</h2>
                </div>
              ))}
            </div>

            <div className="glass-panel">
              <h3 style={{ marginBottom: '1.25rem', borderBottom: '1px solid rgba(0, 0, 0,0.08)', paddingBottom: '0.75rem' }}>
                👥 All Registered Users ({allUsers.length})
              </h3>
              <div style={{ maxHeight: '400px', overflowY: 'auto', paddingRight: '0.5rem' }}>
                {allUsers.length === 0
                  ? <p style={{ color: 'var(--text-muted)' }}>No users found.</p>
                  : allUsers.map(u => <UserCard key={u.id} u={u} />)
                }
              </div>
            </div>

            {/* NEW: Tournament Roster Overview */}
            <div className="glass-panel">
              <h3 style={{ marginBottom: '1.25rem', borderBottom: '1px solid rgba(0, 0, 0,0.08)', paddingBottom: '0.75rem' }}>
                📊 Tournament Participation
              </h3>
              {tournaments.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>No tournaments created yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {tournaments.map(t => (
                    <div key={t.id} style={{
                      padding: '1rem', borderRadius: '10px',
                      background: 'rgba(0, 0, 0,0.03)',
                      border: '1px solid rgba(0, 0, 0,0.06)'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                        <div>
                          <span style={{ fontWeight: 700, color: 'var(--primary)', marginRight: '8px' }}>{t.name}</span>
                          <span style={{ fontSize: '0.75rem', background: 'rgba(0, 0, 0,0.1)', padding: '2px 8px', borderRadius: '4px' }}>
                            {t.gameTitle}
                          </span>
                        </div>
                        <button 
                          onClick={() => generateSchedule(t.id)}
                          style={{
                            background: 'rgba(139,92,246,0.15)', color: 'var(--primary)',
                            border: '1px solid rgba(139,92,246,0.2)', padding: '4px 12px',
                            borderRadius: '6px', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700
                          }}>
                          📅 Schedule Matches
                        </button>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        {t.participatingTeamNames && t.participatingTeamNames.length > 0 ? (
                          t.participatingTeamNames.map(name => (
                            <span key={name} style={{
                              fontSize: '0.7rem', background: 'rgba(139,92,246,0.15)',
                              color: 'var(--primary)', padding: '4px 10px', borderRadius: '999px',
                              border: '1px solid rgba(139,92,246,0.2)'
                            }}>
                              {name}
                            </span>
                          ))
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No teams joined yet</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Create Tournament */}
          <div style={{ alignSelf: 'start', position: 'sticky', top: '1rem' }}>
            <div className="glass-panel">
              <h3 style={{ marginBottom: '1.25rem', borderBottom: '1px solid rgba(0, 0, 0,0.08)', paddingBottom: '0.75rem' }}>
                🏆 Create Tournament
              </h3>
              <form onSubmit={createTournament}>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.4rem', color: 'var(--text-muted)' }}>Tournament Name</label>
                  <input 
                    className="input-field" 
                    placeholder="e.g. Pro League 2024" 
                    value={tName}
                    onChange={e => setTName(e.target.value)}
                    required 
                  />
                </div>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.4rem', color: 'var(--text-muted)' }}>Game Title</label>
                  <input 
                    className="input-field" 
                    placeholder="e.g. Valorant / CS2" 
                    value={tGame}
                    onChange={e => setTGame(e.target.value)}
                    required 
                  />
                </div>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.4rem', color: 'var(--text-muted)' }}>Rules & Description</label>
                  <textarea 
                    className="input-field" 
                    placeholder="Tournament rules..." 
                    style={{ minHeight: '100px', resize: 'vertical' }}
                    value={tRules}
                    onChange={e => setTRules(e.target.value)}
                    required 
                  />
                </div>
                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.4rem', color: 'var(--text-muted)' }}>Prize Pool ($)</label>
                  <input 
                    type="number"
                    className="input-field" 
                    placeholder="e.g. 5000" 
                    value={tPrize}
                    onChange={e => setTPrize(e.target.value)}
                    required 
                  />
                </div>
                <button className="btn-primary" type="submit" style={{ width: '100%' }}>
                  Launch Tournament
                </button>
              </form>
            </div>
          </div>

        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
