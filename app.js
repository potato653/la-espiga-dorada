// 18. Comentarios de clientes (locales + JSON, publicados ahí mismo)
const STORAGE_COMENTARIOS = "espiga:comentarios";
let comentarios = [
  { nombre: "Valeria R.", texto: "La hogaza de masa madre tiene una corteza increíble. Ya es mi parada de cada sábado.", estrellas: 5 },
  { nombre: "Carlos M.", texto: "Apartar para recoger en barra y pasar sin filas es una maravilla. El pan sale calientito.", estrellas: 5 },
  { nombre: "Elena G.", texto: "Me encanta ver cómo trabajan la masa. Se nota el cariño en cada pieza.", estrellas: 5 }
];
let indiceResena = 0;
let pausaResena = false;

function cargarComentariosGuardados() {
  try {
    const guardados = JSON.parse(localStorage.getItem(STORAGE_COMENTARIOS) || "[]");
    if (Array.isArray(guardados) && guardados.length) {
      comentarios = [...guardados, ...comentarios];
    }
  } catch (e) { /* sin almacenamiento */ }
}

function guardarComentarioLocal(nuevo) {
  try {
    const actuales = JSON.parse(localStorage.getItem(STORAGE_COMENTARIOS) || "[]");
    actuales.unshift(nuevo);
    localStorage.setItem(STORAGE_COMENTARIOS, JSON.stringify(actuales.slice(0, 20)));
  } catch (e) { /* sin almacenamiento */ }
}

function pintarResena(i, animar) {
  const n = comentarios.length;
  indiceResena = (i + n) % n;
  const c = comentarios[indiceResena];
  const caja = $("resena");
  const pintar = () => {
    $("resena-texto").textContent = c.texto || "";
    $("resena-nombre").textContent = c.nombre || "";
    $("resena-avatar").textContent = String(c.nombre || "?").trim().charAt(0).toUpperCase();
    const e = Math.max(0, Math.min(5, Number(c.estrellas) || 5));
    $("resena-estrellas").textContent = "★".repeat(e) + "☆".repeat(5 - e);
    $("resena-estrellas").setAttribute("aria-label", `${e} de 5 estrellas`);
    document.querySelectorAll("#resena-puntos button").forEach((b, k) => b.setAttribute("aria-selected", String(k === indiceResena)));
  };
  const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (animar && !reducido && caja) {
    caja.classList.add("cambia");
    setTimeout(() => { pintar(); caja.classList.remove("cambia"); }, 300);
  } else pintar();
}

function renderizarPuntosResenas() {
  const puntos = $("resena-puntos");
  if (!puntos) return;
  puntos.innerHTML = comentarios.map((_, k) => `<button type="button" aria-label="Comentario ${k + 1}" aria-selected="false"></button>`).join("");
  puntos.querySelectorAll("button").forEach((b, k) => b.addEventListener("click", () => pintarResena(k, true)));
}

function configurarComentarios() {
  cargarComentariosGuardados();
  const caja = $("resena");
  if (!caja || !comentarios.length) return;

  renderizarPuntosResenas();
  $("resena-prev")?.addEventListener("click", () => pintarResena(indiceResena - 1, true));
  $("resena-sig")?.addEventListener("click", () => pintarResena(indiceResena + 1, true));
  pintarResena(0, false);

  const form = $("form-comentario");
  const err = $("comentario-error");
  const btnToggle = $("btn-toggle-comentario");
  const btnCancelar = $("btn-cancelar-comentario");

  function alternarFormComentario(forzarEstado) {
    if (!form || !btnToggle) return;
    const abrir = typeof forzarEstado === "boolean" ? forzarEstado : form.classList.contains("hidden");
    form.classList.toggle("hidden", !abrir);
    btnToggle.setAttribute("aria-expanded", String(abrir));
    if (abrir) $("comentario-nombre")?.focus();
  }

  btnToggle?.addEventListener("click", () => alternarFormComentario());
  btnCancelar?.addEventListener("click", () => alternarFormComentario(false));

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (err) err.classList.add("hidden");
    const nombre = $("comentario-nombre")?.value.trim() || "";
    const texto = $("comentario-texto")?.value.trim() || "";
    const estrellas = Number($("comentario-estrellas")?.value || 5);
    if (!nombre || !texto) {
      if (err) {
        err.textContent = "Escribe tu nombre y tu comentario antes de publicar.";
        err.classList.remove("hidden");
      }
      return;
    }
    const nuevo = { nombre, texto, estrellas };
    comentarios.unshift(nuevo);
    guardarComentarioLocal(nuevo);
    renderizarPuntosResenas();
    pintarResena(0, true);
    form.reset();
    alternarFormComentario(false);
    mostrarToast("¡Gracias! Tu comentario ya quedó publicado.");
  });

  let x0 = null;
  caja.addEventListener("pointerdown", (e) => { x0 = e.clientX; });
  caja.addEventListener("pointerup", (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) pintarResena(indiceResena + (dx < 0 ? 1 : -1), true);
  });
  const seccion = $("comentarios");
  ["mouseenter", "focusin"].forEach((ev) => seccion?.addEventListener(ev, () => { pausaResena = true; }));
  ["mouseleave", "focusout"].forEach((ev) => seccion?.addEventListener(ev, () => { pausaResena = false; }));
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && comentarios.length > 1) {
    setInterval(() => { if (!pausaResena && !document.hidden) pintarResena(indiceResena + 1, true); }, 7000);
  }
}
