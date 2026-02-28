import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Home from './pages/Home';
import CreatePick from './pages/CreatePick';
import ViewPick from './pages/ViewPick'; // <-- Asegúrate de tener esta importación
import Layout from './components/Layout';
import PicksList from './pages/PicksList';
import ResolvePick from './pages/ResolvePick';

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/" replace />;
  return children;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Ruta pública */}
        <Route path="/" element={<Login />} />

        {/* ========================================== */}
        {/* RUTAS PRIVADAS (Todas envueltas en el Layout) */}
        {/* ========================================== */}
        <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          
          <Route path="/home" element={<Home />} />
          <Route path="/picks/create" element={<CreatePick />} />
          
          {/* Al ponerla aquí adentro, hereda automáticamente el Navbar */}
          <Route path="/picks/view/:id" element={<ViewPick />} />

          <Route path="/picks" element={<PicksList />} />

          <Route path="/picks/resolve/:id" element={<ResolvePick />} />

        </Route>

        {/* Ruta comodín */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;