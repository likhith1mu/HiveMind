import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

export default function Navbar() {
  const { user, logoutUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logoutUser();
    navigate('/');
  };

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-logo">
          <span className="logo-hex">⬡</span>
          <span className="logo-text">Hive<span className="logo-accent">Mind</span></span>
        </Link>

        <div className="navbar-links">
          <Link to="/community" className={`nav-link ${isActive('/community') ? 'active' : ''}`}>
            Community
          </Link>
          <Link to="/members" className={`nav-link ${isActive('/members') ? 'active' : ''}`}>
            Members
          </Link>
        </div>

        <div className="navbar-actions">
          {user ? (
            <div className="nav-user">
              <Link to="/community/new" className="btn btn-primary btn-sm">+ Post</Link>
              <div className="nav-avatar-wrap" onClick={() => setMenuOpen(!menuOpen)}>
                {user.avatar_url
                  ? <img src={user.avatar_url} alt={user.username} className="nav-avatar" />
                  : <div className="nav-avatar avatar">{user.username[0].toUpperCase()}</div>
                }
                {menuOpen && (
                  <div className="nav-dropdown">
                    <div className="dropdown-header">
                      <strong>{user.username}</strong>
                      <span>{user.email}</span>
                    </div>
                    <Link to={`/profile/${user.username}`} onClick={() => setMenuOpen(false)}>
                      👤 My Profile
                    </Link>
                    <Link to="/profile/edit" onClick={() => setMenuOpen(false)}>
                      ✏️ Edit Profile
                    </Link>
                    <div className="dropdown-divider" />
                    <button onClick={handleLogout}>🚪 Logout</button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="nav-auth">
              <Link to="/login" className="btn btn-ghost btn-sm">Log In</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Sign Up</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
