import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const API = 'http://localhost:8080/api';

const ManagerDashboard = () => {
  const { user } = useAuth();
  const [players,  setPlayers]  = useState([]);
  const [managers, setManagers] = useState([]);
  const [myTeam,   setMyTeam]   = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [msg,      setMsg]      = useState('');

  const authHeaders = { Authorization: `Bearer ${user?.token}` };

  const loadData = async () => {
    setLoading(true);
    try {
      const [pRes, mRes, tRes] = await Promise.all([
        fetch(`${API}/users/players`,  { headers: authHeaders }).then(r => r.json()),
        fetch(`${API}/users/managers`, { headers: authHeaders }).then(r => r.json()),
        fetch(`${API}/teams/my-team`,  { headers: authHeaders }).then(r => r.text())
      ]);
      setPlayers(pRes);
      setManagers(mRes);
      setMyTeam(tRes === '"NO_TEAM"' || tRes === 'NO_TEAM' ? 'NONE' : JSON.parse(tRes));
    } catch (err) {
      setError('Failed to load dashboard data.');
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

  const removeMember = async (userId) => {
    const res = await fetch(`${API}/teams/${myTeam.id}/members/${userId}`, {
      method: 'DELETE', headers: authHeaders
    });
    if (res.ok) loadData();
  };

  const isManager = user?.roles?.includes('ROLE_MANAGER');
  const isAdmin   = user?.roles?.includes('ROLE_ADMIN');

  const UserRow = ({ u }) => {
    const inMyTeam = myTeam !== 'NONE' && myTeam?.members?.some(m => m.id === u.id);
    const isMe = u.username === user?.username;
    const isCaptainOfMyTeam = myTeam !== 'NONE' && myTeam?.captain?.id === u.id;

    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0.75rem 1rem', borderRadius: '8px',
        background: 'rgba(0, 0, 0,0.04)', marginBottom: '0.5rem',
        border: '1px solid rgba(0, 0, 0,0.06)'
      }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600 }}>{u.username} 
            {inMyTeam && <span style={{ fontSize: '0.7rem', color: 'var(--primary)', marginLeft: '6px' }}>(Your Team)</span>}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{u.email}</div>
        </div>

        <div>
          {(isManager || isAdmin) && !isMe && (
            inMyTeam ? (
              !isCaptainOfMyTeam && (
                <button 
                  onClick={() => removeMember(u.id)}
                  style={{ 
                    background: 'rgba(239,68,68,0.15)', color: '#f87171', 
                    border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', 
                    padding: '4px 12px', cursor: 'pointer', fontSize: '0.78rem' 
                  }}>
                  Remove
                </button>
              )
            ) : (
                <button 
                  onClick={() => invitePlayer(u.username)}
                  className="btn-primary"
                  style={{ padding: '4px 12px', fontSize: '0.78rem', boxShadow: 'none' }}>
                  + Invite
                </button>
            )
          )}
          {!isMe && inMyTeam && isCaptainOfMyTeam && (
            <span style={{ fontSize: '0.75rem', color: '#f59e0b', fontWeight: 600 }}>Leader 👑</span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div style={{ marginTop: '2rem' }}>
      <div className="glass-panel" style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ marginBottom: '0.25rem' }}>Platform Management</h1>
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>Roster controls for Managers & Administrators</p>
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
        <div className="glass-panel" style={{ textAlign: 'center' }}>Loading dashboard…</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          {/* Players panel */}
          <div className="glass-panel">
            <h3 style={{ marginBottom: '1rem', borderBottom: '1px solid rgba(0, 0, 0,0.08)', paddingBottom: '0.75rem' }}>
              🎮 Registered Players ({players.length})
            </h3>
            {players.length === 0
              ? <p style={{ color: 'var(--text-muted)' }}>No players registered yet.</p>
              : players.map(p => <UserRow key={p.id} u={p} />)
            }
          </div>

          {/* Managers panel */}
          <div className="glass-panel">
            <h3 style={{ marginBottom: '1rem', borderBottom: '1px solid rgba(0, 0, 0,0.08)', paddingBottom: '0.75rem' }}>
              🏆 Team Managers ({managers.length})
            </h3>
            {managers.length === 0
              ? <p style={{ color: 'var(--text-muted)' }}>No managers registered yet.</p>
              : managers.map(m => <UserRow key={m.id} u={m} />)
            }
          </div>
        </div>
      )}
    </div>
  );
};

export default ManagerDashboard;
