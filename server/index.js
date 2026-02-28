// server/index.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

BigInt.prototype.toJSON = function () {
  return this.toString();
};

// Middlewares
app.use(cors()); // Permite que tu frontend en React se conecte sin bloqueos
app.use(express.json()); // Permite recibir datos en formato JSON

// Ruta de prueba para verificar que la base de datos responde
app.get('/api/test', async (req, res) => {
  try {
    // Vamos a intentar contar cuántas ligas tienes en la base de datos
    const leaguesCount = await prisma.league.count();
    res.json({ 
      message: '¡Servidor Node.js funcionando a la perfección!',
      ligasEncontradas: leaguesCount 
    });
  } catch (error) {
    console.error("Error conectando a la base de datos:", error);
    res.status(500).json({ error: 'Error de conexión a la base de datos' });
  }
});

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Clave secreta para firmar los tokens (Idealmente guárdala en tu archivo .env como JWT_SECRET)
const JWT_SECRET = process.env.JWT_SECRET || "mi_clave_secreta_super_segura_picksapp";

// --- Endpoint POST para Login ---
app.post('/api/login', async (req, res) => {
  try {
    const { user, pass } = req.body;
    console.log(`\n--- INTENTO DE LOGIN ---`);
    console.log(`1. Usuario intentando entrar: ${user}`);

    if (!user || !pass) {
      return res.status(400).json({ error: 'El usuario y contraseña son requeridos' });
    }

    const foundUser = await prisma.user.findFirst({
      where: {
        OR: [
          { username: user },
          { email: user }
        ]
      },
      include: { role: true }
    });

    if (!foundUser) {
      console.log(`❌ 2. ERROR: Usuario no encontrado en la base de datos de MariaDB`);
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    console.log(`✔ 2. ÉXITO: Usuario encontrado en BD: ${foundUser.username}`);
    console.log(`   Hash guardado en BD: ${foundUser.password_hash}`);

    // Reemplazamos el prefijo de PHP ($2y$) por el estándar de Node ($2a$) sobre la marcha para evitar incompatibilidades
    const nodeCompatibleHash = foundUser.password_hash.replace(/^\$2y\$/, '$2a$');

    const isPasswordValid = await bcrypt.compare(pass, nodeCompatibleHash);
    
    if (!isPasswordValid) {
      console.log(`❌ 3. ERROR: La contraseña escrita NO coincide con el Hash`);
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    console.log(`✔ 3. ÉXITO: Contraseña correcta. Generando Token...`);

    const token = jwt.sign(
      { id: foundUser.id, username: foundUser.username, role: foundUser.role.name },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      message: 'Login exitoso',
      token: token,
      user: { id: foundUser.id, username: foundUser.username, role: foundUser.role.name }
    });

  } catch (error) {
    console.error("❌ ERROR GORDO:", error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// --- GET: Obtener todas las ligas ---
app.get('/api/leagues', async (req, res) => {
  try {
    const leagues = await prisma.league.findMany({
      orderBy: { name: 'asc' }
    });
    res.json({ response: leagues });
  } catch (error) {
    console.error("Error cargando ligas:", error);
    res.status(500).json({ error: 'Error al obtener ligas' });
  }
});

// --- GET: Obtener equipos de una liga ---
app.get('/api/teams/:leagueId', async (req, res) => {
  try {
    const leagueId = parseInt(req.params.leagueId);
    
    // Buscamos los equipos que pertenecen a esta liga en la tabla pivote (league_teams)
    const leagueTeams = await prisma.leagueTeam.findMany({
      where: { league_id: leagueId },
      include: { team: true }
    });
    
    // Extraemos solo la información del equipo y la ordenamos
    const teams = leagueTeams
      .map(lt => lt.team)
      .sort((a, b) => a.name.localeCompare(b.name));
      
    res.json({ response: teams });
  } catch (error) {
    console.error("Error cargando equipos:", error);
    res.status(500).json({ error: 'Error al obtener equipos' });
  }
});

// --- POST: Guardar un nuevo Pick ---
app.post('/api/picks', async (req, res) => {
  try {
    // 1. Extraer quién es el usuario desde el Token
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'No autorizado' });
    const decoded = jwt.verify(token, JWT_SECRET);
    const userId = decoded.id;

    const data = req.body;

    // 2. Transacción de Prisma: Guardar el Pick, sus líneas y sus muestras todo a la vez
    const newPick = await prisma.pick.create({
      data: {
        user_id: userId,
        league_id: parseInt(data.league_id),
        home_team_id: parseInt(data.home_team_id),
        away_team_id: parseInt(data.away_team_id),
        match_date: new Date(data.match_datetime),
        note: data.note || '',
        
        // --- TODOS LOS PROMEDIOS DEL LOCAL ---
        avg_home_goals_for: data.averages.home.goals_for,
        avg_home_goals_against: data.averages.home.goals_against,
        avg_home_shots: data.averages.home.shots,
        avg_home_shots_ot: data.averages.home.shots_ot,
        avg_home_corners: data.averages.home.corners,
        avg_home_yellow: data.averages.home.yellow,
        avg_home_red: data.averages.home.red,

        // --- TODOS LOS PROMEDIOS DEL VISITANTE ---
        avg_away_goals_for: data.averages.away.goals_for,
        avg_away_goals_against: data.averages.away.goals_against,
        avg_away_shots: data.averages.away.shots,
        avg_away_shots_ot: data.averages.away.shots_ot,
        avg_away_corners: data.averages.away.corners,
        avg_away_yellow: data.averages.away.yellow,
        avg_away_red: data.averages.away.red,

        // --- PROMEDIOS GLOBALES (AMBOS) ---
        avg_both_goals_for: data.averages.both.goals_for,
        avg_both_goals_against: data.averages.both.goals_against,
        
        // Relaciones: Crear las líneas y muestras
        lines: {
          create: data.lines.map(line => ({
            label: line.label,
            value_str: line.value,
            odds: line.odds ? parseFloat(line.odds) : null
          }))
        },
        teamSamples: {
          create: [
            ...data.samples.home.map((s, i) => ({ 
              team_id: parseInt(data.home_team_id), 
              sample_index: i + 1,
              goals_for: s.goals_for, goals_against: s.goals_against,
              shots: s.shots, shots_ot: s.shots_ot,
              corners: s.corners, yellow: s.yellow, red: s.red
            })),
            ...data.samples.away.map((s, i) => ({ 
              team_id: parseInt(data.away_team_id), 
              sample_index: i + 1,
              goals_for: s.goals_for, goals_against: s.goals_against,
              shots: s.shots, shots_ot: s.shots_ot,
              corners: s.corners, yellow: s.yellow, red: s.red
            }))
          ]
        }
      }
    });

    res.json({ ok: true, pick_id: newPick.id });
  } catch (error) {
    console.error("Error guardando pick:", error);
    res.status(500).json({ error: 'Error al guardar el pick en la BD' });
  }
});
// --- POST: Resolver un Pick ---
app.post('/api/picks/resolve', async (req, res) => {
  try {
    // 1. Verificar el usuario (Token)
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'No autorizado' });
    const decoded = jwt.verify(token, JWT_SECRET);
    const userId = decoded.id;

    const { pick_id, score_home, score_away, total_goals, status, comment, lines } = req.body;

    // 2. Buscar el pick original para validar y calcular ganancias
    const pick = await prisma.pick.findUnique({ where: { id: pick_id } });
    if (!pick) return res.status(404).json({ error: 'Pick no encontrado' });

    if (pick.resolved) {
      return res.status(400).json({ error: 'Este pick ya fue resuelto anteriormente.' });
    }

    // 3. Cálculo básico de ganancias (Profit Delta)
    let profit_delta = 0;
    if (pick.bet_enabled && pick.bet_stake) {
      const stake = parseFloat(pick.bet_stake);
      const gain = parseFloat(pick.bet_potential_gain || 0);
      
      if (status === 'WIN') {
        profit_delta = gain - stake; // Ganancia neta
      } else if (status === 'LOSS') {
        profit_delta = -stake; // Pérdida de lo apostado
      }
    }

    // 4. Formatear las líneas en el JSON exacto que espera tu vista (details_json)
    const detailsObj = {};
    if (lines && Array.isArray(lines)) {
      lines.forEach(ln => {
        // Tu PHP esperaba un objeto donde la llave es el ID de la línea
        detailsObj[ln.id] = { 
          hit: ln.hit === '1' ? 1 : 0, 
          real: ln.real 
        };
      });
    }
    // Agregamos el comentario al final del JSON
    if (comment) detailsObj.comment = comment;

    // 5. TRANSACCIÓN: Guardar todo de un solo golpe
// 5. TRANSACCIÓN: Guardar todo de un solo golpe
    const [newResolution, updatedPick] = await prisma.$transaction([
      // A. Crear la resolución
      prisma.pickResolution.create({
        data: {
          pick_id: pick_id,
          user_id: userId,
          status: status,
          score_home: score_home,
          score_away: score_away,
          total_goals: total_goals,
          profit_delta: profit_delta,
          loyalty_delta: 0, 
          details_json: JSON.stringify(detailsObj)
        },
        // EVITAMOS EL ERROR: Le pedimos que solo devuelva el ID al terminar
        select: { id: true } 
      }),
      // B. Actualizar el Pick a Resuelto
      prisma.pick.update({
        where: { id: pick_id },
        data: {
          resolved: true,
          result_status: status,
          resolved_at: new Date()
        },
        // EVITAMOS EL ERROR: Le pedimos que solo devuelva el ID al terminar
        select: { id: true }
      })
    ]);

    res.json({ ok: true, message: 'Pick resuelto con éxito' });

  } catch (error) {
    console.error("Error resolviendo pick:", error);
    res.status(500).json({ error: 'Error interno al guardar la resolución' });
  }
});
// --- GET: Listar picks con filtros ---
app.get('/api/picks', async (req, res) => {
  try {
    const { from, to, user, league } = req.query;
    
    // Armamos el objeto "where" dinámicamente como hacías en PHP
    let whereClause = {};

    if (from || to) {
      whereClause.created_at = {};
      // Agregamos las horas para abarcar todo el día (como tu '00:00:00' y '23:59:59')
      if (from) whereClause.created_at.gte = new Date(`${from}T00:00:00.000Z`);
      if (to) whereClause.created_at.lte = new Date(`${to}T23:59:59.999Z`);
    }

    if (user) {
      // Prisma permite buscar dentro de las relaciones fácilmente
      whereClause.user = { username: { contains: user } }; 
    }

    if (league) {
      whereClause.league_id = parseInt(league);
    }

    // Buscamos en la base de datos
    // Buscamos en la base de datos
    const picks = await prisma.pick.findMany({
      where: whereClause,
      orderBy: { created_at: 'desc' },
      take: 100, // Límite de 100 como en tu código original
      
      // --- EL BYPASS ESTÁ AQUÍ ---
      // Usamos 'select' en lugar de 'include' para traer SOLO lo que usamos
      // y omitimos 'result_status' para que Prisma no explote.
      select: {
        id: true,
        match_date: true,
        created_at: true,
        user: { select: { username: true } },
        league: { select: { name: true } },
        home_team: { select: { name: true } },
        away_team: { select: { name: true } },
        resolutions: { orderBy: { created_at: 'desc' }, take: 1 }
      }
    });

    

    res.json({ response: picks });
  } catch (error) {
    console.error("Error buscando picks:", error);
    res.status(500).json({ error: 'Error al obtener la lista de picks' });
  }
});

// --- GET: Leer un Pick completo por su ID ---
// --- GET: Leer un Pick completo por su ID ---
app.get('/api/picks/:id', async (req, res) => {
  try {
    const pickId = parseInt(req.params.id);
    const pick = await prisma.pick.findUnique({
      where: { id: pickId },
      // BYPASS: Usamos 'select' en lugar de 'include' para traer solo las columnas
      // que React necesita, ignorando 'result_status' para evitar el crash del ENUM.
      select: {
        id: true,
        user_id: true,
        league_id: true,
        home_team_id: true,
        away_team_id: true,
        match_date: true,
        note: true,
        bet_enabled: true,
        bet_stake: true,
        bet_odds: true,
        bet_potential_gain: true,
        
        // Traemos las relaciones
        user: { select: { username: true, role: { select: { name: true } } } },
        league: true,
        home_team: true,
        away_team: true,
        teamSamples: true,
        resolutions: { orderBy: { created_at: 'desc' }, take: 1 },
        
        // Ignoramos la columna 'status' de las líneas también
        lines: {
          select: {
            id: true,
            label: true,
            value_str: true,
            odds: true
          }
        }
      }
    });

    if (!pick) return res.status(404).json({ error: 'Pick no encontrado' });
    res.json(pick);
  } catch (error) {
    console.error("Error leyendo pick:", error);
    res.status(500).json({ error: 'Error al obtener el pick' });
  }
});

// Levantar el servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});