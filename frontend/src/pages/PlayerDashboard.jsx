import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const API = 'http://localhost:8080/api';

const PlayerDashboard = () => {
  const { user } = useAuth();
  const [players,  setPlayers]  = useState([]);
  const [myTeam,   setMyTeam]   = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [msg,      setMsg]      = useState('');

  const authHeaders = { Authorization: `Bearer ${user?.token}` };

  const loadData = async () => {
    setLoading(true);
    try {
      const [pRes, tRes] = await Promise.all([
        fetch(`${API}/users/players`, { headers: authHeaders }),
        fetch(`${API}/teams/my-team`, { headers: authHeaders })
      ]);
      const pData = await pRes.json();
      const tData = await tRes.text();
      
      setPlayers(pData);
      setMyTeam(tData === '"NO_TEAM"' || tData === 'NO_TEAM' ? 'NONE' : JSON.parse(tData));
    } catch (err) {
      setError('Failed to load data.');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user?.token) loadData();
  }, [user]);

  const invitePlayer = async (username) => {
    setMsg('');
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

  const removePlayer = async (userId) => {
    const res = await fetch(`${API}/teams/${myTeam.id}/members/${userId}`, {
      method: 'DELETE', headers: authHeaders
    });
    if (res.ok) loadData();
  };

  const isCaptain = myTeam && myTeam !== 'NONE' && myTeam.captain?.username === user?.username;

  return (
    <div style={{ marginTop: '2rem' }}>
      <div className="glass-panel" style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ marginBottom: '0.25rem' }}>Player Hub</h1>
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>
          Welcome back, <strong style={{ color: 'var(--primary)' }}>{user?.username}</strong>!
        </p>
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
        <div className="glass-panel" style={{ textAlign: 'center' }}>Loading players…</div>
      ) : (
        <div className="glass-panel">
          <h3 style={{ marginBottom: '1.25rem', borderBottom: '1px solid rgba(0, 0, 0,0.08)', paddingBottom: '0.75rem' }}>
            🎮 Registered Players ({players.length})
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
            {players.map(p => {
              const inMyTeam = myTeam !== 'NONE' && myTeam?.members?.some(m => m.id === p.id);
              const isMe = p.username === user?.username;

              return (
                <div key={p.id} style={{
                  padding: '1.2rem',
                  borderRadius: '12px',
                  background: 'rgba(0, 0, 0,0.04)',
                  border: '1px solid rgba(0, 0, 0,0.08)',
                  display: 'flex', flexDirection: 'column', gap: '0.75rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: '50%',
                      background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 700, fontSize: '1rem', flexShrink: 0
                    }}>
                      {p.username.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ overflow: 'hidden' }}>
                      <div style={{ fontWeight: 600, textOverflow: 'ellipsis', overflow: 'hidden' }}>{p.username}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{p.email}</div>
                    </div>
                  </div>

                  {isCaptain && !isMe && (
                    <div style={{ marginTop: '0.2rem' }}>
                      {inMyTeam ? (
                        <button 
                          onClick={() => removePlayer(p.id)}
                          style={{ 
                            width: '100%', background: 'rgba(239,68,68,0.1)', color: '#f87171', 
                            border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', 
                            padding: '6px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600
                          }}>
                          Remove from Team
                        </button>
                      ) : (
                        <button 
                          onClick={() => invitePlayer(p.username)}
                          className="btn-primary"
                          disabled={p.teamId !== null} 
                          style={{ 
                            width: '100%', padding: '6px', fontSize: '0.8rem', 
                            opacity: p.teamId ? 0.5 : 1, cursor: p.teamId ? 'not-allowed' : 'pointer'
                          }}>
                          {p.teamId ? 'Already in Team' : '+ Invite to Team'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default PlayerDashboard;
