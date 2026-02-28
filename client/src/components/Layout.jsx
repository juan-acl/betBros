import React, { useState } from 'react';
import { Outlet, useNavigate, Link } from 'react-router-dom';

export default function Layout() {
  const navigate = useNavigate();

  const [isNavCollapsed, setIsNavCollapsed] = useState(true);
  
  const userDataString = localStorage.getItem('userData');
  const user = userDataString ? JSON.parse(userDataString) : null;

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userData');
    navigate('/');
  };

 
  const closeNav = () => setIsNavCollapsed(true);

  return (
    <div className="bg-light min-vh-100">
      <nav className="navbar navbar-expand-lg navbar-dark bg-dark shadow-sm">
        <div className="container">
          <Link className="navbar-brand fw-bold" to="/home" onClick={closeNav}>
            ⚽ betBROS
          </Link>
          
      
          <button 
            className="navbar-toggler" 
            type="button" 
            onClick={() => setIsNavCollapsed(!isNavCollapsed)}
          >
            <span className="navbar-toggler-icon"></span>
          </button>
          
      
          <div className={`collapse navbar-collapse ${!isNavCollapsed ? 'show' : ''}`}>
            <ul className="navbar-nav me-auto">
              <li className="nav-item">
                <Link className="nav-link" to="/home" onClick={closeNav}>Inicio</Link>
              </li>
              <li className="nav-item">
                <Link className="nav-link" to="/picks" onClick={closeNav}>Mis Picks</Link>
              </li>
            </ul>
            
            <div className="d-flex align-items-center gap-3 mt-3 mt-lg-0">
              {user && (
                <span className="text-light">
                  Hola, <strong>{user.username}</strong> 
                  <span className="badge bg-secondary ms-2">{user.role}</span>
                </span>
              )}
              <button 
                onClick={handleLogout} 
                className="btn btn-outline-danger btn-sm w-100 w-lg-auto"
              >
                Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-grow-1">
        <Outlet /> 
      </main>
    </div>
  );
}