const API_BASE = "https://www.thesportsdb.com/api/v1/json/123";

const formBusqueda = document.getElementById("formBusqueda");
const inputEquipo = document.getElementById("inputEquipo");
const estadoMensaje = document.getElementById("estadoMensaje");
const perfilClub = document.getElementById("perfilClub");
const seccionPlantel = document.getElementById("seccionPlantel");
const grillaJugadores = document.getElementById("grillaJugadores");
const filtrosPosicion = document.getElementById("filtrosPosicion");

const btnVerShortlist = document.getElementById("btnVerShortlist");
const btnCerrarShortlist = document.getElementById("btnCerrarShortlist");
const panelShortlist = document.getElementById("panelShortlist");
const listaShortlist = document.getElementById("listaShortlist");
const contadorShortlist = document.getElementById("contadorShortlist");

let plantelActual = [];
let filtroActivo = "ALL";
let shortlist = JSON.parse(localStorage.getItem("scouting_shortlist")) || [];

actualizarContadorShortlist();

// Eventos de búsqueda
formBusqueda.addEventListener("submit", (e) => {
  e.preventDefault();
  const termino = inputEquipo.value.trim();
  if (termino) buscarEquipoYPlantel(termino);
});

document.querySelectorAll(".tag-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const equipo = btn.dataset.team;
    inputEquipo.value = equipo;
    buscarEquipoYPlantel(equipo);
  });
});

// Filtros de posición
filtrosPosicion.addEventListener("click", (e) => {
  if (!e.target.classList.contains("filter-btn")) return;

  document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
  e.target.classList.add("active");
  filtroActivo = e.target.dataset.pos;
  renderizarJugadores();
});

// Shortlist UI
btnVerShortlist.addEventListener("click", () => {
  panelShortlist.classList.remove("hidden");
  renderizarShortlist();
  panelShortlist.scrollIntoView({ behavior: "smooth" });
});

btnCerrarShortlist.addEventListener("click", () => {
  panelShortlist.classList.add("hidden");
});

function mostrarEstado(texto) {
  estadoMensaje.textContent = texto;
  estadoMensaje.classList.remove("hidden");
}

function ocultarEstado() {
  estadoMensaje.classList.add("hidden");
}

async function buscarEquipoYPlantel(nombreEquipo) {
  mostrarEstado(`Buscando información de "${nombreEquipo}"...`);
  perfilClub.classList.add("hidden");
  seccionPlantel.classList.add("hidden");

  try {
    // 1. Buscar datos del club
    const resEquipo = await fetch(
      `${API_BASE}/searchteams.php?t=${encodeURIComponent(nombreEquipo)}`
    );
    if (!resEquipo.ok) throw new Error("No se pudo conectar con la API.");

    const dataEquipo = await resEquipo.json();
    const club = dataEquipo.teams?.[0];

    if (!club) {
      mostrarEstado(`No se encontraron resultados para "${nombreEquipo}". Probá con el nombre oficial del club.`);
      return;
    }

    renderizarClub(club);

    // 2. Buscar jugadores del club usando su idTeam
    const resJugadores = await fetch(
      `${API_BASE}/lookup_all_players.php?id=${encodeURIComponent(club.idTeam)}`
    );
    const dataJugadores = await resJugadores.json();

    plantelActual = dataJugadores.player || [];
    filtroActivo = "ALL";
    document.querySelectorAll(".filter-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.pos === "ALL");
    });

    ocultarEstado();
    seccionPlantel.classList.remove("hidden");
    renderizarJugadores();
  } catch (error) {
    mostrarEstado(`Error al consultar los datos: ${error.message}`);
  }
}

function renderizarClub(club) {
  const escudo = club.strBadge || club.strLogo || "";
  const descripcion = club.strDescriptionES || club.strDescriptionEN || "Sin descripción institucional disponible.";

  perfilClub.innerHTML = `
    <img class="club-badge" src="${escudo}" alt="Escudo de ${club.strTeam}" />
    <div>
      <h2>${club.strTeam}</h2>
      <div class="club-meta">
        <span><strong>Liga:</strong> ${club.strLeague || "N/D"}</span>
        <span><strong>Estadio:</strong> ${club.strStadium || "N/D"}</span>
        <span><strong>Fundación:</strong> ${club.intFormedYear || "N/D"}</span>
        <span><strong>País:</strong> ${club.strCountry || "N/D"}</span>
      </div>
      <p class="club-desc">${descripcion}</p>
    </div>
  `;
  perfilClub.classList.remove("hidden");
}

