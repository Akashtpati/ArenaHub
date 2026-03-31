import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import ManagerDashboard from './pages/ManagerDashboard';
import PlayerDashboard from './pages/PlayerDashboard';
import Teams from './pages/Teams';
import Tournaments from './pages/Tournaments';
import { useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import NotificationBell from './components/NotificationBell';

function App() {
  const { user, logout, hasRole } = useAuth();

  return (
    <Router>
      <div className="app-wrapper">
        <div className="container">
          <nav className="topbar">
            <div className="logo">ArenaHub</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Link to="/" className="btn-primary" style={{ background: 'transparent', boxShadow: 'none' }}>Home</Link>
              
              {user ? (
                <>
                  <Link to="/player" className="btn-primary" style={{ background: 'transparent', color: '#000', boxShadow: 'none' }}>Dashboard</Link>
                  <Link to="/teams" className="btn-primary" style={{ background: 'transparent', color: '#000', boxShadow: 'none' }}>Teams</Link>
                  <Link to="/tournaments" className="btn-primary" style={{ background: 'transparent', color: '#000', boxShadow: 'none' }}>Tournaments</Link>
                  {hasRole('ROLE_MANAGER') || hasRole('ROLE_ADMIN') ? (
                    <Link to="/manage-teams" className="btn-primary" style={{ background: 'transparent', color: '#000', boxShadow: 'none' }}>Directory</Link>
                  ) : null}
                  {hasRole('ROLE_ADMIN') && (
                    <Link to="/admin" className="btn-primary" style={{ background: 'transparent', color: '#000', boxShadow: 'none' }}>Admin</Link>
                  )}
                  <NotificationBell />
                  <button onClick={logout} className="btn-primary" style={{ background: 'var(--accent)' }}>Logout ({user.username})</button>
                </>
              ) : (
                <Link to="/login" className="btn-primary">Login</Link>
              )}
            </div>
          </nav>
          
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            
            <Route path="/player" element={
              <ProtectedRoute allowedRoles={['ROLE_PLAYER', 'ROLE_MANAGER', 'ROLE_ADMIN']}>
                <PlayerDashboard />
              </ProtectedRoute>
            } />
            
            <Route path="/teams" element={
              <ProtectedRoute allowedRoles={['ROLE_PLAYER', 'ROLE_MANAGER', 'ROLE_ADMIN']}>
                <Teams />
              </ProtectedRoute>
            } />

            <Route path="/tournaments" element={
              <ProtectedRoute allowedRoles={['ROLE_PLAYER', 'ROLE_MANAGER', 'ROLE_ADMIN']}>
                <Tournaments />
              </ProtectedRoute>
            } />

            <Route path="/admin" element={
              <ProtectedRoute allowedRoles={['ROLE_ADMIN']}>
                <AdminDashboard />
              </ProtectedRoute>
            } />
            
            <Route path="/manage-teams" element={
              <ProtectedRoute allowedRoles={['ROLE_MANAGER', 'ROLE_ADMIN']}>
                <ManagerDashboard />
              </ProtectedRoute>
            } />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;
