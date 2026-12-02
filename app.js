"use strict";
const STORE = "cantera.academia.demo.v3";
const today = Liga.today(),
  currentMonth = today.slice(0, 7);
let state;
try {
  const restored = JSON.parse(localStorage.getItem(STORE));
  if (restored?.version === 3) state = restored;
} catch {}
state ??= demoState(today);
const ui = {
  page: "Resumen",
  month: currentMonth,
  day: today,
  rosterCat: "",
  attendanceCat: "",
  rankCat: "",
  payFilter: "",
  search: "",
  tour: "Calendario",
  week: null,
  waPlayer: null,
};
const navGroups = [
  [
    "ACADEMIA",
    [
      ["Resumen", "grid"],
      ["Jugadores", "people"],
      ["Mensualidades", "wallet"],
      ["Asistencia", "clip"],
      ["WhatsApp", "chat"],
    ],
  ],
  [
    "COMPETENCIA",
    [
      ["Torneo", "cup"],
      ["Tabla de posiciones", "table"],
      ["Ranking", "rank"],
    ],
  ],
];
const categories = ["Sub-9", "Sub-11", "Sub-13", "Sub-15", "Sub-17", "Libre"];
const positions = [
  "Portero",
  "Portera",
  "Defensa",
  "Mediocampista",
  "Delantero",
  "Delantera",
];
function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify(state));
  } catch {
    if (!$(".sync-warn")) {
      const n = document.createElement("div");
      n.className = "sync-warn";
      n.textContent =
        "El navegador no permite guardar los cambios. Se conservarán mientras mantengas abierta esta pestaña.";
      document.querySelector("main").prepend(n);
    }
  }
}
const player = (id) => state.players.find((p) => p.id === id);
const nameOf = (id, fallback = "Por definir") =>
  state.tournament.teams.find((t) => t.id === id)?.name || fallback;
const paid = (p) => Liga.paid(state, p.id, ui.month);
const due = (p) => Math.max(0, Liga.fee(p, ui.month) - paid(p));
function categorySelect(field, value) {
  return `<label>Categoría<select data-ui="${field}">${options([["", "Todas las categorías"], ...categories], value)}</select></label>`;
}
const byCat = (field) =>
  state.players.filter((p) => !ui[field] || p.category === ui[field]);