function normalizarPosicion(pos) {
  if (!pos) return "Other";
  const p = pos.toLowerCase();
  if (p.includes("goalkeeper") || p.includes("keeper")) return "Goalkeeper";
  if (p.includes("back") || p.includes("defender")) return "Defender";
  if (p.includes("midfield") || p.includes("wing")) return "Midfielder";
  if (p.includes("forward") || p.includes("striker") || p.includes("attacker")) return "Forward";
  return "Other";
}

function calcularEdad(fechaNac) {
  if (!fechaNac) return "N/D";
  const hoy = new Date();
  const nac = new Date(fechaNac);
  if (isNaN(nac)) return "N/D";
  let edad = hoy.getFullYear() - nac.getFullYear();
  const mes = hoy.getMonth() - nac.getMonth();
  if (mes < 0 || (mes === 0 && hoy.getDate() < nac.getDate())) edad--;
  return `${edad} años`;
}

function renderizarJugadores() {
  const filtrados = plantelActual.filter((jug) => {
    if (filtroActivo === "ALL") return true;
    return normalizarPosicion(jug.strPosition) === filtroActivo;
  });

  if (filtrados.length === 0) {
    grillaJugadores.innerHTML = `<p style="color: var(--text-muted);">No hay jugadores registrados en esta categoría.</p>`;
    return;
  }

  grillaJugadores.innerHTML = filtrados
    .map((jug) => {
      const foto = jug.strCutout || jug.strThumb || "https://via.placeholder.com/80/071120/d4af37?text=SP";
      const guardado = shortlist.some((item) => item.idPlayer === jug.idPlayer);

      return `
        <article class="player-card">
          <div>
            <div class="player-top">
              <img class="player-avatar" src="${foto}" alt="${jug.strPlayer}" />
              <div>
                <div class="player-name">${jug.strPlayer}</div>
                <div class="player-pos">${jug.strPosition || "Sin posición"}</div>
              </div>
            </div>
            <div class="player-details">
              <span><strong>Nacionalidad:</strong> ${jug.strNationality || "N/D"}</span>
              <span><strong>Edad:</strong> ${calcularEdad(jug.dateBorn)}</span>
              <span><strong>Altura:</strong> ${jug.strHeight || "N/D"}</span>
            </div>
          </div>
          <button
            type="button"
            class="btn-scout ${guardado ? "saved" : ""}"
            onclick="toggleShortlist('${jug.idPlayer}')"
          >
            ${guardado ? "En seguimiento ✓" : "+ Agregar a seguimiento"}
          </button>
        </article>
      `;
    })
    .join("");
}

function toggleShortlist(idPlayer) {
  const existe = shortlist.some((item) => item.idPlayer === idPlayer);

  if (existe) {
    shortlist = shortlist.filter((item) => item.idPlayer !== idPlayer);
  } else {
    const jugador = plantelActual.find((j) => j.idPlayer === idPlayer);
    if (jugador) {
      shortlist.push({
        idPlayer: jugador.idPlayer,
        strPlayer: jugador.strPlayer,
        strPosition: jugador.strPosition || "N/D",
        strTeam: jugador.strTeam || "Club",
      });
    }
  }

  localStorage.setItem("scouting_shortlist", JSON.stringify(shortlist));
  actualizarContadorShortlist();
  renderizarJugadores();
  if (!panelShortlist.classList.contains("hidden")) renderizarShortlist();
}

function actualizarContadorShortlist() {
  contadorShortlist.textContent = shortlist.length;
}

function renderizarShortlist() {
  if (shortlist.length === 0) {
    listaShortlist.innerHTML = `<p style="color: var(--text-muted);">Todavía no agregaste jugadores a tu lista de seguimiento.</p>`;
    return;
  }

  listaShortlist.innerHTML = shortlist
    .map(
      (item) => `
      <div class="shortlist-row">
        <div>
          <strong>${item.strPlayer}</strong> &bull; ${item.strPosition} (${item.strTeam})
        </div>
        <button type="button" class="tag-btn" onclick="toggleShortlist('${item.idPlayer}')">
          Quitar
        </button>
      </div>
    `
    )
    .join("");
}
