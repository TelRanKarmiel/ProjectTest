import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { roles, logout } = useAuth();

  return (
    <div className="app-root">
      <header className="app-header">
        <div className="app-logo">Hospital Pain Management</div>
        <nav className="app-nav">
          {roles.includes('NURSE') && <Link to="/nurse">Nurse</Link>}
          {roles.includes('DOCTOR') && <Link to="/doctor">Doctor</Link>}
          {roles.includes('ADMIN') && <Link to="/admin">Admin</Link>}
        </nav>
        <button type="button" onClick={logout} className="btn-logout">
          Logout
        </button>
      </header>
      <main className="app-main">{children}</main>
    </div>
  );
};

