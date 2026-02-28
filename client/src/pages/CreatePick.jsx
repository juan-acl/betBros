import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const API_URL = 'http://localhost:3001/api';

// Plantilla vacía para los 5 partidos
const emptyRow = { goals_for: 0, goals_against: 0, shots: 0, shots_ot: 0, corners: 0, yellow: 0, red: 0 };

export default function CreatePick() {
  const navigate = useNavigate();

  // Estados de los selectores
  const [leagues, setLeagues] = useState([]);
  const [teams, setTeams] = useState([]);
  const [selectedLeague, setSelectedLeague] = useState('');
  const [homeTeam, setHomeTeam] = useState('');
  const [awayTeam, setAwayTeam] = useState('');
  const [matchDate, setMatchDate] = useState('');

  // Estados de progreso de la UI
  const [step, setStep] = useState(1); // 1: Selección, 2: Captura Stats, 3: Promedios y Líneas
  const [note, setNote] = useState('');

  // Estados de las tablas de estadísticas (Creamos 5 filas vacías para cada uno)
  const [homeStats, setHomeStats] = useState(Array.from({ length: 5 }, () => ({ ...emptyRow })));
  const [awayStats, setAwayStats] = useState(Array.from({ length: 5 }, () => ({ ...emptyRow })));
  const [averages, setAverages] = useState(null);

  // Estados de las líneas de apuesta
  const [lines, setLines] = useState([]);

  // Cargar ligas al iniciar
  useEffect(() => {
    fetch(`${API_URL}/leagues`)
      .then(res => res.json())
      .then(data => setLeagues(data.response || []))
      .catch(err => console.error("Error cargando ligas:", err));
  }, []);

  // Cargar equipos cuando cambia la liga
  useEffect(() => {
    if (!selectedLeague) {
      setTeams([]);
      return;
    }
    fetch(`${API_URL}/teams/${selectedLeague}`)
      .then(res => res.json())
      .then(data => setTeams(data.response || []))
      .catch(err => console.error("Error cargando equipos:", err));
  }, [selectedLeague]);

  // --- FUNCIONES DE LÓGICA ---

  const handleConfirmPair = () => {
    if (!selectedLeague || !homeTeam || !awayTeam || !matchDate) {
      return alert('Selecciona liga, local, visitante y fecha/hora');
    }
    if (homeTeam === awayTeam) {
      return alert('El local y el visitante deben ser diferentes');
    }
    setStep(2);
  };

  // Maneja el cambio de un input en la tabla de los 5 partidos
  const handleStatChange = (teamType, index, field, value) => {
    const val = parseFloat(value) || 0;
    if (teamType === 'home') {
      const newStats = [...homeStats];
      newStats[index][field] = val;
      setHomeStats(newStats);
    } else {
      const newStats = [...awayStats];
      newStats[index][field] = val;
      setAwayStats(newStats);
    }
  };

  const calculateAverages = () => {
    const calcAvg = (statsArray) => {
      let sum = { gf: 0, ga: 0, sh: 0, shot: 0, cn: 0, y: 0, r: 0 };
      statsArray.forEach(row => {
        sum.gf += row.goals_for; sum.ga += row.goals_against;
        sum.sh += row.shots; sum.shot += row.shots_ot;
        sum.cn += row.corners; sum.y += row.yellow; sum.r += row.red;
      });
      const den = statsArray.length || 1;
      const r2 = (x) => Math.round((x / den) * 100) / 100;
      return {
        goals_for: r2(sum.gf), goals_against: r2(sum.ga),
        shots: r2(sum.sh), shots_ot: r2(sum.shot),
        corners: r2(sum.cn), yellow: r2(sum.y), red: r2(sum.r)
      };
    };

    const H = calcAvg(homeStats);
    const A = calcAvg(awayStats);
    
    const r2 = (x) => Math.round(x * 100) / 100;
    const BOTH = {
      goals_for: r2((H.goals_for + A.goals_for) / 2),
      goals_against: r2((H.goals_against + A.goals_against) / 2),
      shots: r2((H.shots + A.shots) / 2),
      shots_ot: r2((H.shots_ot + A.shots_ot) / 2),
      corners: r2((H.corners + A.corners) / 2),
      yellow: r2((H.yellow + A.yellow) / 2),
      red: r2((H.red + A.red) / 2),
    };

    setAverages({ home: H, away: A, both: BOTH });
    setStep(3);
  };

  const addLine = () => {
    setLines([...lines, { label: '', value: '', odds: '' }]);
  };

  const updateLine = (index, field, value) => {
    const newLines = [...lines];
    newLines[index][field] = value;
    setLines(newLines);
  };

  const removeLine = (index) => {
    setLines(lines.filter((_, i) => i !== index));
  };

  const handleSavePick = async () => {
    if (!averages || !homeTeam || !awayTeam || !matchDate) {
      alert('Completa los pasos previos'); return;
    }

    const payload = {
      league_id: selectedLeague,
      home_team_id: homeTeam,
      away_team_id: awayTeam,
      match_datetime: matchDate,
      note: note,
      averages: averages,
      lines: lines.filter(l => l.label.trim() !== ''),
      samples: {
        home: homeStats,
        away: awayStats
      }
    };

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/picks`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` // Enviamos el token como "llave"
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok && data.ok) {
        // ¡ÉXITO! Redirigimos a la vista del pick
        navigate(`/picks/view/${data.pick_id}`);
      } else {
        alert(data.error || 'Error al guardar el pick');
      }
    } catch (err) {
      console.error(err);
      alert('No se pudo conectar al servidor.');
    }
  };

  // Nombres de los equipos seleccionados para mostrar en la UI
  const getTeamName = (id) => teams.find(t => t.id === parseInt(id))?.name || 'Equipo';

  // Componente reutilizable para la tabla de 5 partidos
  const StatsTable = ({ title, data, type }) => (
    <div className="col-md-6">
      <h3 className="h6">{title}</h3>
      <table className="table table-sm align-middle" style={{ tableLayout: 'fixed' }}>
        <thead>
          <tr>
            <th style={{ width: '30px' }}>#</th>
            <th>GF</th><th>GC</th><th>Tiros</th><th>TA</th><th>Cor</th><th>Ama</th><th>Roj</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr key={idx}>
              <td>{idx + 1}</td>
              {Object.keys(emptyRow).map(field => (
                <td key={field}>
                  <input
                    type="number"
                    className="form-control form-control-sm p-1"
                    min="0"
                    value={row[field] === 0 ? '' : row[field]} // Oculta el 0 para escribir más rápido
                    onChange={(e) => handleStatChange(type, idx, field, e.target.value)}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="container py-4">
      <h1 className="h4 mb-3">Crear Pick</h1>

      {/* TARJETA 1: Selección inicial */}
      <div className="card mb-3 shadow-sm">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label">Liga vigente</label>
              <select className="form-select" value={selectedLeague} onChange={e => setSelectedLeague(e.target.value)}>
                <option value="">-- Seleccione liga --</option>
                {leagues.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">Equipo Local</label>
              <select className="form-select" value={homeTeam} onChange={e => setHomeTeam(e.target.value)} disabled={!teams.length}>
                <option value="">-- Local --</option>
                {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">Equipo Visitante</label>
              <select className="form-select" value={awayTeam} onChange={e => setAwayTeam(e.target.value)} disabled={!teams.length}>
                <option value="">-- Visitante --</option>
                {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          </div>

          <div className="row g-3 align-items-end mt-1">
            <div className="col-md-6">
              <label className="form-label">Fecha y hora del partido</label>
              <input type="datetime-local" className="form-control" value={matchDate} onChange={e => setMatchDate(e.target.value)} />
            </div>
            <div className="col-md-6">
              <button onClick={handleConfirmPair} className="btn btn-warning w-100 fw-bold">Confirmar equipos y fecha</button>
            </div>
          </div>
        </div>
      </div>

      {/* TARJETA 2: Captura Manual (Aparece en el Step 2 o 3) */}
      {step >= 2 && (
        <div className="card mb-3 shadow-sm border-primary">
          <div className="card-header bg-primary text-white">
            Partido Confirmado: {getTeamName(homeTeam)} vs {getTeamName(awayTeam)}
          </div>
          <div className="card-body">
            <h2 className="h6 mb-3">Últimos 5 partidos (captura manual)</h2>
            <div className="row g-3">
              <StatsTable title={`Local: ${getTeamName(homeTeam)}`} data={homeStats} type="home" />
              <StatsTable title={`Visitante: ${getTeamName(awayTeam)}`} data={awayStats} type="away" />
            </div>
            <button onClick={calculateAverages} className="btn btn-outline-primary mt-3">Calcular promedios</button>
          </div>
        </div>
      )}

      {/* TARJETA 3: Promedios y Líneas (Aparece en el Step 3) */}
      {step === 3 && averages && (
        <>
          <div className="card mb-3 shadow-sm">
            <div className="card-body">
              <h2 className="h6">Promedios calculados</h2>
              <div className="table-responsive">
                <table className="table table-sm align-middle text-center">
                  <thead className="table-light">
                    <tr>
                      <th className="text-start">Equipo</th><th>GF</th><th>GC</th><th>Tiros</th><th>Tiros a puerta</th><th>Corners</th><th>Amarillas</th><th>Rojas</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="text-start">{getTeamName(homeTeam)}</td>
                      <td>{averages.home.goals_for}</td><td>{averages.home.goals_against}</td><td>{averages.home.shots}</td><td>{averages.home.shots_ot}</td><td>{averages.home.corners}</td><td>{averages.home.yellow}</td><td>{averages.home.red}</td>
                    </tr>
                    <tr>
                      <td className="text-start">{getTeamName(awayTeam)}</td>
                      <td>{averages.away.goals_for}</td><td>{averages.away.goals_against}</td><td>{averages.away.shots}</td><td>{averages.away.shots_ot}</td><td>{averages.away.corners}</td><td>{averages.away.yellow}</td><td>{averages.away.red}</td>
                    </tr>
                    <tr className="table-active fw-bold">
                      <td className="text-start">Promedio ambos</td>
                      <td>{averages.both.goals_for}</td><td>{averages.both.goals_against}</td><td>{averages.both.shots}</td><td>{averages.both.shots_ot}</td><td>{averages.both.corners}</td><td>{averages.both.yellow}</td><td>{averages.both.red}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="mt-3">
                <label className="form-label fw-bold">Observaciones</label>
                <textarea className="form-control" rows="3" value={note} onChange={e => setNote(e.target.value)}></textarea>
              </div>
            </div>
          </div>

          <div className="card mb-3 shadow-sm">
            <div className="card-body">
              <h2 className="h6">Líneas del pick</h2>
              {lines.map((line, idx) => (
                <div key={idx} className="row g-2 align-items-center mb-2">
                  <div className="col-md-4">
                    <input className="form-control" placeholder="Apuesta (ej. Ambos anotan)" value={line.label} onChange={e => updateLine(idx, 'label', e.target.value)} />
                  </div>
                  <div className="col-md-3">
                    <input className="form-control" placeholder="Valor (Sí/No, +2.5)" value={line.value} onChange={e => updateLine(idx, 'value', e.target.value)} />
                  </div>
                  <div className="col-md-3">
                    <input type="number" step="0.01" className="form-control" placeholder="Cuota (opcional)" value={line.odds} onChange={e => updateLine(idx, 'odds', e.target.value)} />
                  </div>
                  <div className="col-md-2 text-end">
                    <button onClick={() => removeLine(idx)} className="btn btn-outline-danger btn-sm">Quitar</button>
                  </div>
                </div>
              ))}
              <button onClick={addLine} className="btn btn-outline-primary btn-sm mt-2">+ Agregar Apuesta</button>
            </div>
          </div>

          <div className="text-end mb-5">
            <button onClick={handleSavePick} className="btn btn-success btn-lg">Publicar pick</button>
          </div>
        </>
      )}
    </div>
  );
}