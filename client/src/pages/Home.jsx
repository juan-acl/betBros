import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
// import { Link } from 'react-router-dom'; // Descomenta esto cuando configuremos el Router

const TSDB_KEY = import.meta.env.VITE_THESPORTSDB_KEY || '011602';
const TSDB_BASE = `https://www.thesportsdb.com/api/v1/json/${TSDB_KEY}`;

const LEAGUES = [
  { name: 'Premier League', id: 4328 },
  { name: 'La Liga', id: 4335 },
  { name: 'Champions League', id: 4480 },
  { name: 'Europa League', id: 4481 },
  { name: 'Serie A', id: 4332 },
  { name: 'Bundesliga', id: 4331 },
  { name: 'Ligue 1', id: 4334 },
  { name: 'Liga Portuguesa', id: 4344 },
  { name: 'MLS', id: 4346 },
  { name: 'Liga MX', id: 4350 },
  { name: 'Brasileirao', id: 4351 },
];

export default function Home() {
  // Estados para los Partidos
  const [activeTab, setActiveTab] = useState('hoy');
  const [matchesToday, setMatchesToday] = useState([]);
  const [matchesTomorrow, setMatchesTomorrow] = useState([]);
  const [loadingMatches, setLoadingMatches] = useState(true);

  // Estados para la Tabla de Posiciones
  const [selectedLeague, setSelectedLeague] = useState(LEAGUES[0]);
  const [standings, setStandings] = useState([]);
  const [loadingStandings, setLoadingStandings] = useState(true);

  // Helper para formatear hora
  const fmtTime = (iso) => {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch { return ''; }
  };

  // Efecto para cargar los PARTIDOS (se ejecuta al montar y cada 30s)
  useEffect(() => {
    const fetchMatches = async () => {
      try {
        const now = new Date();
        const dateToday = now.toISOString().split('T')[0]; // yyyy-mm-dd
        
        const tm = new Date(now);
        tm.setDate(now.getDate() + 1);
        const dateTomorrow = tm.toISOString().split('T')[0];

        const [resToday, resTomorrow] = await Promise.all([
          fetch(`${TSDB_BASE}/eventsday.php?d=${dateToday}&s=Soccer`).then(r => r.json()),
          fetch(`${TSDB_BASE}/eventsday.php?d=${dateTomorrow}&s=Soccer`).then(r => r.json())
        ]);

        // Filtrar solo las ligas que nos interesan
        const leagueIds = LEAGUES.map(l => String(l.id));
        const passes = (e) => leagueIds.includes(String(e.idLeague));

        setMatchesToday(resToday.events ? resToday.events.filter(passes) : []);
        setMatchesTomorrow(resTomorrow.events ? resTomorrow.events.filter(passes) : []);
      } catch (error) {
        console.error("Error cargando partidos:", error);
      } finally {
        setLoadingMatches(false);
      }
    };

    fetchMatches();
    const interval = setInterval(fetchMatches, 30000); // Auto-refresh cada 30s
    return () => clearInterval(interval); // Limpiamos el intervalo al desmontar
  }, []);

  // Efecto para cargar la TABLA DE POSICIONES (se ejecuta cuando cambia selectedLeague)
  useEffect(() => {
    const fetchStandings = async () => {
      setLoadingStandings(true);
      try {
        const url = `${TSDB_BASE}/lookuptable.php?l=${selectedLeague.id}`;
        const res = await fetch(url).then(r => r.json());
        
        let tableData = res.table || res.standings || [];
        setStandings(tableData);
      } catch (error) {
        console.error("Error cargando tabla:", error);
        setStandings([]);
      } finally {
        setLoadingStandings(false);
      }
    };

    fetchStandings();
  }, [selectedLeague]);

  // Función para renderizar los partidos agrupados por liga
  const renderMatchesList = (events) => {
    if (loadingMatches) return <div className="text-muted">Cargando partidos...</div>;
    if (!events.length) return <div className="text-muted">No hay partidos listados para las ligas seleccionadas.</div>;

    // Agrupar por liga
    const byLeague = events.reduce((acc, ev) => {
      const lid = ev.idLeague;
      if (!acc[lid]) acc[lid] = { name: ev.strLeague, rows: [] };
      acc[lid].rows.push(ev);
      return acc;
    }, {});

    return Object.values(byLeague).map(group => (
      <div key={group.name} className="mb-3">
        <div className="fw-semibold mb-2">{group.name}</div>
        <div className="list-group list-group-flush">
          {group.rows.map(ev => {
            const kickoffISO = ev.dateEvent && ev.strTime ? `${ev.dateEvent}T${ev.strTime}Z` : null;
            return (
              <div key={ev.idEvent} className="d-flex align-items-center justify-content-between py-2 border-bottom">
                <div className="d-flex align-items-center gap-2">
                  {ev.strHomeTeamBadge && <img src={ev.strHomeTeamBadge} alt="" width="24" height="24" />}
                  <strong>{ev.strHomeTeam}</strong>
                  <span className="text-muted">vs</span>
                  <strong>{ev.strAwayTeam}</strong>
                  {ev.strAwayTeamBadge && <img src={ev.strAwayTeamBadge} alt="" width="24" height="24" />}
                </div>
                <div className="text-nowrap">
                  {ev.intHomeScore != null && ev.intAwayScore != null ? (
                    <span className="badge bg-dark">{ev.intHomeScore} - {ev.intAwayScore}</span>
                  ) : (
                    <span className="text-muted">{fmtTime(kickoffISO)}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    ));
  };

  return (
    <div className="container py-5">
      {/* HEADER WIDGET */}
      <div className="p-5 shadow rounded-3 mb-4 tile-teal bg-white">
        <h1 className="h3 mb-4">Bienvenido</h1>
        <div className="d-flex flex-wrap gap-3">
          {/* Aquí usaremos <Link to="/picks"> cuando configuremos el router */}
          <Link to="/picks" className="btn btn-outline-secondary btn-lg">
            Consultar picks
          </Link>
          
          {/* Aquí conectamos tu nueva ventana */}
          <Link to="/picks/create" className="btn btn-primary btn-lg">
            Crear pick
          </Link>
        </div>
      </div>

      {/* MATCHES WIDGET */}
      <div className="p-4 shadow rounded-3 mb-4 tile-teal bg-white">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <h2 className="h5 mb-0">Partidos</h2>
          <small className="text-muted">Auto-actualiza cada 30s</small>
        </div>

        {/* Custom Tabs en React */}
        <ul className="nav nav-tabs" role="tablist">
          <li className="nav-item">
            <button 
              className={`nav-link ${activeTab === 'hoy' ? 'active' : ''}`} 
              onClick={() => setActiveTab('hoy')}
            >
              Hoy
            </button>
          </li>
          <li className="nav-item">
            <button 
              className={`nav-link ${activeTab === 'manana' ? 'active' : ''}`} 
              onClick={() => setActiveTab('manana')}
            >
              Mañana
            </button>
          </li>
        </ul>

        <div className="tab-content border-start border-end border-bottom rounded-bottom p-3">
          {activeTab === 'hoy' && renderMatchesList(matchesToday)}
          {activeTab === 'manana' && renderMatchesList(matchesTomorrow)}
        </div>
      </div>

      {/* STANDINGS WIDGET */}
      <div className="p-4 shadow rounded-3 tile-teal bg-white">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <h2 className="h5 mb-0">Tabla de posiciones</h2>
          <div className="d-flex flex-wrap gap-2">
            {LEAGUES.map(league => (
              <button
                key={league.id}
                className={`btn btn-sm ${selectedLeague.id === league.id ? 'btn-primary' : 'btn-outline-primary'}`}
                onClick={() => setSelectedLeague(league)}
              >
                {league.name}
              </button>
            ))}
          </div>
        </div>

        {loadingStandings ? (
          <div className="text-muted">Cargando tabla…</div>
        ) : standings.length === 0 ? (
          <div className="alert alert-warning mb-0">
            No se encontró tabla para esta competición.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>#</th><th>Equipo</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>GF</th><th>GC</th><th>Pts</th>
                </tr>
              </thead>
              <tbody>
                {standings.map((t, idx) => (
                  <tr key={t.idTeam || idx}>
                    <td className="text-muted">{t.intRank ?? (idx + 1)}</td>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        {t.strTeamBadge && <img src={t.strTeamBadge} alt="" width="20" height="20" />}
                        <span>{t.strTeam}</span>
                      </div>
                    </td>
                    <td>{t.intPlayed}</td>
                    <td>{t.intWin}</td>
                    <td>{t.intDraw}</td>
                    <td>{t.intLoss}</td>
                    <td>{t.intGoalsFor}</td>
                    <td>{t.intGoalsAgainst}</td>
                    <td className="fw-semibold">{t.intPoints}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}