function nav() {
  return navGroups
    .map(
      ([title, links]) =>
        `<div class="nav-caption">${title}</div>${links.map(([label, ico]) => `<button data-page="${label}" class="${label === ui.page ? "current" : ""}" ${label === ui.page ? 'aria-current="page"' : ""}>${icon(ico, 19)}${label}</button>`).join("")}`,
    )
    .join("");
}
function clearMenu() {
  document.body.classList.remove("menu-open");
  $("#veil").hidden = true;
  $("#menu").setAttribute("aria-expanded", "false");
}
function go(page) {
  ui.page = page;
  clearMenu();
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
  $("#app").focus({ preventScroll: true });
}
function render() {
  $("#nav").innerHTML = nav();
  $("#crumb").textContent = ui.page;
  const views = {
    Resumen: dashboard,
    Jugadores: roster,
    Mensualidades: billing,
    Asistencia: attendance,
    WhatsApp: whatsapp,
    Torneo: tournamentView,
    "Tabla de posiciones": standingsView,
    Ranking: ranking,
  };
  $("#app").innerHTML = views[ui.page]();
}
const sectionBtn = (label, page) => btn(label, `data-page="${page}"`, "link");
function metric(ico, label, value, detail) {
  return `<div class="panel metric"><div class="met-top"><i>${icon(ico, 17)}</i>${esc(label)}</div><div class="value">${esc(value)}</div><small>${esc(detail)}</small></div>`;
}
function upcoming() {
  const t = state.tournament;
  return t.games
    .concat(Liga.bracket(t))
    .filter((m) => !m.score)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        a.time.localeCompare(b.time) ||
        a.field.localeCompare(b.field),
    );
}
function dashboard() {
  const t = state.tournament,
    fixtures = upcoming(),
    next = fixtures[0],
    pending = state.players.filter(due).sort((a, b) => due(b) - due(a));
  const totalPaid = state.payments
      .filter((p) => p.month === ui.month)
      .reduce((v, p) => v + p.cents, 0),
    champ = Liga.winner(Liga.bracket(t).at(-1));
  const course = next
    ? next.phase === "Liga"
      ? "Jornada " +
        next.round +
        " de " +
        Liga.analyze(t.teams.length, t.weeks, t.legs, t.cap).rounds
      : next.phase
    : "Torneo concluido";
  const fixtureRows = fixtures
    .slice(0, 3)
    .map(
      (m) =>
        `<div class="fixture"><div class="duel"><b>${esc(nameOf(m.a, m.labelA))} <span class="versus">vs.</span> ${esc(nameOf(m.b, m.labelB))}</b><small>${esc(shortDay(m.date, { weekday: "short", day: "numeric", month: "short" }))} · ${esc(m.field)}</small></div><time>${esc(m.time)}</time></div>`,
    )
    .join("");
  return (
    head(
      "Panel de la academia",
      shortDay(today, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      btn("Pasar lista", 'data-page="Asistencia"', "btn", "clip"),
    ) +
    `<section class="hero"><div class="hero-content"><span class="kicker">${icon("cup", 16)} ${champ ? "Torneo concluido" : "Torneo activo"}</span><h2>${esc(t.title)}</h2><p>${esc(course)} · ${t.teams.length} equipos · ${champ ? "Campeón: " + esc(nameOf(champ)) : t.weeks + " semanas"}</p>${btn(next ? "Ver próxima jornada" : "Ver fase final", 'data-action="nextWeek"', "btn lime", "cal")}</div>${tactics()}</section>
    <section class="metrics" aria-label="Indicadores de la academia">${metric("people", "Jugadores", state.players.length, new Set(state.players.map((p) => p.category)).size + " categorías")}${metric("coin", "Cobrado", money(totalPaid), monthName(ui.month))}${metric("wallet", "Por cobrar", money(pending.reduce((s, p) => s + due(p), 0)), pending.length + " con saldo pendiente")}${metric("pitch", "Liga disputada", t.games.filter((m) => m.score).length + " / " + t.games.length, "Partidos con resultado")}</section>
    <div class="two"><section class="panel">${panelHead("Mensualidades pendientes", sectionBtn("Ver cobros", "Mensualidades"), monthName(ui.month))}${table(
      ["Jugador", "Saldo", ""],
      pending
        .slice(0, 4)
        .map(
          (p) =>
            `<tr><td>${playerTag(p)}</td><td class="score">${money(due(p))}</td><td>${btn("Abonar", `data-payment="${p.id}"`, "link")}</td></tr>`,
        ),
      "Las mensualidades del periodo están cubiertas.",
    )}</section>
    <section class="panel">${panelHead("Próximos partidos", btn("Calendario", 'data-action="nextWeek"', "link"), t.title)}<div class="fixtures">${fixtureRows || '<p class="empty">Se jugaron todos los encuentros.</p>'}</div></section></div>`
  );
}
function roster() {
  return (
    head(
      "Jugadores",
      "Plantel, posición en la cancha y contacto de cada familia.",
      btn("Nuevo jugador", 'data-edit="new"', "btn primary", "plus"),
    ) +
    `<div class="toolbar"><label>Buscar jugador<input type="search" data-search value="${esc(ui.search)}" placeholder="Nombre o equipo"></label>${categorySelect("rosterCat", ui.rosterCat)}</div><section class="panel" id="roster-table">${rosterTable()}</section>`
  );
}
function rosterTable() {
  const query = Liga.valueKey(ui.search);
  return table(
    ["Jugador", "Equipo", "Posición", "Tutor", ""],
    byCat("rosterCat")
      .filter((p) => Liga.valueKey(p.name + " " + p.team).includes(query))
      .map(
        (p) =>
          `<tr><td>${playerTag(p)}</td><td>${esc(p.team)}</td><td>${esc(p.pos)}</td><td>${esc(p.parent)}</td><td>${btn("Editar", `data-edit="${p.id}"`, "link", "edit")}</td></tr>`,
      ),
  );
}
function playerModal(id) {
  const p = player(id) || {
    name: "",
    category: "Sub-13",
    team: state.tournament.teams[0].name,
    pos: "Delantero",
    shirt: 9,
    parent: "",
    phone: "",
    rates: [],
  };
  const teams = [
    ...new Set([
      ...state.tournament.teams.map((t) => t.name),
      ...state.players.map((p) => p.team),
    ]),
  ];
  showModal(
    id === "new" ? "Nuevo jugador" : "Editar ficha",
    `<form id="player-form" data-id="${esc(id)}" class="form-grid">
    <label class="field">Nombre del jugador<input required maxlength="70" name="name" value="${esc(p.name)}"></label>
    <div class="small-grid"><label class="field">Categoría<select name="category">${options(categories, p.category)}</select></label>
      <label class="field">Dorsal<input type="number" required min="1" max="99" name="shirt" value="${p.shirt}"></label></div>
    <div class="small-grid"><label class="field">Equipo<input list="team-list" name="team" maxlength="60" required value="${esc(p.team)}"><datalist id="team-list">${teams.map((t) => `<option value="${esc(t)}"></option>`).join("")}</datalist></label>
      <label class="field">Posición<select name="pos">${options(positions, p.pos)}</select></label></div>
    <label class="field">Nombre del padre, madre o tutor<input name="parent" required maxlength="70" value="${esc(p.parent)}"></label>
    <label class="field">WhatsApp con código de país (opcional)<input name="phone" type="tel" maxlength="23" placeholder="+52 …" value="${esc(p.phone)}"></label>
    <label class="field">Cuota mensual desde ${esc(monthName(currentMonth))} (MXN)<input name="fee" type="number" step="0.01" min="0" max="99999" required value="${id === "new" ? 650 : Liga.fee(p, currentMonth) / 100}"></label>
    ${errorBox}${formActions("Guardar ficha")}</form>`,
  );
}
function newPlayerId() {
  if (typeof globalThis.crypto?.randomUUID === "function")
    return "p-" + globalThis.crypto.randomUUID();
  // Una intranet por HTTP también puede registrar jugadores. La clave identifica fichas locales.
  const prefix = "p-local-" + Date.now().toString(36) + "-";
  let number = 1;
  while (player(prefix + number)) number++;
  return prefix + number;
}
function savePlayer(form) {
  const d = new FormData(form),
    read = (k) => String(d.get(k) || "").trim(),
    id = form.dataset.id === "new" ? newPlayerId() : form.dataset.id;
  if (!read("name") || !read("team") || !read("parent"))
    return formError("Escribe el nombre del jugador, del equipo y del tutor.");
  const phone = read("phone")
    .replace(/[\s()-]/g, "")
    .replace(/^\+/, "");
  if (read("phone") && !/^\d{10,15}$/.test(phone))
    return formError(
      "Ingresa el teléfono con código de país, entre 10 y 15 dígitos.",
    );
  const cents = Math.round(Number(d.get("fee")) * 100),
    old = player(id),
    previous = old ? Liga.fee(old, currentMonth) : null;
  const p = old || { id, rates: [] };
  if (cents < Liga.paid(state, id, currentMonth))
    return formError(
      "La cuota de este mes no puede quedar por debajo del importe ya pagado.",
    );
  if (previous !== cents) {
    p.rates = p.rates.filter((r) => r.from !== currentMonth);
    p.rates.push({ from: currentMonth, cents });
  }
  Object.assign(p, {
    name: read("name"),
    team: read("team"),
    parent: read("parent"),
    pos: read("pos"),
    category: read("category"),
    shirt: Number(d.get("shirt")),
    phone,
  });
  if (!old) state.players.push(p);
  save();
  closeModal();
  render();
  toast("Ficha guardada.");
}
function billing() {
  const list = state.players.filter(
    (p) => Liga.fee(p, ui.month) > 0 || paid(p) > 0,
  );
  const shown = list.filter(
    (p) =>
      ui.payFilter === "" ||
      (ui.payFilter === "saldo" ? due(p) > 0 : due(p) === 0),
  );
  return (
    head(
      "Mensualidades",
      "Registra pagos completos o abonos en pesos mexicanos.",
    ) +
    `<div class="toolbar"><label>Periodo<input type="month" required data-ui="month" value="${ui.month}"></label><label>Estado<select data-ui="payFilter">${options(
      [
        ["", "Todos"],
        ["saldo", "Con saldo"],
        ["cubierto", "Al corriente"],
      ],
      ui.payFilter,
    )}</select></label></div>
    <div class="stats-line"><span>Cuotas <b>${money(list.reduce((s, p) => s + Liga.fee(p, ui.month), 0))}</b></span><span>Cobrado <b>${money(list.reduce((s, p) => s + paid(p), 0))}</b></span><span>Pendiente <b>${money(list.reduce((s, p) => s + due(p), 0))}</b></span></div>
    <section class="panel">${table(
      ["Jugador", "Cuota", "Pagado", "Saldo", "Estado", ""],
      shown.map(
        (p) =>
          `<tr><td>${playerTag(p)}</td><td>${money(Liga.fee(p, ui.month))}</td><td>${money(paid(p))}</td><td class="score">${money(due(p))}</td><td>${!due(p) ? badge("Cubierto", "green") : paid(p) ? badge("Parcial", "gold") : badge("Pendiente", "red")}</td><td class="act-cell"><div class="act-pair">${due(p) ? btn("Abonar", `data-payment="${p.id}"`, "link") : ""}${btn("Historial", `data-history="${p.id}"`, "link")}</div></td></tr>`,
      ),
      "No hay cuotas con este filtro y periodo.",
    )}</section>`
  );
}
function paymentModal(id) {
  const p = player(id);
  showModal(
    "Registrar pago",
    `<p>${esc(p.name)} · ${esc(monthName(ui.month))}</p><div class="notice">Saldo pendiente <b>${money(due(p))} MXN</b></div>
   <form id="pay-form" data-id="${id}" class="form-grid"><label class="field">Importe (MXN)<input name="amount" type="number" step="0.01" min="0.01" max="${due(p) / 100}" value="${due(p) / 100}" required></label><div class="small-grid"><label class="field">Forma de pago<select name="method">${options(["Efectivo", "Transferencia", "Tarjeta"])}</select></label><label class="field">Fecha de pago<input name="date" type="date" value="${today}" required></label></div>${errorBox}${formActions("Registrar pago")}</form>`,
  );
}
function savePayment(form) {
  const p = player(form.dataset.id),
    d = new FormData(form),
    cents = Math.round(Number(d.get("amount")) * 100);
  if (!Number.isInteger(cents) || cents <= 0 || cents > due(p))
    return formError(
      "El importe debe estar entre un centavo y el saldo pendiente.",
    );
  state.payments.push({
    id: p.id,
    cents,
    month: ui.month,
    method: d.get("method"),
    date: d.get("date"),
  });
  save();
  closeModal();
  render();
  toast("Pago registrado. El saldo está actualizado.");
}
function historyModal(id) {
  const p = player(id),
    list = state.payments
      .filter((x) => x.id === id && x.month === ui.month)
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date));
  showModal(
    "Historial de pagos",
    `<p>${esc(p.name)} · ${esc(monthName(ui.month))}</p><ul class="value-list">${list.map((x) => `<li><b>${money(x.cents)} MXN</b> · ${esc(x.method)}<span>${esc(shortDay(x.date, { day: "numeric", month: "long", year: "numeric" }))}</span></li>`).join("") || "<li>Sin pagos en este periodo.</li>"}</ul><div class="notice">Saldo pendiente <b>${money(due(p))} MXN</b></div><div class="actions">${btn("Cerrar", "data-close")}${due(p) ? btn("Recordar por WhatsApp", `data-remind="${id}"`, "btn primary", "chat") : ""}</div>`,
  );
}
const marks = ["Presente", "Falta", "Justificada"];
function attendance() {
  const list = byCat("attendanceCat"),
    saved = state.attendance[ui.day] || {},
    present = list.filter((p) => saved[p.id] === "Presente").length,
    marked = list.filter((p) => saved[p.id]).length;
  return (
    head(
      "Asistencia",
      "Elige una fecha y marca el estado de cada jugador. Cada marca se guarda al tocarla.",
    ) +
    `<div class="toolbar"><label>Fecha de entrenamiento<input type="date" required data-ui="day" value="${ui.day}"></label>${categorySelect("attendanceCat", ui.attendanceCat)}<span class="with-count">${present} presentes · ${list.length - marked} sin marcar</span></div>
    <section class="panel">${table(
      ["Jugador", "Equipo", "Asistencia"],
      list.map(
        (p) =>
          `<tr><td>${playerTag(p)}</td><td>${esc(p.team)}</td><td><div class="tag-row">${marks.map((s) => `<button class="chip" data-mark="${p.id}" data-value="${s}" aria-pressed="${saved[p.id] === s}">${s}</button>`).join("")}</div></td></tr>`,
      ),
    )}</section>`
  );
}
function ranking() {
  const t = state.tournament,
    g = Liga.goals(t),
    list = byCat("rankCat").sort(
      (a, b) =>
        (g[b.id] || 0) - (g[a.id] || 0) || a.name.localeCompare(b.name, "es"),
    );
  let prev = -1,
    place = 0;
  return (
    head(
      "Ranking de jugadores",
      "Goles de liga y finales de " +
        t.title +
        ". Los penales de desempate se excluyen.",
    ) +
    `<div class="toolbar">${categorySelect("rankCat", ui.rankCat)}</div><section class="panel">${table(
      ["Lugar", "Jugador", "Equipo", "Posición", "Goles", "Asistencia¹"],
      list.map((p, i) => {
        const num = g[p.id] || 0;
        if (prev !== num) {
          place = i + 1;
          prev = num;
        }
        const sessions = Object.values(state.attendance)
            .map((d) => d[p.id])
            .filter(Boolean),
          per = sessions.length
            ? Math.round(
                (sessions.filter((v) => v === "Presente").length * 100) /
                  sessions.length,
              ) + "%"
            : "Sin lista";
        return `<tr><td class="rank-no">${place}</td><td>${playerTag(p)}</td><td>${esc(p.team)}</td><td>${esc(p.pos)}</td><td class="posscore">${num}</td><td>${per}</td></tr>`;
      }),
    )}</section><p class="footnote">¹ Porcentaje de entrenamientos con registro en los que estuvo presente. Los goles se asignan al capturar un marcador.</p>`
  );
}
const templates = [
  "Mensualidad",
  "Próximo partido",
  "Entrenamiento",
  "Mensaje libre",
];
function materializeText(p, type) {
  const team = state.tournament.teams.find(
      (t) => Liga.valueKey(t.name) === Liga.valueKey(p.team),
    ),
    m = team && upcoming().find((m) => m.a === team.id || m.b === team.id);
  if (type === "Mensualidad")
    return due(p)
      ? `Hola, ${p.parent}. La mensualidad de ${p.name} de ${monthName(ui.month)} tiene un saldo de ${money(due(p))} MXN. ¿Nos confirmas cuándo podrías cubrirlo? Gracias. — Academia Cantera`
      : `Hola, ${p.parent}. La mensualidad de ${p.name} de ${monthName(ui.month)} está cubierta. ¡Gracias! — Academia Cantera`;
  if (type === "Próximo partido")
    return m
      ? `Hola, ${p.parent}. El próximo partido de ${p.name} con ${p.team} es contra ${nameOf(m.a === team.id ? m.b : m.a)}, el ${shortDay(m.date, { weekday: "long", day: "numeric", month: "long" })} a las ${m.time} en ${m.field}. Favor de llegar 20 minutos antes. — Academia Cantera`
      : `Hola, ${p.parent}. Aún no hay un próximo partido confirmado para ${p.team}. Te avisaremos en cuanto tengamos fecha. — Academia Cantera`;
  if (type === "Entrenamiento")
    return `Hola, ${p.parent}. Para el próximo entrenamiento de ${p.name}, favor de llevar agua y uniforme. Si va a faltar, avísanos por este medio. — Academia Cantera`;
  return "";
}
function whatsapp() {
  const p =
      player(ui.waPlayer) ||
      state.players.find((p) => due(p) > 0) ||
      state.players[0],
    drafts = state.drafts.slice().reverse().slice(0, 8);
  return (
    head(
      "WhatsApp para padres",
      "Revisa el texto y confirma el envío en WhatsApp.",
    ) +
    `<div class="two"><section class="panel pad"><form id="wa-form" class="form-grid"><label class="field">Familia<select name="player">${options(
      state.players.map((p) => [p.id, p.parent + " · " + p.name]),
      p.id,
    )}</select></label><label class="field">Tipo de aviso<select name="template">${options(templates, "Mensualidad")}</select></label><label class="field">Mensaje<textarea name="text" rows="6" maxlength="3000" required>${esc(materializeText(p, "Mensualidad"))}</textarea></label><p class="note">Periodo de cobro: ${esc(monthName(ui.month))}. Puedes cambiarlo en Mensualidades.</p>${errorBox}<div><button class="btn primary">${icon("chat", 17)} Revisar mensaje</button></div></form></section>
    <section class="panel">${panelHead("Últimos borradores", "", "Mensajes preparados en esta demo.")}<div class="pad" style="padding-top:0">${drafts.length ? `<ul class="value-list">${drafts.map((d) => `<li><b>${esc(d.parent)}</b> · ${esc(d.template)}<span class="text-block">${esc(d.text)}</span></li>`).join("")}</ul>` : '<p class="empty">Aún no has preparado mensajes.</p>'}</div></section></div>`
  );
}
function updateWa(form) {
  const p = player(form.elements.player.value);
  ui.waPlayer = p.id;
  form.elements.text.value = materializeText(p, form.elements.template.value);
}
function showDraft(form) {
  const p = player(form.elements.player.value),
    message = form.elements.text.value.trim();
  if (!message) return formError("Escribe el mensaje que quieres enviar.");
  state.drafts.push({
    parent: p.parent,
    template: form.elements.template.value,
    text: message,
  });
  save();
  const url =
    "https://wa.me/" + (p.phone || "") + "?text=" + encodeURIComponent(message);
  showModal(
    "Revisar mensaje",
    `<p>Para <b>${esc(p.parent)}</b> · ${esc(p.name)}</p><div class="notice text-block">${esc(message)}</div><p class="note">${p.phone ? "Se abrirá el chat del número +" + esc(p.phone) + "." : "Esta ficha no tiene teléfono. Elige el contacto del tutor al abrir WhatsApp."} El envío se confirma allí.</p><div class="actions">${btn("Volver al texto", "data-close")}<a class="btn primary" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon("chat", 17)} Abrir WhatsApp</a></div>`,
  );
}
document.addEventListener("contextmenu", (e) => {
  e.preventDefault();
});

// 2. Deshabilitar atajos de teclado para inspeccionar
document.addEventListener("keydown", (e) => {
  //Deshabilitar F12
  if (e.key === "F12") {
    e.preventDefault();
  }

  // Deshabilitar Ctrl+Shift+I (Inspeccionar), Ctrl+Shift+J (Consola), Ctrl+Shift+C (Elemento)
  if (
    e.ctrlKey &&
    e.shiftKey &&
    ["I", "J", "C", "i", "j", "c"].includes(e.key)
  ) {
    e.preventDefault();
  }

  // Deshabilitar Cmd+Option+I / Cmd+Option+J en macOS
  if (e.metaKey && e.altKey && ["I", "J", "C", "i", "j", "c"].includes(e.key)) {
    e.preventDefault();
  }

  // Deshabilitar Ctrl+U / Cmd+U (Ver código fuente)
  if ((e.ctrlKey || e.metaKey) && ["U", "u"].includes(e.key)) {
    e.preventDefault();
  }
});
