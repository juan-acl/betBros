import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

const API_URL = 'http://localhost:3001/api';

export default function ResolvePick() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [pick, setPick] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Estados del formulario
  const [scoreHome, setScoreHome] = useState('');
  const [scoreAway, setScoreAway] = useState('');
  const [pickStatus, setPickStatus] = useState('');
  const [comment, setComment] = useState('');
  
  // Estado para las líneas de apuesta (hit: 1=Sí, 0=No, '': sin definir; real: texto opcional)
  const [linesData, setLinesData] = useState({});

  // Cargar los datos del pick al montar el componente
  useEffect(() => {
    // Usamos el mismo endpoint GET que ya tenemos creado
    fetch(`${API_URL}/picks/${id}`)
      .then(res => res.json())
      .then(data => {
        if (data.error) throw new Error(data.error);
        
        // Verificamos permisos (solo dueño o admin)
        const userStr = localStorage.getItem('userData');
        if (!userStr) throw new Error("No autenticado");
        const currentUser = JSON.parse(userStr);
        if (currentUser.id !== data.user_id && currentUser.role !== 'admin') {
          throw new Error("No tienes permisos para resolver este pick.");
        }

        setPick(data);

        // Inicializar el estado de las líneas vacías
        const initialLines = {};
        if (data.lines) {
          data.lines.forEach(ln => {
            initialLines[ln.id] = { hit: '', real: '' };
          });
        }
        setLinesData(initialLines);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [id]);

  // Manejar cambios en las filas de las líneas de apuesta
  const handleLineChange = (lineId, field, value) => {
    setLinesData(prev => ({
      ...prev,
      [lineId]: {
        ...prev[lineId],
        [field]: value
      }
    }));
  };

  // Función para guardar
// Función para guardar
  const handleResolve = async () => {
    if (scoreHome === '' || scoreAway === '' || !pickStatus) {
      alert('Por favor completa el marcador y el resultado del pick.');
      return;
    }

    // Armamos el paquete de datos
    const payload = {
      pick_id: parseInt(id),
      score_home: parseInt(scoreHome),
      score_away: parseInt(scoreAway),
      total_goals: parseInt(scoreHome) + parseInt(scoreAway),
      status: pickStatus,
      comment: comment,
      lines: Object.keys(linesData).map(lineId => ({
        id: parseInt(lineId),
        hit: linesData[lineId].hit,
        real: linesData[lineId].real
      }))
    };

    try {
      const token = localStorage.getItem('token');
      
      // Enviamos al servidor
      const res = await fetch(`${API_URL}/picks/resolve`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` // Nuestra llave de seguridad
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      
      if (res.ok && data.ok) {
        // ¡ÉXITO! Viajamos de vuelta a la vista del pick para ver el resultado
        navigate(`/picks/view/${id}`);
      } else {
        alert(data.error || 'Error al resolver el pick');
      }
    } catch (err) {
      console.error(err);
      alert('No se pudo conectar al servidor.');
    }
  };

  if (loading) return <div className="container py-4 text-center">Cargando datos para resolver...</div>;
  if (error) return <div className="container py-4"><div className="alert alert-danger">{error}</div></div>;
  if (!pick) return null;

  // Si ya tiene una resolución, mostramos alerta
  if (pick.resolutions && pick.resolutions.length > 0) {
    return (
      <div className="container py-4">
        <div className="alert alert-info shadow-sm">
          Este pick ya fue resuelto como <strong>{pick.resolutions[0].status}</strong>.
        </div>
        <button className="btn btn-outline-primary" onClick={() => navigate(`/picks/view/${id}`)}>Volver al Pick</button>
      </div>
    );
  }

  const matchDate = new Date(pick.match_date).toLocaleString([], { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const totalGls = (scoreHome !== '' && scoreAway !== '') ? (parseInt(scoreHome) + parseInt(scoreAway)) : '';

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h4 mb-0 fw-bold">Resolver pick #{pick.id}</h1>
        <span className="text-muted bg-light px-2 py-1 rounded">Autor: @{pick.user.username}</span>
      </div>

      <div className="card mb-3 shadow-sm border-0 bg-light">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-4"><strong>Liga:</strong> {pick.league.name}</div>
            <div className="col-md-4"><strong>Partido:</strong> {pick.home_team.name} vs {pick.away_team.name}</div>
            <div className="col-md-4"><strong>Fecha:</strong> {matchDate}</div>
          </div>
        </div>
      </div>

      <div className="card shadow-sm border-primary">
        <div className="card-body">
          <h2 className="h5 mb-4 border-bottom pb-2">Resultado del partido</h2>
          
          <div className="row g-3 align-items-end mb-4 bg-light p-3 rounded">
            <div className="col-md-4">
              <label className="form-label fw-bold">Goles {pick.home_team.name} (Local)</label>
              <input type="number" min="0" className="form-control form-control-lg text-center" value={scoreHome} onChange={e => setScoreHome(e.target.value)} required />
            </div>
            <div className="col-md-4">
              <label className="form-label fw-bold">Goles {pick.away_team.name} (Visitante)</label>
              <input type="number" min="0" className="form-control form-control-lg text-center" value={scoreAway} onChange={e => setScoreAway(e.target.value)} required />
            </div>
            <div className="col-md-4">
              <label className="form-label">Total de goles</label>
              <input type="text" className="form-control form-control-lg text-center bg-white" value={totalGls} placeholder="(auto)" readOnly disabled />
            </div>
          </div>

          {pick.lines && pick.lines.length > 0 && (
            <>
              <h2 className="h6 fw-bold">Líneas del pick</h2>
              <div className="table-responsive mb-4">
                <table className="table align-middle">
                  <thead className="table-light">
                    <tr>
                      <th>Apuesta</th>
                      <th>Valor Pronosticado</th>
                      <th>¿Se Cumplió?</th>
                      <th>Dato real (opcional)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pick.lines.map(ln => (
                      <tr key={ln.id}>
                        <td className="fw-semibold">{ln.label}</td>
                        <td className="text-muted">{ln.value_str}</td>
                        <td style={{ width: '150px' }}>
                          <select 
                            className={`form-select ${linesData[ln.id]?.hit === '1' ? 'border-success bg-success-subtle' : linesData[ln.id]?.hit === '0' ? 'border-danger bg-danger-subtle' : ''}`}
                            value={linesData[ln.id]?.hit || ''} 
                            onChange={e => handleLineChange(ln.id, 'hit', e.target.value)}
                          >
                            <option value="">—</option>
                            <option value="1">Sí</option>
                            <option value="0">No</option>
                          </select>
                        </td>
                        <td>
                          <input type="text" className="form-control" placeholder="p.ej. goles=3" value={linesData[ln.id]?.real || ''} onChange={e => handleLineChange(ln.id, 'real', e.target.value)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <div className="mb-4">
            <label className="form-label fw-bold fs-5">Resultado final del pick</label>
            <div className="d-flex gap-4 p-3 border rounded bg-light">
              <div className="form-check form-check-inline">
                <input className="form-check-input" type="radio" name="status" id="stWin" value="WIN" checked={pickStatus === 'WIN'} onChange={e => setPickStatus(e.target.value)} />
                <label className="form-check-label text-success fw-bold" htmlFor="stWin">Acertado</label>
              </div>
              <div className="form-check form-check-inline">
                <input className="form-check-input" type="radio" name="status" id="stLoss" value="LOSS" checked={pickStatus === 'LOSS'} onChange={e => setPickStatus(e.target.value)} />
                <label className="form-check-label text-danger fw-bold" htmlFor="stLoss">No acertado</label>
              </div>
              <div className="form-check form-check-inline">
                <input className="form-check-input" type="radio" name="status" id="stVoid" value="VOID" checked={pickStatus === 'VOID'} onChange={e => setPickStatus(e.target.value)} />
                <label className="form-check-label text-secondary fw-bold" htmlFor="stVoid">Nulo/Void</label>
              </div>
            </div>
          </div>

          <div className="mb-4">
            <label className="form-label fw-bold">Comentario (opcional)</label>
            <textarea className="form-control" rows="2" placeholder="Notas sobre la resolución..." value={comment} onChange={e => setComment(e.target.value)}></textarea>
          </div>

          <div className="text-end">
            <button type="button" onClick={() => navigate(`/picks/view/${id}`)} className="btn btn-outline-secondary me-2">Cancelar</button>
            <button type="button" onClick={handleResolve} className="btn btn-success btn-lg fw-bold">Guardar Resolución</button>
          </div>
        </div>
      </div>
    </div>
  );
}