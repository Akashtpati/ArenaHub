import React from 'react';
import { Link } from 'react-router-dom';

const Home = () => {
  return (
    <div>
      <h1 className="heading-gradient">Unleash Your Competitive Spirit</h1>
      <p className="subtitle">The ultimate esports platform for organizing and joining epic tournaments.</p>

      <div className="grid grid-cols-3">
        <div className="glass-panel">
          <h3 style={{ marginBottom: '12px', fontSize: '1.5rem', color: 'var(--primary)' }}>Create Teams</h3>
          <p style={{ color: 'var(--text-muted)' }}>Assemble your squad, manage rosters, and conquer the leaderboards together.</p>
        </div>
        
        <div className="glass-panel">
          <h3 style={{ marginBottom: '12px', fontSize: '1.5rem', color: 'var(--accent)' }}>Join Tournaments</h3>
          <p style={{ color: 'var(--text-muted)' }}>Register for thrilling events with automated bracket generation and prize pools.</p>
        </div>
        
        <div className="glass-panel">
          <h3 style={{ marginBottom: '12px', fontSize: '1.5rem', color: '#ec4899' }}>Live Standings</h3>
          <p style={{ color: 'var(--text-muted)' }}>Track real-time matches, detailed stats, and climb the competitive ladder.</p>
        </div>
      </div>

      <div style={{ marginTop: '60px', textAlign: 'center' }}>
        <Link to="/login" className="btn-primary" style={{ padding: '16px 32px', fontSize: '1.2rem' }}>Get Started Now</Link>
      </div>
    </div>
  );
};

export default Home;
