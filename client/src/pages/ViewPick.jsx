import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';

const API_URL = 'http://localhost:3001/api';

export default function ViewPick() {
  const { id } = useParams(); // Extrae el ID de la URL
  const [pick, setPick] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Saber si el usuario activo es el dueño (para mostrar el botón de resolver)
  const currentUser = JSON.parse(localStorage.getItem('userData') || '{}');

  useEffect(() => {
    fetch(`${API_URL}/picks/${id}`)
      .then(res => res.json())
      .then(data => {
        if (data.error) throw new Error(data.error);
        setPick(data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [id]);

  if (loading) return <div className="container py-4 text-center">Cargando pick...</div>;
  if (error) return <div className="container py-4"><div className="alert alert-danger">{error}</div></div>;
  if (!pick) return null;

  // Lógica del Badge
  const resolution = pick.resolutions && pick.resolutions.length > 0 ? pick.resolutions[0] : null;
  const status = resolution ? resolution.status : (pick.result_status || 'PENDING');
  
  let badgeText = 'Pendiente';
  let badgeClass = 'bg-warning text-dark';
  if (status === 'WIN') { badgeText = 'Acertado'; badgeClass = 'bg-success'; }
  if (status === 'LOSS') { badgeText = 'Fallado'; badgeClass = 'bg-danger'; }
  if (status === 'VOID') { badgeText = 'Anulado'; badgeClass = 'bg-secondary'; }

  // Separar muestras
  const homeSamples = pick.teamSamples.filter(s => s.team_id === pick.home_team_id);
  const awaySamples = pick.teamSamples.filter(s => s.team_id === pick.away_team_id);

  const isOwnerOrAdmin = currentUser.id === pick.user_id || currentUser.role === 'admin';

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h4 mb-0">Pick #{pick.id}</h1>
        <div className="d-flex align-items-center gap-2">
          <span className={`badge ${badgeClass}`}>{badgeText}</span>
          <span className="text-muted">Autor: {pick.user.username}</span>
        </div>
      </div>

      {!resolution && status === 'PENDING' && isOwnerOrAdmin && (
        <div className="mb-3">
          <Link to={`/picks/resolve/${id}`} className="btn btn-success btn-sm fw-bold">
            Resolver pick
          </Link>
        </div>
      )}

      {/* TARJETA: Información General */}
      <div className="card mb-3 shadow-sm">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-4"><strong>Liga:</strong> {pick.league.name}</div>
            <div className="col-md-4"><strong>Partido:</strong> {pick.home_team.name} vs {pick.away_team.name}</div>
            <div className="col-md-4"><strong>Fecha:</strong> {new Date(pick.match_date).toLocaleString()}</div>
          </div>
          {pick.note && (
            <div className="mt-3"><strong>Observaciones:</strong><br/>{pick.note}</div>
          )}
        </div>
      </div>

      {/* TARJETA: Líneas de Apuesta */}
      {pick.lines && pick.lines.length > 0 && (
        <div className="card mb-3 shadow-sm">
          <div className="card-body">
            <h2 className="h6 mb-3">Líneas del Pick</h2>
            <ul className="list-group list-group-flush">
              {pick.lines.map(ln => (
                <li key={ln.id} className="list-group-item d-flex justify-content-between">
                  <span>
                    {ln.label} {ln.odds && <small className="text-muted ms-2">(Cuota: {ln.odds})</small>}
                  </span>
                  <span className="fw-bold">{ln.value_str}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TARJETA: Muestras de los Equipos */}
      {(homeSamples.length > 0 || awaySamples.length > 0) && (
        <div className="card mb-3 shadow-sm border-primary">
          <div className="card-body">
            <h2 className="h6 mb-3">Muestras (Últimos 5)</h2>
            <div className="row g-3">
              <div className="col-md-6">
                <h3 className="h6">{pick.home_team.name} (Local)</h3>
                <div className="table-responsive">
                  <table className="table table-sm text-center">
                    <thead className="table-light">
                      <tr><th>#</th><th>GF</th><th>GC</th><th>Tir</th><th>TAP</th><th>Cor</th><th>Ama</th><th>Roj</th></tr>
                    </thead>
                    <tbody>
                      {homeSamples.map((s, idx) => (
                        <tr key={idx}>
                          <td>{idx + 1}</td>
                          <td>{s.goals_for}</td><td>{s.goals_against}</td><td>{s.shots}</td><td>{s.shots_ot}</td>
                          <td>{s.corners}</td><td>{s.yellow}</td><td>{s.red}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="col-md-6">
                <h3 className="h6">{pick.away_team.name} (Visitante)</h3>
                <div className="table-responsive">
                  <table className="table table-sm text-center">
                    <thead className="table-light">
                      <tr><th>#</th><th>GF</th><th>GC</th><th>Tir</th><th>TAP</th><th>Cor</th><th>Ama</th><th>Roj</th></tr>
                    </thead>
                    <tbody>
                      {awaySamples.map((s, idx) => (
                        <tr key={idx}>
                          <td>{idx + 1}</td>
                          <td>{s.goals_for}</td><td>{s.goals_against}</td><td>{s.shots}</td><td>{s.shots_ot}</td>
                          <td>{s.corners}</td><td>{s.yellow}</td><td>{s.red}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}