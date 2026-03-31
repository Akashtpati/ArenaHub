import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

const API = 'http://localhost:8080/api';

const Tournaments = () => {
  const { user } = useAuth();
  const [tournaments, setTournaments] = useState([]);
  const [myTeam,      setMyTeam]      = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState('');
  const [msg,         setMsg]         = useState('');
  const [search,      setSearch]      = useState('');
  const [activeTab,   setActiveTab]   = useState('all'); // 'all' or 'my'
  const [showCreate,  setShowCreate]  = useState(false);
  const [newT,        setNewT]        = useState({ name: '', gameTitle: '', description: '', prizePool: 1000, format: 'SINGLE_ELIMINATION' });
  
  // Track which tournament's matches are being viewed
  const [expandedId, setExpandedId] = useState(null);
  const [matches,    setMatches]    = useState({});
  const [announcementMsg, setAnnouncementMsg] = useState({});

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const authHeaders = { Authorization: `Bearer ${user?.token}` };
      const [tRes, myTRes] = await Promise.all([
        fetch(`${API}/tournaments`, { headers: authHeaders }),
        fetch(`${API}/teams/my-team`, { headers: authHeaders })
      ]);
      
      if (!tRes.ok || !myTRes.ok) {
        throw new Error('API error');
      }
      
      const tData = await tRes.json();
      const myTText = await myTRes.text();
      
      setTournaments(Array.isArray(tData) ? tData : []);
      setMyTeam(myTText === '"NO_TEAM"' || myTText === 'NO_TEAM' ? 'NONE' : JSON.parse(myTText));
    } catch (err) {
      setError('Failed to load tournaments. Please check your connection or login again.');
      setTournaments([]);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { loadData(); }, [loadData]);

  const fetchMatches = async (tournamentId) => {
    if (expandedId === tournamentId) {
      setExpandedId(null);
      return;
    }
    
    setExpandedId(tournamentId);
    if (matches[tournamentId]) return; // Already loaded

    try {
      const res = await fetch(`${API}/tournaments/${tournamentId}/matches`, {
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      const data = await res.json();
      setMatches(prev => ({ ...prev, [tournamentId]: data }));
    } catch (err) {
      console.error("Failed to load matches", err);
    }
  };

  const registerTeam = async (tournamentId) => {
    setMsg('');
    setError('');
    try {
      const res = await fetch(`${API}/tournaments/${tournamentId}/register`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setMsg('✅ Team registered successfully!');
        loadData(); 
      } else {
        setError(data.message || data);
      }
    } catch (err) {
      setError('Connection error while registering.');
    }
  };

  const createTournament = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API}/tournaments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user?.token}` },
        body: JSON.stringify(newT)
      });
      if (res.ok) {
        setMsg('Tournament created!');
        setShowCreate(false);
        setNewT({ name: '', gameTitle: '', description: '', prizePool: 1000, format: 'SINGLE_ELIMINATION' });
        loadData();
      } else {
        const data = await res.json();
        setError(data.message || data);
      }
    } catch (err) { setError('Failed to create tournament.'); }
  };

  const generateMatches = async (tid) => {
    try {
      const res = await fetch(`${API}/tournaments/${tid}/matches/generate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${user?.token}` }
      });
      if (res.ok) {
        setMsg('Schedule generated!');
        // Reload matches for this id
        setExpandedId(null);
        setTimeout(() => fetchMatches(tid), 100);
      }
    } catch (err) { setError('Failed to generate matches.'); }
  };

  const reportResult = async (tid, mid, winnerId) => {
    try {
      const res = await fetch(`${API}/tournaments/${tid}/matches/${mid}/result`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user?.token}` },
        body: JSON.stringify({ winnerId })
      });
      if (res.ok) {
        setMsg('Result reported!');
        // Reload matches
        setMatches(prev => ({ ...prev, [tid]: prev[tid].map(m => m.id === mid ? { ...m, status: 'COMPLETED', winnerName: m.team1Id === winnerId ? m.team1Name : m.team2Name } : m) }));
        setTimeout(() => fetchMatches(tid), 500); // Full reload to see advancement
      } else {
        const text = await res.text();
        if (res.status === 401 || res.status === 403) {
          setError('Session expired or permissions mismatched. Please Log Out and Sign In again to refresh your token.');
        } else {
          try {
            const data = JSON.parse(text);
            setError(data.message || data.error || 'Failed to report result.');
          } catch (e) {
            setError(text || 'Failed to report result.');
          }
        }
      }
    } catch (err) { 
      console.error('Report Error:', err);
      setError('Connection error. Please check if the server is running.'); 
    }
  };

  const sendAnnouncement = async (tid) => {
    try {
      const res = await fetch(`${API}/tournaments/${tid}/announcements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user?.token}` },
        body: JSON.stringify({ message: announcementMsg[tid] })
      });
      if (res.ok) {
        setMsg('Announcement sent successfully!');
        setAnnouncementMsg(prev => ({ ...prev, [tid]: '' }));
      } else {
        setError('Failed to send announcement.');
      }
    } catch (err) {
      setError('Connection error.');
    }
  };

  const isCaptain = myTeam && myTeam !== 'NONE' && myTeam.captain?.username === user?.username;
  const inAnyTeam = myTeam && myTeam !== 'NONE';

  const filtered = tournaments.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(search.toLowerCase()) || 
                          t.gameTitle.toLowerCase().includes(search.toLowerCase());
    if (activeTab === 'my') {
      const isMyTeamRegistered = inAnyTeam && t.participatingTeamIds?.includes(myTeam.id);
      return matchesSearch && isMyTeamRegistered;
    }
    return matchesSearch;
  });

  const TabButton = ({ id, label }) => (
    <button 
      onClick={() => setActiveTab(id)}
      style={{
        padding: '0.6rem 1.5rem', borderRadius: '89px', border: 'none', cursor: 'pointer',
        fontSize: '0.9rem', fontWeight: 600, transition: 'all 0.2s ease',
        background: activeTab === id ? 'var(--primary)' : 'rgba(0, 0, 0,0.05)',
        color: activeTab === id ? '#fff' : 'var(--text-muted)',
        marginRight: '0.5rem'
      }}>
      {label}
    </button>
  );

  return (
    <div style={{ marginTop: '2rem', paddingBottom: '4rem' }}>
      <div className="glass-panel" style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ marginBottom: '0.25rem' }}>🏆 Tournaments</h1>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>Browse and register for upcoming esports events.</p>
        </div>
        <div style={{ width: '300px' }}>
          <input 
            className="input-field" 
            placeholder="Search tournaments…" 
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ marginBottom: 0 }}
          />
        </div>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <TabButton id="all" label="All Tournaments" />
        <TabButton id="my" label="My Tournaments" />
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

      {user?.roles?.includes('ROLE_ADMIN') && (
        <div className="glass-panel" style={{ marginBottom: '2rem', padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: showCreate ? '1.5rem' : 0 }}>
            <h3 style={{ margin: 0 }}>🛡️ Admin Management</h3>
            <button className="btn-primary" onClick={() => setShowCreate(!showCreate)}>
              {showCreate ? 'Cancel' : 'Create New Tournament'}
            </button>
          </div>
          
          {showCreate && (
            <form onSubmit={createTournament} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
              <input className="input-field" placeholder="Tournament Name" required value={newT.name} onChange={e=>setNewT({...newT, name: e.target.value})} />
              <input className="input-field" placeholder="Game Title" required value={newT.gameTitle} onChange={e=>setNewT({...newT, gameTitle: e.target.value})} />
              <textarea className="input-field" style={{ gridColumn: 'span 2', minHeight: '80px' }} placeholder="Description" value={newT.description} onChange={e=>setNewT({...newT, description: e.target.value})} />
              <input className="input-field" type="number" placeholder="Prize Pool" value={newT.prizePool} onChange={e=>setNewT({...newT, prizePool: e.target.value})} />
              <select className="input-field" style={{ background: 'rgba(0, 0, 0,0.05)', color: 'black' }} value={newT.format} onChange={e=>setNewT({...newT, format: e.target.value})}>
                <option value="SINGLE_ELIMINATION">Single Elimination</option>
                <option value="DOUBLE_ELIMINATION">Double Elimination</option>
                <option value="ROUND_ROBIN">Round Robin</option>
              </select>
              <button type="submit" className="btn-primary" style={{ gridColumn: 'span 2' }}>Initialize Tournament</button>
            </form>
          )}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>
          <div className="glass-panel">Loading events…</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '1.5rem' }}>
          {filtered.length === 0 ? (
            <div className="glass-panel" style={{ gridColumn: '1/-1', textAlign: 'center', padding: '4rem' }}>
              <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>
                {activeTab === 'my' 
                  ? (inAnyTeam ? "Your team isn't registered for any tournaments yet." : "You must be in a team to view registered tournaments.")
                  : "No tournaments found matching your search."
                }
              </p>
              {activeTab === 'my' && !inAnyTeam && (
                <button className="btn-primary" onClick={() => setActiveTab('all')} style={{ marginTop: '1rem' }}>
                  Explore All Events
                </button>
              )}
            </div>
          ) : (
            filtered.map(t => {
              const isRegistered = inAnyTeam && t.participatingTeamIds?.includes(myTeam.id);
              const tMatches = matches[t.id] || [];
              const isClosed = t.registrationDeadline && new Date() > new Date(t.registrationDeadline);

              return (
                <div key={t.id} className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', position: 'relative' }}>
                  {isRegistered ? (
                    <div style={{
                      position: 'absolute', top: '10px', right: '10px',
                      background: 'rgba(74,222,128,0.15)', color: '#4ade80',
                      padding: '4px 8px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 800,
                      border: '1px solid rgba(74,222,128,0.2)', textTransform: 'uppercase'
                    }}>
                      Registered
                    </div>
                  ) : isClosed && (
                    <div style={{
                      position: 'absolute', top: '10px', right: '10px',
                      background: 'rgba(0, 0, 0,0.05)', color: 'var(--text-muted)',
                      padding: '4px 8px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 800,
                      border: '1px solid rgba(0, 0, 0,0.1)', textTransform: 'uppercase'
                    }}>
                      Closed
                    </div>
                  )}
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ paddingRight: '4rem' }}>
                      <h2 style={{ fontSize: '1.4rem', marginBottom: '0.3rem' }}>{t.name}</h2>
                      <span style={{ 
                        fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary)', 
                        background: 'rgba(139,92,246,0.1)', padding: '2px 10px', borderRadius: '999px', marginRight: '8px'
                      }}>
                        {t.gameTitle}
                      </span>
                      <span style={{ 
                        fontSize: '0.7rem', fontWeight: 600, color: 'rgba(0, 0, 0,0.5)', 
                        background: 'rgba(0, 0, 0,0.05)', padding: '2px 8px', borderRadius: '4px'
                      }}>
                        {t.format?.replace('_', ' ')}
                      </span>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f59e0b' }}>${t.prizePool?.toLocaleString()}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Prize</div>
                    </div>
                  </div>

                  <div style={{ 
                    background: 'rgba(0, 0, 0,0.02)', padding: '1rem', borderRadius: '8px',
                    fontSize: '0.88rem', color: 'var(--text-muted)', lineClamp: 3, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical'
                  }}>
                    {t.description}
                  </div>

                  {/* Expandable Match Schedule Section */}
                  {expandedId === t.id && (
                    <div style={{
                      background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '10px',
                      border: '1px solid rgba(0, 0, 0,0.05)', display: 'flex', flexDirection: 'column', gap: '0.75rem'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h4 style={{ margin: 0, fontSize: '0.85rem', color: 'var(--primary)', textTransform: 'uppercase' }}>📅 {t.format === 'ROUND_ROBIN' ? 'Group Stage' : 'Bracket View'}</h4>
                        {user?.roles?.includes('ROLE_ADMIN') && (
                          <button onClick={() => generateMatches(t.id)} className="btn-primary" style={{ padding: '4px 10px', fontSize: '0.7rem' }}>
                            {tMatches.length > 0 ? 'Regenerate' : 'Generate Schedule'}
                          </button>
                        )}
                      </div>
                      
                      {tMatches.length === 0 ? (
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>No matches scheduled yet.</p>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {t.format === 'ROUND_ROBIN' ? (
                            // Round Robin View
                            tMatches.map(m => (
                              <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(0, 0, 0,0.03)', fontSize: '0.8rem' }}>
                                <span>Round {m.roundNumber}: <strong>{m.team1Name}</strong> vs <strong>{m.team2Name}</strong></span>
                                <span style={{ color: 'var(--text-muted)' }}>{new Date(m.scheduledTime).toLocaleDateString()}</span>
                              </div>
                            ))
                          ) : (
                            // Simple Bracket List for now (Tree visualization is a separate step)
                            [...new Set(tMatches.map(m => m.roundNumber))].sort().map(rnd => (
                              <div key={rnd} style={{ marginBottom: '0.5rem' }}>
                                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--accent)', marginBottom: '5px' }}>ROUND {rnd}</div>
                                {tMatches.filter(m => m.roundNumber === rnd).map(m => (
                                  <div key={m.id} style={{ display: 'flex', flexDirection: 'column', background: 'rgba(0, 0, 0,0.03)', padding: '8px 12px', borderRadius: '4px', marginBottom: '6px', fontSize: '0.8rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                      <span style={{ flex: 1 }}>
                                        <strong style={{ color: m.winnerName === m.team1Name ? '#4ade80' : 'inherit' }}>{m.team1Name || 'TBD'}</strong>
                                        <span style={{ margin: '0 8px', opacity: 0.5 }}>vs</span>
                                        <strong style={{ color: m.winnerName === m.team2Name ? '#4ade80' : 'inherit' }}>{m.team2Name || 'TBD'}</strong>
                                      </span>
                                      {m.bracketType && <span style={{ fontSize: '0.6rem', opacity: 0.5 }}>[{m.bracketType}]</span>}
                                    </div>
                                    
                                    {user?.roles?.includes('ROLE_ADMIN') && m.status === 'SCHEDULED' && m.team1Id && m.team2Id && (
                                      <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                                        <button onClick={() => reportResult(t.id, m.id, m.team1Id)} className="btn-primary" style={{ padding: '2px 8px', fontSize: '0.65rem', background: 'rgba(74,222,128,0.1)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.2)' }}>
                                          {m.team1Name} Won
                                        </button>
                                        <button onClick={() => reportResult(t.id, m.id, m.team2Id)} className="btn-primary" style={{ padding: '2px 8px', fontSize: '0.65rem', background: 'rgba(74,222,128,0.1)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.2)' }}>
                                          {m.team2Name} Won
                                        </button>
                                      </div>
                                    )}
                                    {m.status === 'COMPLETED' && (
                                      <div style={{ fontSize: '0.65rem', color: '#4ade80', marginTop: '4px', fontWeight: 600 }}>
                                        ✅ Winner: {m.winnerName}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            ))
                          )}
                        </div>
                      )}

                      {user?.roles?.some(r => ['ROLE_ADMIN', 'ROLE_MANAGER'].includes(r)) && (
                        <div style={{ marginTop: '1rem', padding: '10px', background: 'rgba(0, 0, 0,0.05)', borderRadius: '8px' }}>
                          <h4 style={{ margin: '0 0 10px 0', fontSize: '0.85rem' }}>📢 Send Announcement</h4>
                          <div style={{ display: 'flex', gap: '10px' }}>
                            <input 
                              className="input-field" 
                              style={{ margin: 0, flex: 1 }} 
                              placeholder="Message all tournament participants..." 
                              value={announcementMsg[t.id] || ''}
                              onChange={e => setAnnouncementMsg(prev => ({ ...prev, [t.id]: e.target.value }))}
                            />
                            <button onClick={() => sendAnnouncement(t.id)} className="btn-primary" style={{ padding: '8px 16px', background: 'var(--accent)' }}>Send</button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '0.5rem', gap: '8px' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      👥 <strong>{t.participantCount || 0}</strong> Teams Joined
                    </div>
                    
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <button 
                        onClick={() => fetchMatches(t.id)}
                        className="btn-primary" 
                        style={{ padding: '8px 16px', fontSize: '0.85rem', background: 'rgba(0, 0, 0,0.05)', color: '#000' }}>
                        {expandedId === t.id ? 'Close' : 'Matches'}
                      </button>

                      {!isRegistered && !isClosed && (
                        <>
                          {myTeam === 'NONE' ? (
                            <Link to="/teams" style={{ textDecoration: 'none' }}>
                              <button className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.85rem', background: 'rgba(139,92,246,0.15)', color: 'var(--primary)', border: '1px solid rgba(139,92,246,0.3)' }}>
                                Join Team to Register
                              </button>
                            </Link>
                          ) : isCaptain ? (
                            <button 
                              onClick={() => registerTeam(t.id)}
                              className="btn-primary" 
                              style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
                              Register Team
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic', padding: '0 8px' }}>
                              Waiting for Captain to register
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default Tournaments;
