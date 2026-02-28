import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const API_URL = 'http://localhost:3001/api';

export default function PicksList() {
  const [picks, setPicks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Estados para los filtros (equivalente al $_GET de PHP)
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const [filterUser, setFilterUser] = useState('');
  const [filterLeague, setFilterLeague] = useState('');

  // Función para ir a buscar a la base de datos
  const fetchPicks = async () => {
    setLoading(true);
    try {
      // Armamos los parámetros de la URL (query string)
      const params = new URLSearchParams();
      if (filterFrom) params.append('from', filterFrom);
      if (filterTo) params.append('to', filterTo);
      if (filterUser) params.append('user', filterUser);
      if (filterLeague) params.append('league', filterLeague);

      const response = await fetch(`${API_URL}/picks?${params.toString()}`);
      const data = await response.json();
      
      setPicks(data.response || []);
    } catch (error) {
      console.error('Error cargando los picks:', error);
    } finally {
      setLoading(false);
    }
  };

  // Cargar todos los picks la primera vez que se abre la pantalla
  useEffect(() => {
    fetchPicks();
  }, []);

  // Manejar el botón "Filtrar"
  const handleFilterSubmit = (e) => {
    e.preventDefault(); // Evitamos que la página parpadee o se recargue
    fetchPicks();
  };

  return (
    <div className="container py-4">
      <h1 className="h4 mb-3">Picks publicados</h1>

      {/* Formulario de Filtros */}
      <form className="row g-2 mb-4" onSubmit={handleFilterSubmit}>
        <div className="col">
          <input type="date" className="form-control" value={filterFrom} onChange={e => setFilterFrom(e.target.value)} />
        </div>
        <div className="col">
          <input type="date" className="form-control" value={filterTo} onChange={e => setFilterTo(e.target.value)} />
        </div>
        <div className="col">
          <input type="text" className="form-control" placeholder="Usuario" value={filterUser} onChange={e => setFilterUser(e.target.value)} />
        </div>
        <div className="col">
          <input type="number" className="form-control" placeholder="Liga ID" value={filterLeague} onChange={e => setFilterLeague(e.target.value)} />
        </div>
        <div className="col">
          <button type="submit" className="btn btn-primary w-100">Filtrar</button>
        </div>
      </form>

      {/* Cuadrícula de Picks (Cards) */}
      {loading ? (
        <div className="text-center text-muted">Cargando picks...</div>
      ) : picks.length === 0 ? (
        <div className="alert alert-light border">No hay picks para los filtros seleccionados.</div>
      ) : (
        <div className="row row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-4 g-3">
          {picks.map(r => {
            // Logica del Badge (como en tu ViewPick)
            const resolution = r.resolutions && r.resolutions.length > 0 ? r.resolutions[0] : null;
            const status = resolution ? resolution.status : (r.result_status || 'PENDING');
            
            let badgeText = 'Pendiente';
            let badgeClass = 'bg-warning text-dark';
            if (status === 'WIN') { badgeText = 'Acertado'; badgeClass = 'bg-success'; }
            if (status === 'LOSS') { badgeText = 'Fallado'; badgeClass = 'bg-danger'; }
            if (status === 'VOID') { badgeText = 'Anulado'; badgeClass = 'bg-secondary'; }

            // Formatear Fecha
            const matchDate = new Date(r.match_date).toLocaleString([], { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });

            return (
              <div className="col" key={r.id}>
                <div className="card h-100 shadow-sm border-0">
                  <div className="card-body d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <h5 className="card-title mb-0 fs-6 fw-bold">
                        {r.home_team.name} <br/> <span className="text-muted fw-normal">vs</span> <br/> {r.away_team.name}
                      </h5>
                      <span className={`badge ${badgeClass}`}>{badgeText}</span>
                    </div>

                    <p className="card-text small mb-4 mt-3 text-secondary">
                      <strong>Liga:</strong> {r.league.name}<br />
                      <strong>Fecha:</strong> {matchDate}<br />
                      <strong>Autor:</strong> @{r.user.username}
                    </p>

                    {/* Botón que usa el React Router en lugar de etiquetas <a href> normales */}
                    <Link to={`/picks/view/${r.id}`} className="btn btn-primary mt-auto btn-sm fw-bold">
                      Ir al pick
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}