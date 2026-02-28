import React, { useState } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import { useNavigate } from 'react-router-dom';


export default function Login() {
  // Estados para capturar lo que el usuario escribe
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();
  
  // const navigate = useNavigate(); // Para redirigir después del login

  const handleSubmit = async (e) => {
    e.preventDefault(); // Evita que la página se recargue (comportamiento por defecto del form)
    setErrorMsg('');

    try {
      // Hacemos la petición a nuestra nueva API en Node.js
      const response = await fetch('http://localhost:3001/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user, pass })
      });

      const data = await response.json();

      if (!response.ok) {
        // Si hay error (ej. 401 Credenciales inválidas), lo mostramos
        setErrorMsg(data.error || 'Error al iniciar sesión');
        return;
      }

      // ¡Login exitoso! Guardamos el token en el navegador
      localStorage.setItem('token', data.token);
      localStorage.setItem('userData', JSON.stringify(data.user));

      console.log('¡Bienvenido!', data.user);
      
      // Redirigimos al Home (equivalente a header('Location: /home.php'))
      navigate('/home'); 

    } catch (err) {
      setErrorMsg('No se pudo conectar con el servidor.');
    }
  };

  return (
    <div className="d-flex align-items-center justify-content-center bg-body-tertiary" style={{ minHeight: '100vh' }}>
      <main className="form-signin w-100 m-auto" style={{ maxWidth: '380px', padding: '1.5rem' }}>
        <form onSubmit={handleSubmit}>
          <div className="text-center mb-4">
            {/* Logo aquí */}
          </div>

          <h1 className="h3 mb-3 fw-normal text-center">Iniciar sesión</h1>

          {/* Mostrar alerta de error si existe (Equivalente al $_GET['e']) */}
          {errorMsg && (
            <div className="alert alert-danger py-2">{errorMsg}</div>
          )}

          <div className="form-floating mb-2">
            <input 
              type="text" 
              className="form-control" 
              id="floatingUser" 
              placeholder="usuario o email" 
              value={user}
              onChange={(e) => setUser(e.target.value)}
              required 
            />
            <label htmlFor="floatingUser">Usuario o email</label>
          </div>
          
          <div className="form-floating mb-3">
            <input 
              type="password" 
              className="form-control" 
              id="floatingPassword" 
              placeholder="Contraseña" 
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              required 
            />
            <label htmlFor="floatingPassword">Contraseña</label>
          </div>

          <div className="form-check text-start my-3">
            <input className="form-check-input" type="checkbox" id="rememberCheck" />
            <label className="form-check-label" htmlFor="rememberCheck">
              Recordarme
            </label>
          </div>

          <button className="btn btn-primary w-100 py-2" type="submit">Entrar</button>

          <p className="mt-4 mb-0 text-body-secondary text-center">&copy; {new Date().getFullYear()} · by rknDEV</p>
        </form>
      </main>
    </div>
  );
}