let datosNegocio = null;
let catalogoProductos = [];
let carritoPedido = [];
let favoritos = new Set();
let filtroFavs = false;
let slotsRecoleccion = [];

const COSTO_ENVIO_PASTEL = 45;
const COSTO_ENVIO_PICKUP = 45;

const PRECIOS_PASTEL = {
  "tres-leches": { label: "Tres Leches Clásico", chico: 320, mediano: 460, grande: 580 },
  "chocolate-belga": { label: "Chocolate Belga", chico: 350, mediano: 495, grande: 620 },
  "zanahoria-nuez": { label: "Zanahoria con Nueces", chico: 340, mediano: 480, grande: 600 },
  "fresa-crema": { label: "Fresa con Crema", chico: 330, mediano: 470, grande: 590 }
};

const HORARIOS_DEFAULT = {
  "1": { "dia": "Lunes", "abierto": true, "apertura": "07:00", "cierre": "21:00" },
  "2": { "dia": "Martes", "abierto": true, "apertura": "07:00", "cierre": "21:00" },
  "3": { "dia": "Miércoles", "abierto": true, "apertura": "07:00", "cierre": "21:00" },
  "4": { "dia": "Jueves", "abierto": true, "apertura": "07:00", "cierre": "21:00" },
  "5": { "dia": "Viernes", "abierto": true, "apertura": "07:00", "cierre": "21:30" },
  "6": { "dia": "Sábado", "abierto": true, "apertura": "07:30", "cierre": "21:30" },
  "0": { "dia": "Domingo", "abierto": true, "apertura": "08:00", "cierre": "15:00" }
};

const HORARIOS_RECOLECCION_DEFAULT = [
  "08:30 - 09:00",
  "09:30 - 10:00",
  "11:30 - 12:00",
  "16:30 - 17:00",
  "17:30 - 18:00"
];

const $ = (id) => document.getElementById(id);

document.addEventListener("DOMContentLoaded", async () => {
  iniciarIntro();
  cargarFavoritos();
  activarNavidad();
  activarVaporHero();
  activarReveal();
  configurarFavoritosYVisor();
  configurarCarritoPanel();
  configurarComentarios();
  await cargarDatos();
  configurarFechaMinima();
  configurarFechaRecoleccionMinima();
  configurarCotizadorPasteles();
  configurarEntregaPastel();
  configurarFormulario();
  configurarPedidoBarra();
  renderizarCarritoPedido();
  activarAnimacionesTaller();
});

function activarReveal() {
  const els = document.querySelectorAll(".reveal");
  if (!els.length) return;
  document.documentElement.classList.add("reveal-on");
  if (!("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("visible"));
    return;
  }
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  els.forEach((el) => obs.observe(el));
}

function escaparHTML(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// 1. Cargar productos, horarios y horarios de recolección desde el JSON
async function cargarDatos() {
  try {
    const respuesta = await fetch("productos.json", { cache: "no-store" });
    if (!respuesta.ok) throw new Error("No se pudo cargar productos.json");
    const data = await respuesta.json();

    datosNegocio = data.negocio || {};
    catalogoProductos = Array.isArray(data.productos) ? data.productos : [];
    if (Array.isArray(data.comentarios) && data.comentarios.length) {
      comentarios = data.comentarios;
      cargarComentariosGuardados();
      renderizarPuntosResenas();
      pintarResena(0, false);
    }

    const telefono = String(datosNegocio.telefonoWhatsApp || datosNegocio.whatsapp || "527979760526").replace(/\D/g, "") || "527979760526";
    datosNegocio.telefonoWhatsApp = telefono;

    renderizarProductos(productosVisibles());
    renderizarDestacados();
    renderizarCarruselHero3D();
    actualizarFavsUI();

    const horariosActivos = datosNegocio.horarios || HORARIOS_DEFAULT;
    const direccionActiva = datosNegocio.direccion || "Calle 71 Ote. 1413, Loma Linda, Puebla";

    renderizarHorarios(horariosActivos, direccionActiva);
    actualizarEstadoAbierto(horariosActivos);
    cargarHorariosRecoleccion(data.horariosRecoleccion || data.horariosPickUp || HORARIOS_RECOLECCION_DEFAULT);
    actualizarEnlacesWhatsApp(telefono);
  } catch (error) {
    console.error("Error cargando datos:", error);
    const grid = document.getElementById("grid-productos");
    if (grid) {
      grid.innerHTML = `<p class="text-red-600">No se pudieron cargar los productos. Recarga la página.</p>`;
    }
    renderizarHorarios(HORARIOS_DEFAULT, "Calle 71 Ote. 1413, Loma Linda, Puebla");
    actualizarEstadoAbierto(HORARIOS_DEFAULT);
    cargarHorariosRecoleccion(HORARIOS_RECOLECCION_DEFAULT);
    actualizarEnlacesWhatsApp("527979760526");
  }
}

// 2. Renderizar tarjetas de productos
function renderizarProductos(productos) {
  const contenedor = document.getElementById("grid-productos");
  if (!contenedor) return;

  const telefono = datosNegocio?.telefonoWhatsApp || "527979760526";

  if (!productos.length) {
    contenedor.innerHTML = filtroFavs
      ? `<p class="col-span-full text-stone-500 py-10 text-center">Aún no tienes favoritos. Toca el ♥ de cualquier pan para guardarlo aquí.</p>`
      : "";
    return;
  }

  contenedor.innerHTML = productos.map((prod) => {
    const nombreSeguro = escaparHTML(prod.nombre);
    const categoriaSegura = escaparHTML(prod.categoria);
    const descripcionSegura = escaparHTML(prod.descripcion);
    const imagenSegura = escaparHTML(prod.imagen);
    const precioNum = Number(prod.precio) || 0;
    const mensajeDirecto = encodeURIComponent(
      `Hola, me gustaría preguntar disponibilidad de: ${prod.nombre}`
    );

    return `
      <article class="card-editorial bg-white dark:bg-stone-800 rounded-2xl shadow-sm border border-amber-100 dark:border-stone-700 overflow-hidden flex flex-col">
        <div class="foto-zoom">
          <button type="button" class="foto-btn" data-ver-id="${Number(prod.id)}" aria-label="Ver ${nombreSeguro} de cerca">
            <img
          src="${imagenSegura}"
          alt="${nombreSeguro}"
          width="600"
          height="400"
          referrerpolicy="no-referrer"
          onerror="this.onerror=null;this.src='data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22600%22 height=%22400%22><rect width=%22100%25%22 height=%22100%25%22 fill=%22%23ebe6dc%22/><text x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 fill=%22%234a3723%22 font-family=%22sans-serif%22 font-size=%2224%22>La Espiga Dorada</text></svg>';"
          class="foto-img w-full h-48 object-cover"
        />
            <span class="foto-lupa" aria-hidden="true">🔍 Ver de cerca</span>
          </button>
          <button type="button" class="btn-fav" data-fav-id="${Number(prod.id)}" aria-pressed="${favoritos.has(Number(prod.id))}" aria-label="Favorito: ${nombreSeguro}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
          </button>
        </div>
        <div class="p-5 flex-1 flex flex-col justify-between">
          <div>
            <span class="text-xs font-semibold text-trigo-700 dark:text-amber-400 uppercase tracking-wide">${categoriaSegura}</span>
            <h3 class="text-lg font-bold text-stone-900 dark:text-white mt-1">${nombreSeguro}</h3>
            <p class="text-sm text-stone-600 dark:text-stone-300 mt-1">${descripcionSegura}</p>
          </div>
          <div class="mt-4 pt-3 border-t border-stone-100 dark:border-stone-700 flex items-center justify-between gap-2">
            <span class="text-xl font-extrabold text-trigo-800 dark:text-amber-300">$${precioNum} MXN</span>
            <div class="flex items-center gap-3">
              <button
                type="button"
                data-add-id="${Number(prod.id)}"
                class="btn-minimal text-xs font-semibold px-3 py-1.5 rounded-lg"
              >
                + Apartar
              </button>
              <a
                href="https://wa.me/${telefono}?text=${mensajeDirecto}"
                target="_blank"
                rel="noopener noreferrer"
                class="text-sm font-semibold text-green-700 dark:text-green-400 hover:underline"
              >
                Pedir →
              </a>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join("");

  enlazarAcciones(contenedor);
}

function enlazarAcciones(contenedor) {
  contenedor.querySelectorAll("[data-add-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.getAttribute("data-add-id"));
      const producto = catalogoProductos.find((p) => Number(p.id) === id);
      if (producto) agregarAlCarritoPedido(producto, btn);
    });
  });

  contenedor.querySelectorAll("[data-ver-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const producto = catalogoProductos.find((p) => Number(p.id) === Number(btn.getAttribute("data-ver-id")));
      if (producto) abrirVisor(producto, btn.querySelector("img"));
    });
  });

  contenedor.querySelectorAll("[data-fav-id]").forEach((btn) => {
    btn.addEventListener("click", () => alternarFavorito(btn.getAttribute("data-fav-id"), btn));
  });
}

// 3. Renderizar lista de horarios en la sección de Ubicación
function renderizarHorarios(horarios, direccion) {
  const lista = document.getElementById("lista-horarios");
  const ordenDias = ["1", "2", "3", "4", "5", "6", "0"];

  if (lista) {
    lista.innerHTML = ordenDias.map((clave) => {
      const h = horarios[clave];
      if (!h) return "";
      const textoHorario = h.abierto ? `${escaparHTML(h.apertura)} - ${escaparHTML(h.cierre)}` : "Cerrado";
      return `
        <li class="py-2 flex justify-between text-sm">
          <span class="font-semibold">${escaparHTML(h.dia)}</span>
          <span>${textoHorario}</span>
        </li>
      `;
    }).join("");
  }

  const elDireccion = document.getElementById("texto-direccion");
  if (elDireccion && direccion) {
    elDireccion.textContent = `📍 Dirección: ${direccion}`;
  }
}

// 4. Calcular en tiempo real si está "Abierto ahora" o "Cerrado"
function actualizarEstadoAbierto(horarios) {
  const badge = document.getElementById("estado-negocio");
  if (!badge) return;

  const ahora = new Date();
  const diaSemana = ahora.getDay().toString();
  const horarioHoy = horarios[diaSemana];

  if (!horarioHoy || !horarioHoy.abierto) {
    mostrarCerrado(badge, "Cerrado hoy");
    return;
  }

  const [horaAp, minAp] = String(horarioHoy.apertura || "07:00").split(":").map(Number);
  const [horaCi, minCi] = String(horarioHoy.cierre || "21:00").split(":").map(Number);

  const minutosActuales = ahora.getHours() * 60 + ahora.getMinutes();
  const minutosApertura = horaAp * 60 + minAp;
  const minutosCierre = horaCi * 60 + minCi;

  if (minutosActuales >= minutosApertura && minutosActuales < minutosCierre) {
    badge.textContent = `🟢 Abierto ahora (cierra ${horarioHoy.cierre})`;
    badge.className = "text-xs sm:text-sm font-semibold px-3 py-1 rounded-full bg-green-100 text-green-900 dark:bg-green-900/50 dark:text-green-200";
  } else {
    mostrarCerrado(badge, `🔴 Cerrado (abre ${horarioHoy.apertura})`);
  }
}

function mostrarCerrado(elemento, texto) {
  elemento.textContent = texto;
  elemento.className = "text-xs sm:text-sm font-semibold px-3 py-1 rounded-full bg-red-100 text-red-900 dark:bg-red-900/50 dark:text-red-200";
}

// 5. Configurar fecha mínima (+48 horas / 2 días) para pasteles
function configurarFechaMinima() {
  const inputFecha = document.getElementById("fecha-entrega");
  if (!inputFecha) return;

  const en48Horas = new Date(Date.now() + 48 * 60 * 60 * 1000);
  const localISO = new Date(en48Horas.getTime() - en48Horas.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
  inputFecha.min = localISO;
}

// 5b. Configurar fecha mínima para recoger/envío (hoy)
function configurarFechaRecoleccionMinima() {
  const inputRecoleccion = document.getElementById("fecha-pickup");
  if (!inputRecoleccion) return;

  const hoy = new Date();
  const hoyISO = new Date(hoy.getTime() - hoy.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
  inputRecoleccion.min = hoyISO;
}

// 5c. Cotizador y tipo de entrega de pasteles
function obtenerTipoEntregaPastel() {
  const marcado = document.querySelector('input[name="tipo-entrega-pastel"]:checked');
  return marcado?.value === "domicilio" ? "domicilio" : "tienda";
}

function calcularCotizacionPastel() {
  const sabor = document.getElementById("pastel-sabor")?.value || "";
  const tamano = document.getElementById("pastel-tamano")?.value || "";
  const tipoEntrega = obtenerTipoEntregaPastel();
  const precioEl = document.getElementById("cotizacion-precio");
  const detalleEl = document.getElementById("cotizacion-detalle");
  if (!precioEl || !detalleEl) return null;

  const infoSabor = PRECIOS_PASTEL[sabor];
  if (!infoSabor || !infoSabor[tamano]) {
    precioEl.textContent = "Selecciona sabor y tamaño";
    detalleEl.textContent = `Recoger en tienda: $0 · Envío a domicilio: +$${COSTO_ENVIO_PASTEL} MXN.`;
    return null;
  }

  const base = Number(infoSabor[tamano]) || 0;
  const envio = tipoEntrega === "domicilio" ? COSTO_ENVIO_PASTEL : 0;
  const total = base + envio;
  const etiquetasTam = {
    chico: "Chico (10 personas)",
    mediano: "Mediano (20 personas)",
    grande: "Grande (30 personas)"
  };
  const etiquetaEntrega = tipoEntrega === "domicilio"
    ? `Envío a domicilio (+$${envio})`
    : "Recoger en tienda";

  precioEl.textContent = `$${total} MXN`;
  detalleEl.textContent = `${infoSabor.label} · ${etiquetasTam[tamano]} · ${etiquetaEntrega}`;
  return {
    base,
    envio,
    total,
    tipoEntrega,
    labelSabor: infoSabor.label,
    labelTamano: etiquetasTam[tamano]
  };
}

function configurarCotizadorPasteles() {
  const panel = document.getElementById("panel-form-pastel");
  const btnAbrir = document.getElementById("btn-abrir-pastel");
  const btnCerrar = document.getElementById("btn-cerrar-pastel");

  const alternarPanel = (forzar) => {
    if (!panel) return;
    const abrir = typeof forzar === "boolean" ? forzar : panel.classList.contains("hidden");
    panel.classList.toggle("hidden", !abrir);
    btnAbrir?.setAttribute("aria-expanded", String(abrir));
    if (abrir) {
      panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  btnAbrir?.addEventListener("click", () => alternarPanel());
  btnCerrar?.addEventListener("click", () => alternarPanel(false));

  document.getElementById("pastel-sabor")?.addEventListener("change", calcularCotizacionPastel);
  document.getElementById("pastel-tamano")?.addEventListener("change", calcularCotizacionPastel);

  document.querySelectorAll("[data-elegir-sabor]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sel = document.getElementById("pastel-sabor");
      if (sel) sel.value = btn.getAttribute("data-elegir-sabor") || "";
      calcularCotizacionPastel();
      alternarPanel(true);
    });
  });

  document.getElementById("btn-cotizar-pastel")?.addEventListener("click", () => {
    const err = document.getElementById("form-error");
    const cot = calcularCotizacionPastel();
    if (!cot) {
      if (err) {
        err.textContent = "Elige primero un sabor y un tamaño para cotizar el precio.";
        err.classList.remove("hidden");
      }
      return;
    }
    if (err) err.classList.add("hidden");
    mostrarToast(`Cotización: ${cot.labelSabor} (${cot.labelTamano}) → $${cot.total} MXN`);
  });

  calcularCotizacionPastel();
}

function configurarEntregaPastel() {
  const campoDir = document.getElementById("campo-direccion-pastel");
  const radios = document.querySelectorAll('input[name="tipo-entrega-pastel"]');

  const sync = () => {
    const esDomicilio = obtenerTipoEntregaPastel() === "domicilio";
    campoDir?.classList.toggle("hidden", !esDomicilio);
    calcularCotizacionPastel();
  };

  radios.forEach((r) => r.addEventListener("change", sync));
  sync();
}

// 6. Validar formulario de pasteles y abrir WhatsApp
function configurarFormulario() {
  const form = document.getElementById("form-pastel");
  const cajaError = document.getElementById("form-error");
  if (!form || !cajaError) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    cajaError.classList.add("hidden");

    const nombre = document.getElementById("cliente-nombre")?.value.trim() || "";
    const fechaStr = document.getElementById("fecha-entrega")?.value || "";
    const sabor = document.getElementById("pastel-sabor")?.value || "";
    const tamano = document.getElementById("pastel-tamano")?.value || "";
    const notas = document.getElementById("pastel-notas")?.value.trim() || "";
    const cot = calcularCotizacionPastel();
    const direccion = document.getElementById("direccion-entrega-pastel")?.value.trim() || "";

    if (!nombre || !fechaStr || !sabor || !tamano) {
      mostrarError("Por favor completa todos los campos obligatorios (*).");
      return;
    }

    if (cot?.tipoEntrega === "domicilio" && !direccion) {
      mostrarError("Escribe la dirección para el envío a domicilio.");
      return;
    }

    const fechaSeleccionada = new Date(fechaStr);
    const ahora = new Date();
    const diferenciaHoras = (fechaSeleccionada - ahora) / (1000 * 60 * 60);

    if (isNaN(fechaSeleccionada.getTime()) || diferenciaHoras < 48) {
      mostrarError("Por favor elige una fecha con al menos 2 días de anticipación para poder preparar tu pastel con calma.");
      return;
    }

    const fechaFormateada = fechaSeleccionada.toLocaleString("es-MX", {
      dateStyle: "medium",
      timeStyle: "short"
    });

    const mensaje = [
      "Hola *Panadería La Espiga Dorada*, quiero encargar un pastel:",
      `• *Nombre:* ${nombre}`,
      `• *Fecha:* ${fechaFormateada}`,
      `• *Sabor:* ${cot ? cot.labelSabor : sabor}`,
      `• *Tamaño:* ${cot ? cot.labelTamano : tamano}`,
      cot ? `• *Entrega:* ${cot.tipoEntrega === "domicilio" ? `Envío a domicilio (+$${cot.envio} MXN)` : "Recoger en tienda ($0)"}` : null,
      cot?.tipoEntrega === "domicilio" ? `• *Dirección:* ${direccion}` : null,
      cot ? `• *Total estimado:* $${cot.total} MXN` : null,
      notas ? `• *Notas:* ${notas}` : null
    ].filter(Boolean).join("\n");

    const telefono = datosNegocio?.telefonoWhatsApp || "527979760526";
    const urlWhatsApp = `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;

    window.open(urlWhatsApp, "_blank", "noopener,noreferrer");
  });

  function mostrarError(msg) {
    cajaError.textContent = msg;
    cajaError.classList.remove("hidden");
  }
}

// 7. Carrito y confirmación (recoger en tienda o envío a domicilio)
function obtenerTipoEntregaPickup() {
  const marcado = document.querySelector('input[name="tipo-entrega-pickup"]:checked');
  return marcado?.value === "domicilio" ? "domicilio" : "tienda";
}

function agregarAlCarritoPedido(producto, origen) {
  const existente = carritoPedido.find((item) => Number(item.id) === Number(producto.id));
  if (existente) {
    existente.cantidad += 1;
  } else {
    carritoPedido.push({ ...producto, cantidad: 1 });
  }
  renderizarCarritoPedido();
  volarAlCarrito(origen);
  mostrarToast(`${producto.nombre} agregado a tu pedido`);
}

function cambiarCantidadPedido(id, delta) {
  carritoPedido = carritoPedido
    .map((item) => Number(item.id) === Number(id) ? { ...item, cantidad: item.cantidad + delta } : item)
    .filter((item) => item.cantidad > 0);
  renderizarCarritoPedido();
}

function renderizarCarritoPedido() {
  actualizarCarritoUI();
  const contenedor = document.getElementById("resumen-carrito");
  if (!contenedor) return;

  if (carritoPedido.length === 0) {
    contenedor.innerHTML = `<p class="text-stone-500 text-sm">Aún no has agregado piezas del catálogo. Usa "+ Apartar" en cualquier pan.</p>`;
    return;
  }

  const subtotal = carritoPedido.reduce((sum, item) => sum + (Number(item.precio) || 0) * item.cantidad, 0);
  const esDomicilio = obtenerTipoEntregaPickup() === "domicilio";
  const envio = esDomicilio ? COSTO_ENVIO_PICKUP : 0;
  const total = subtotal + envio;

  contenedor.innerHTML = `
    <ul class="divide-y divide-stone-100 dark:divide-stone-700 mb-4">
      ${carritoPedido.map((item) => {
        const precioNum = Number(item.precio) || 0;
        return `
          <li class="py-2 flex items-center justify-between gap-3 text-sm">
            <div>
              <span class="font-medium">${escaparHTML(item.nombre)}</span>
              <span class="text-stone-500 ml-1">($${precioNum} c/u)</span>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" data-delta="-1" data-id="${Number(item.id)}" class="px-2 py-0.5 border rounded">−</button>
              <span class="w-5 text-center font-semibold">${item.cantidad}</span>
              <button type="button" data-delta="1" data-id="${Number(item.id)}" class="px-2 py-0.5 border rounded">+</button>
            </div>
          </li>
        `;
      }).join("")}
    </ul>
    <div class="space-y-1 text-sm border-t border-stone-200 dark:border-stone-700 pt-3">
      <div class="flex justify-between text-stone-600 dark:text-stone-300">
        <span>Subtotal</span>
        <span>$${subtotal} MXN</span>
      </div>
      <div class="flex justify-between text-stone-600 dark:text-stone-300">
        <span>${esDomicilio ? "Envío a domicilio" : "Recoger en tienda"}</span>
        <span>${envio ? `+$${envio} MXN` : "$0 MXN"}</span>
      </div>
      <div class="flex justify-between font-semibold text-base pt-1">
        <span>Total estimado</span>
        <span>$${total} MXN</span>
      </div>
    </div>
  `;

  contenedor.querySelectorAll("[data-delta]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.getAttribute("data-id"));
      const delta = Number(btn.getAttribute("data-delta"));
      cambiarCantidadPedido(id, delta);
    });
  });
}

function cargarHorariosRecoleccion(horarios = []) {
  const select = document.getElementById("hora-pickup");
  if (!select) return;

  const lista = Array.isArray(horarios) && horarios.length ? horarios : HORARIOS_RECOLECCION_DEFAULT;
  slotsRecoleccion = lista;
  actualizarHornada();
  select.innerHTML = lista
    .map((h) => `<option value="${escaparHTML(h)}">${escaparHTML(h)}</option>`)
    .join("");
}

function configurarPedidoBarra() {
  const campoDir = document.getElementById("campo-direccion-pickup");
  const radios = document.querySelectorAll('input[name="tipo-entrega-pickup"]');

  const sincronizarEntrega = () => {
    const esDomicilio = obtenerTipoEntregaPickup() === "domicilio";
    campoDir?.classList.toggle("hidden", !esDomicilio);
    renderizarCarritoPedido();
  };

  radios.forEach((r) => r.addEventListener("change", sincronizarEntrega));
  sincronizarEntrega();

  const btn = document.getElementById("btn-confirmar-pickup");
  if (!btn) return;

  btn.addEventListener("click", () => {
    const fecha = document.getElementById("fecha-pickup")?.value || "";
    const hora = document.getElementById("hora-pickup")?.value || "";
    const esDomicilio = obtenerTipoEntregaPickup() === "domicilio";
    const direccion = document.getElementById("direccion-entrega-pickup")?.value.trim() || "";

    if (carritoPedido.length === 0) {
      alert("Agrega al menos una pieza del catálogo para apartar tu pedido.");
      return;
    }
    if (!fecha) {
      alert("Por favor elige el día para tu pedido.");
      return;
    }
    if (esDomicilio && !direccion) {
      alert("Por favor escribe la dirección para el envío a domicilio.");
      return;
    }

    const subtotal = carritoPedido.reduce((sum, item) => sum + (Number(item.precio) || 0) * item.cantidad, 0);
    const envio = esDomicilio ? COSTO_ENVIO_PICKUP : 0;
    const total = subtotal + envio;
    const detalle = carritoPedido
      .map((item) => `• ${item.cantidad}× ${item.nombre} ($${(Number(item.precio) || 0) * item.cantidad} MXN)`)
      .join("\n");

    const mensaje = [
      "Hola *La Espiga Dorada*, quiero hacer un pedido:",
      "",
      detalle,
      "",
      `*Subtotal:* $${subtotal} MXN`,
      `*Entrega:* ${esDomicilio ? `Envío a domicilio (+$${envio} MXN)` : "Recoger en tienda ($0)"}`,
      esDomicilio ? `*Dirección:* ${direccion}` : null,
      `*Total estimado:* $${total} MXN`,
      `*Día:* ${fecha}`,
      `*Horario:* ${hora}`
    ].filter(Boolean).join("\n");

    const telefono = datosNegocio?.telefonoWhatsApp || "527979760526";
    window.open(
      `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`,
      "_blank",
      "noopener,noreferrer"
    );
  });
}

// 8. Actualizar enlaces globales de WhatsApp
function actualizarEnlacesWhatsApp(telefono) {
  const numeroLimpio = String(telefono || "527979760526").replace(/\D/g, "") || "527979760526";
  const texto = encodeURIComponent("Hola Panadería La Espiga Dorada, me gustaría hacer una consulta.");
  const url = `https://wa.me/${numeroLimpio}?text=${texto}`;

  const flotante = document.getElementById("btn-whatsapp-flotante");
  const footerWa = document.getElementById("footer-wa");
  if (flotante) flotante.href = url;
  if (footerWa) footerWa.href = url;
  const ctaWa = document.getElementById("cta-wa");
  if (ctaWa) ctaWa.href = `https://wa.me/${numeroLimpio}?text=${encodeURIComponent("Hola La Espiga Dorada, me interesa un pedido semanal o para un evento.")}`;
}

// 9. Activar aparición suave de las tarjetas del taller al entrar en pantalla
function activarAnimacionesTaller() {
  const piezas = document.querySelectorAll("#taller .card-editorial");
  if (!piezas.length) return;

  if (!("IntersectionObserver" in window)) {
    piezas.forEach((el) => el.classList.add("opacity-100"));
    return;
  }

  piezas.forEach((el) => el.classList.add("transition-opacity", "duration-700"));

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("opacity-100");
        entry.target.classList.remove("opacity-0");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  piezas.forEach((el) => observer.observe(el));
}

// 10. Modo Navidad
function esTemporadaNavidena(fecha = new Date()) {
  const mes = fecha.getMonth() + 1;
  const dia = fecha.getDate();
  return mes === 12 || (mes === 1 && dia <= 6);
}

function activarNavidad() {
  const forzar = new URLSearchParams(location.search).get("navidad");
  const activo = forzar === "on" || (forzar !== "off" && esTemporadaNavidena());
  document.body.classList.toggle("navidad", activo);
}

// 11. Carrito: botón flotante, panel lateral, vuelo del producto y aviso
let ultimoFocoCarrito = null;

function totalCarrito() {
  return carritoPedido.reduce((s, i) => s + (Number(i.precio) || 0) * i.cantidad, 0);
}

function actualizarCarritoUI() {
  const cantidad = carritoPedido.reduce((s, i) => s + i.cantidad, 0);
  const total = totalCarrito();
  const badge = $("carrito-badge");
  if (!badge) return;

  badge.textContent = cantidad;
  badge.hidden = cantidad === 0;
  $("carrito-total-fab").textContent = cantidad ? `$${total} MXN` : "Mi pedido";
  $("carrito-total").textContent = `$${total} MXN`;
  $("carrito-continuar").disabled = cantidad === 0;
  $("carrito-continuar").classList.toggle("opacity-50", cantidad === 0);

  const lineas = $("carrito-lineas");
  if (!cantidad) {
    lineas.innerHTML = `
      <div class="text-center py-16">
        <p class="text-4xl mb-3" aria-hidden="true">🥖</p>
        <p class="font-semibold">Tu pedido está vacío</p>
        <p class="text-sm text-stone-500 mt-1 mb-5">Elige tus piezas con “+ Apartar”.</p>
        <button type="button" data-ir="productos" class="btn-minimal font-semibold px-5 py-2.5 rounded-xl">Ver catálogo</button>
      </div>`;
    return;
  }

  lineas.innerHTML = carritoPedido.map((item) => {
    const precio = Number(item.precio) || 0;
    return `
      <div class="carrito-linea">
        <img src="${escaparHTML(item.imagen)}" alt="" width="64" height="64" referrerpolicy="no-referrer" class="w-16 h-16 rounded-lg object-cover bg-[#ebe6dc]" />
        <div class="flex-1 min-w-0">
          <p class="font-semibold leading-tight">${escaparHTML(item.nombre)}</p>
          <p class="text-sm text-stone-500">$${precio} c/u</p>
          <div class="flex items-center gap-2 mt-2">
            <button type="button" data-delta="-1" data-id="${Number(item.id)}" class="carrito-qty" aria-label="Quitar uno de ${escaparHTML(item.nombre)}">−</button>
            <span class="w-6 text-center font-semibold">${item.cantidad}</span>
            <button type="button" data-delta="1" data-id="${Number(item.id)}" class="carrito-qty" aria-label="Agregar uno de ${escaparHTML(item.nombre)}">+</button>
          </div>
        </div>
        <div class="text-right">
          <p class="font-bold">$${precio * item.cantidad}</p>
          <button type="button" data-quitar="${Number(item.id)}" class="text-xs text-stone-500 underline mt-2">Quitar</button>
        </div>
      </div>`;
  }).join("");
}

function abrirCarrito() {
  ultimoFocoCarrito = document.activeElement;
  $("carrito-overlay").classList.add("abierto");
  $("carrito-drawer").classList.add("abierto");
  $("carrito-drawer").setAttribute("aria-hidden", "false");
  $("carrito-cerrar").focus();
}

function cerrarCarrito() {
  $("carrito-overlay").classList.remove("abierto");
  $("carrito-drawer").classList.remove("abierto");
  $("carrito-drawer").setAttribute("aria-hidden", "true");
  if (ultimoFocoCarrito && ultimoFocoCarrito.focus) ultimoFocoCarrito.focus();
}

function irASeccion(id) {
  cerrarCarrito();
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

function configurarCarritoPanel() {
  $("btn-carrito")?.addEventListener("click", abrirCarrito);
  $("carrito-cerrar")?.addEventListener("click", cerrarCarrito);
  $("carrito-overlay")?.addEventListener("click", cerrarCarrito);
  $("carrito-continuar")?.addEventListener("click", () => irASeccion("pickup"));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("carrito-drawer")?.classList.contains("abierto")) cerrarCarrito();
  });

  $("carrito-lineas")?.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.delta) cambiarCantidadPedido(Number(t.dataset.id), Number(t.dataset.delta));
    else if (t.dataset.quitar) {
      carritoPedido = carritoPedido.filter((i) => Number(i.id) !== Number(t.dataset.quitar));
      renderizarCarritoPedido();
    } else if (t.dataset.ir) irASeccion(t.dataset.ir);
  });
}

function rebotarCarrito() {
  const fab = $("btn-carrito");
  if (!fab) return;
  fab.classList.remove("bump");
  void fab.offsetWidth;
  fab.classList.add("bump");
}

function volarAlCarrito(origen) {
  const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const img = origen?.closest("article")?.querySelector("img");
  const fab = $("btn-carrito");
  if (reducido || !img || !fab) return rebotarCarrito();

  const a = img.getBoundingClientRect();
  const b = fab.getBoundingClientRect();
  const vuelo = document.createElement("img");
  vuelo.src = img.currentSrc || img.src;
  vuelo.alt = "";
  vuelo.className = "vuelo-producto";
  Object.assign(vuelo.style, { left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px" });
  document.body.appendChild(vuelo);

  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const anim = vuelo.animate([
    { transform: "translate(0,0) scale(1)", opacity: 1, borderRadius: "1rem" },
    { transform: `translate(${dx * 0.55}px,${dy * 0.35 - 70}px) scale(.3)`, opacity: 0.95, offset: 0.5 },
    { transform: `translate(${dx}px,${dy}px) scale(.04)`, opacity: 0.2, borderRadius: "50%" }
  ], { duration: 750, easing: "cubic-bezier(.5,0,.75,.4)" });
  anim.onfinish = () => { vuelo.remove(); rebotarCarrito(); };
}

let temporizadorToast;
function mostrarToast(texto) {
  const t = $("toast-carrito");
  if (!t) return;
  t.textContent = texto;
  t.classList.add("visible");
  clearTimeout(temporizadorToast);
  temporizadorToast = setTimeout(() => t.classList.remove("visible"), 2200);
}

// 12. Animación de entrada (una vez por visita)
function iniciarIntro() {
  const html = document.documentElement;
  const intro = document.getElementById("intro");
  if (!html.classList.contains("con-intro") || !intro) {
    document.body.classList.add("hero-lista");
    return;
  }
  try { sessionStorage.setItem("intro-vista", "1"); } catch (e) { /* sin almacenamiento */ }
  let salio = false;
  const salir = () => {
    if (salio) return;
    salio = true;
    intro.classList.add("salir");
    document.body.classList.add("hero-lista");
    setTimeout(() => { html.classList.remove("con-intro"); intro.remove(); }, 950);
  };
  const inicio = performance.now();
  const cuando = () => setTimeout(salir, Math.max(0, 1800 - (performance.now() - inicio)));
  if (document.readyState === "complete") cuando();
  else window.addEventListener("load", cuando, { once: true });
  setTimeout(salir, 5000);
}

// 13. Vapor que sube sobre la portada
function activarVaporHero() {
  const cv = document.getElementById("vapor-hero");
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext("2d");
  const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 96;
  const sg = sprite.getContext("2d");
  for (let i = 0; i < 6; i++) {
    const x = 48 + (Math.random() - 0.5) * 26, y = 48 + (Math.random() - 0.5) * 26, r = 22 + Math.random() * 18;
    const g = sg.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(255,255,255,.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    sg.fillStyle = g;
    sg.fillRect(0, 0, 96, 96);
  }

  const fuentes = [[0.34, 0.66], [0.6, 0.55], [0.8, 0.7]];
  let W = 0, H = 0, particulas = [], visible = true, ultimo = 0;

  function medir() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function nueva(f, vida0) {
    return { x: f[0] * W + (Math.random() - 0.5) * 50, y: f[1] * H, vida: vida0 || 0, dur: 3.2 + Math.random() * 2,
      vx: (Math.random() - 0.5) * 8, vy: 22 + Math.random() * 16, tam: 50 + Math.random() * 40, semilla: Math.random() * 10 };
  }
  function pintar() {
    ctx.clearRect(0, 0, W, H);
    particulas.forEach((p) => {
      const k = p.vida / p.dur;
      const s = p.tam * (0.7 + k * 2.2);
      const dx = Math.sin(p.vida * 1.3 + p.semilla) * 14 * k;
      ctx.globalAlpha = Math.sin(Math.PI * k) * 0.34;
      ctx.drawImage(sprite, p.x + dx - s / 2, p.y - s / 2, s, s);
    });
    ctx.globalAlpha = 1;
  }

  medir();
  window.addEventListener("resize", medir);
  if (reducido) {
    fuentes.forEach((f) => { for (let i = 0; i < 4; i++) { const p = nueva(f, 0.8 + i * 0.7); p.y -= p.vy * p.vida; particulas.push(p); } });
    pintar();
    return;
  }
  if ("IntersectionObserver" in window) new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(cv);

  let acc = 0;
  const bucle = (ms) => {
    const t = ms / 1000, dt = Math.min(0.05, t - ultimo); ultimo = t;
    if (visible) {
      acc += dt;
      if (acc > 0.32) { acc = 0; fuentes.forEach((f) => { if (particulas.length < 60) particulas.push(nueva(f)); }); }
      particulas = particulas.filter((p) => {
        p.vida += dt; p.x += p.vx * dt; p.y -= p.vy * dt;
        return p.vida < p.dur;
      });
      pintar();
    }
    requestAnimationFrame(bucle);
  };
  requestAnimationFrame(bucle);
}

// 14. Favoritos
function cargarFavoritos() {
  try {
    const guardados = JSON.parse(localStorage.getItem("espiga:favs") || "[]");
    if (Array.isArray(guardados)) guardados.forEach((id) => favoritos.add(Number(id)));
  } catch (e) { /* sin almacenamiento */ }
}

function guardarFavoritos() {
  try { localStorage.setItem("espiga:favs", JSON.stringify([...favoritos])); } catch (e) { /* sin almacenamiento */ }
}

function productosVisibles() {
  return filtroFavs ? catalogoProductos.filter((p) => favoritos.has(Number(p.id))) : catalogoProductos;
}

function actualizarFavsUI() {
  const n = favoritos.size;
  ["favs-count", "nav-favs-count"].forEach((id) => { const el = $(id); if (el) el.textContent = n; });
  $("filtro-favs")?.setAttribute("aria-pressed", String(filtroFavs));
  $("filtro-todos")?.setAttribute("aria-pressed", String(!filtroFavs));
  $("filtro-favs")?.classList.toggle("activo", filtroFavs);
  $("filtro-todos")?.classList.toggle("activo", !filtroFavs);
  $("favs-agregar")?.classList.toggle("hidden", !(filtroFavs && n > 0));
  document.querySelectorAll("[data-fav-id]").forEach((b) => {
    b.setAttribute("aria-pressed", String(favoritos.has(Number(b.getAttribute("data-fav-id")))));
  });
  const vf = $("visor-fav");
  if (vf && visorActual) vf.setAttribute("aria-pressed", String(favoritos.has(Number(visorActual.id))));
}

function alternarFavorito(id, boton) {
  id = Number(id);
  const producto = catalogoProductos.find((p) => Number(p.id) === id);
  const activo = !favoritos.has(id);
  if (activo) favoritos.add(id); else favoritos.delete(id);
  guardarFavoritos();
  if (boton) { boton.classList.remove("pop"); void boton.offsetWidth; boton.classList.add("pop"); }
  actualizarFavsUI();
  if (producto) mostrarToast(activo ? `♥ ${producto.nombre} guardado en favoritos` : `${producto.nombre} quitado de favoritos`);
  if (filtroFavs && !activo) {
    setTimeout(() => { renderizarProductos(productosVisibles()); actualizarFavsUI(); }, 250);
  }
}

// 15. Visor de producto con zoom
let visorActual = null;
let focoVisor = null;

function abrirVisor(producto, imgOrigen) {
  visorActual = producto;
  focoVisor = document.activeElement;
  const img = $("visor-img");
  const foto = $("visor-foto");
  img.alt = producto.nombre;
  img.src = (imgOrigen && (imgOrigen.currentSrc || imgOrigen.src)) || producto.imagen;
  const grande = String(producto.imagen || "").replace(/([?&])w=\d+/, "$1w=1400");
  if (grande && grande !== producto.imagen) {
    const hi = new Image();
    hi.onload = () => { if (visorActual === producto) img.src = grande; };
    hi.src = grande;
  }
  $("visor-cat").textContent = producto.categoria || "";
  $("visor-nombre").textContent = producto.nombre;
  $("visor-desc").textContent = producto.descripcion || "";
  $("visor-precio").textContent = `$${Number(producto.precio) || 0} MXN`;
  foto.classList.remove("acercada");
  img.style.transformOrigin = "50% 50%";

  const v = $("visor");
  v.classList.add("abierto");
  v.setAttribute("aria-hidden", "false");
  document.body.classList.add("sin-scroll");
  actualizarFavsUI();

  const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (imgOrigen && !reducido && foto.animate) {
    const a = imgOrigen.getBoundingClientRect(), b = foto.getBoundingClientRect();
    if (a.width && b.width) {
      foto.animate([
        { transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})` },
        { transform: "none" }
      ], { duration: 480, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
  }
  $("visor-cerrar").focus();
}

function cerrarVisor() {
  const v = $("visor");
  if (!v || !v.classList.contains("abierto")) return;
  v.classList.remove("abierto");
  v.setAttribute("aria-hidden", "true");
  document.body.classList.remove("sin-scroll");
  visorActual = null;
  if (focoVisor && focoVisor.focus) focoVisor.focus();
}

function configurarFavoritosYVisor() {
  const mostrar = (soloFavs) => {
    filtroFavs = soloFavs;
    renderizarProductos(productosVisibles());
    actualizarFavsUI();
  };
  $("filtro-todos")?.addEventListener("click", () => mostrar(false));
  $("filtro-favs")?.addEventListener("click", () => mostrar(true));
  $("nav-favs")?.addEventListener("click", () => mostrar(true));
  $("favs-agregar")?.addEventListener("click", () => {
    catalogoProductos.filter((p) => favoritos.has(Number(p.id))).forEach((p) => agregarAlCarritoPedido(p));
    mostrarToast("Tus favoritos se agregaron al pedido");
    abrirCarrito();
  });

  $("visor-cerrar")?.addEventListener("click", cerrarVisor);
  $("visor-fondo")?.addEventListener("click", cerrarVisor);
  $("visor-add")?.addEventListener("click", () => { if (visorActual) agregarAlCarritoPedido(visorActual); });
  $("visor-fav")?.addEventListener("click", () => { if (visorActual) alternarFavorito(visorActual.id, $("visor-fav")); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrarVisor(); });

  const foto = $("visor-foto");
  foto?.addEventListener("click", () => foto.classList.toggle("acercada"));
  foto?.addEventListener("pointermove", (e) => {
    if (!foto.classList.contains("acercada")) return;
    const r = foto.getBoundingClientRect();
    $("visor-img").style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
  });
}

// 16. Favoritos de la casa (arcos) + imagen del banner
function renderizarDestacados() {
  const cont = $("grid-destacados");
  if (!cont || !catalogoProductos.length) return;
  const marcados = catalogoProductos.filter((p) => p.destacado);
  const lista = (marcados.length ? marcados : catalogoProductos).slice(0, 3);
  cont.innerHTML = lista.map((prod) => {
    const nombre = escaparHTML(prod.nombre);
    const id = Number(prod.id);
    return `
      <article class="arco">
        <div class="arco-foto">
          <button type="button" class="foto-btn" data-ver-id="${id}" aria-label="Ver ${nombre} de cerca">
            <img src="${escaparHTML(prod.imagen)}" alt="${nombre}" width="400" height="530" loading="lazy" referrerpolicy="no-referrer" class="foto-img" onerror="this.onerror=null;this.style.visibility='hidden'" />
          </button>
          <button type="button" class="btn-fav" data-fav-id="${id}" aria-pressed="${favoritos.has(id)}" aria-label="Favorito: ${nombre}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
          </button>
        </div>
        <h3>${nombre}</h3>
        <p class="arco-precio">$${Number(prod.precio) || 0} MXN</p>
        <button type="button" data-add-id="${id}" class="btn-minimal text-xs font-semibold px-4 py-2 rounded-full mt-2">+ Apartar</button>
      </article>`;
  }).join("");
  enlazarAcciones(cont);

  const banner = $("banner-pan");
  const ref = catalogoProductos.find((p) => /masa madre/i.test(p.categoria || "")) || catalogoProductos[0];
  if (banner && ref && ref.imagen) {
    const url = String(ref.imagen).replace(/["\\\n\r]/g, "").replace(/([?&])w=\d+/, "$1w=1400");
    banner.style.setProperty("--foto", `url("${url}")`);
  }
}

// 17. Próximo horario para recoger
function actualizarHornada() {
  const el = $("hero-hornada");
  if (!el || !slotsRecoleccion.length) return;
  const ahora = new Date();
  const min = ahora.getHours() * 60 + ahora.getMinutes();
  const horas = slotsRecoleccion
    .map((s) => { const m = /(\d{1,2}):(\d{2})/.exec(String(s)); return m ? { txt: String(s), min: Number(m[1]) * 60 + Number(m[2]) } : null; })
    .filter(Boolean)
    .sort((a, b) => a.min - b.min);
  if (!horas.length) return;
  const prox = horas.find((x) => x.min > min);
  el.textContent = prox ? `Próximo horario hoy: ${prox.txt}` : `Siguiente horario: mañana desde las ${horas[0].txt.split(" ")[0]}`;
  el.hidden = false;
}

// 18. Comentarios de clientes (botón desplegable + eliminar solo el tuyo)
const STORAGE_COMENTARIOS = "espiga:comentarios";
const STORAGE_AUTOR_ID = "espiga:autor_id";
let comentarios = [
  { nombre: "Valeria R.", texto: "La hogaza de masa madre tiene una corteza increíble. Ya es mi parada de cada sábado.", estrellas: 5 },
  { nombre: "Carlos M.", texto: "Apartar para recoger en tienda y pasar sin filas es una maravilla. El pan sale calientito.", estrellas: 5 },
  { nombre: "Elena G.", texto: "Me encanta ver cómo trabajan la masa. Se nota el cariño en cada pieza.", estrellas: 5 }
];
let indiceResena = 0;
let pausaResena = false;
let intervaloResena = null;

function obtenerAutorId() {
  try {
    let id = localStorage.getItem(STORAGE_AUTOR_ID);
    if (!id) {
      id = "usr_" + Math.random().toString(36).slice(2, 10);
      localStorage.setItem(STORAGE_AUTOR_ID, id);
    }
    return id;
  } catch {
    return "local";
  }
}

function cargarComentariosGuardados() {
  try {
    const guardados = JSON.parse(localStorage.getItem(STORAGE_COMENTARIOS) || "[]");
    if (Array.isArray(guardados) && guardados.length) {
      comentarios = [...guardados, ...comentarios];
    }
  } catch { /* sin almacenamiento */ }
}

function guardarComentariosLocales() {
  try {
    const propios = comentarios.filter((c) => c.autorId && c.autorId === obtenerAutorId());
    localStorage.setItem(STORAGE_COMENTARIOS, JSON.stringify(propios.slice(0, 20)));
  } catch { /* sin almacenamiento */ }
}

function pintarResena(i, animar) {
  const n = comentarios.length;
  if (!n) return;
  indiceResena = (i + n) % n;
  const c = comentarios[indiceResena];
  const caja = $("resena");
  const pintar = () => {
    if ($("resena-texto")) $("resena-texto").textContent = c.texto || "";
    if ($("resena-nombre")) $("resena-nombre").textContent = c.nombre || "";
    if ($("resena-avatar")) $("resena-avatar").textContent = String(c.nombre || "?").trim().charAt(0).toUpperCase();
    const e = Math.max(0, Math.min(5, Number(c.estrellas) || 5));
    const est = $("resena-estrellas");
    if (est) {
      est.textContent = "★".repeat(e) + "☆".repeat(5 - e);
      est.setAttribute("aria-label", `${e} de 5 estrellas`);
    }
    document.querySelectorAll("#resena-puntos button").forEach((b, k) => b.setAttribute("aria-selected", String(k === indiceResena)));

    const btnEliminar = $("btn-eliminar-comentario");
    if (btnEliminar) {
      const esMio = Boolean(c.autorId && c.autorId === obtenerAutorId());
      btnEliminar.classList.toggle("hidden", !esMio);
      btnEliminar.onclick = () => {
        if (!esMio) return;
        comentarios.splice(indiceResena, 1);
        guardarComentariosLocales();
        if (!comentarios.length) {
          comentarios = [{ nombre: "La Espiga Dorada", texto: "Aún no hay comentarios. ¡Sé el primero en dejar uno!", estrellas: 5 }];
        }
        renderizarPuntosResenas();
        pintarResena(0, true);
        mostrarToast("Tu comentario fue eliminado.");
      };
    }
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
    const nuevo = {
      id: "c_" + Date.now(),
      autorId: obtenerAutorId(),
      nombre,
      texto,
      estrellas
    };
    comentarios.unshift(nuevo);
    guardarComentariosLocales();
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
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 50) pintarResena(indiceResena + (dx < 0 ? 1 : -1), true);
  });

  const seccion = $("comentarios");
  ["mouseenter", "focusin"].forEach((ev) => seccion?.addEventListener(ev, () => { pausaResena = true; }));
  ["mouseleave", "focusout"].forEach((ev) => seccion?.addEventListener(ev, () => { pausaResena = false; }));

  if (intervaloResena) clearInterval(intervaloResena);
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && comentarios.length > 1) {
    intervaloResena = setInterval(() => {
      if (!pausaResena && !document.hidden) pintarResena(indiceResena + 1, true);
    }, 7000);
  }
}

(function activarVideoHistoriaAuto() {
  const vid = document.getElementById("video-historia");
  if (!vid) return;

  const intentarPlay = () => {
    const p = vid.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  };

  if (!("IntersectionObserver" in window)) {
    intentarPlay();
    return;
  }

  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) intentarPlay();
        else vid.pause();
      });
    },
    { threshold: 0.25 }
  );

  obs.observe(vid);
})();
// ===== Carrusel 3D de panes en portada (reemplazar bloque anterior al final de app.js) =====
function reanudarCarruselHero3D() {
  const pista = document.querySelector(".hero-carrusel-pista");
  if (!pista) return;
  const activo = document.activeElement;
  if (activo && activo.closest("#hero-tarjetas-3d")) {
    activo.blur();
  }
  pista.style.animationPlayState = "running";
}

function renderizarCarruselHero3D() {
  const hero = document.querySelector(".hero");
  if (!hero) return;

  let capa = document.getElementById("hero-tarjetas-3d");
  if (!capa) {
    capa = document.createElement("div");
    capa.id = "hero-tarjetas-3d";
    capa.className = "hero-tarjetas-3d";
    hero.insertBefore(capa, hero.querySelector(".hero-contenido"));
  }

  const base = (catalogoProductos.length ? catalogoProductos : [
    { id: 1, nombre: "Hogaza Masa Madre", categoria: "Masa madre", precio: 95, imagen: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=700&q=80" },
    { id: 2, nombre: "Croissant", categoria: "Hojaldre", precio: 55, imagen: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=700&q=80" },
    { id: 3, nombre: "Concha Vainilla", categoria: "Pan dulce", precio: 32, imagen: "https://images.unsplash.com/photo-1586444248902-2f64eddc13df?auto=format&fit=crop&w=700&q=80" }
  ]).slice(0, 6);

  const bucle = [...base, ...base];

  capa.innerHTML = `
    <div class="hero-carrusel-pista">
      ${bucle.map((prod, idx) => `
        <article
          class="tarjeta-pan-3d"
          style="--delay:${(idx % 6) * -0.65}s"
          data-ver-carrusel-id="${Number(prod.id)}"
          tabindex="0"
          role="button"
          aria-label="Ver ${escaparHTML(prod.nombre)} de cerca"
        >
          <img
            src="${escaparHTML(prod.imagen)}"
            alt="${escaparHTML(prod.nombre)}"
            loading="eager"
            referrerpolicy="no-referrer"
          />
          <div class="tarjeta-pan-3d__cuerpo">
            <span class="tarjeta-pan-3d__cat">${escaparHTML(prod.categoria || "Taller")}</span>
            <h3 class="tarjeta-pan-3d__titulo">${escaparHTML(prod.nombre)}</h3>
            <span class="tarjeta-pan-3d__precio">$${Number(prod.precio) || 0} MXN</span>
          </div>
        </article>
      `).join("")}
    </div>
  `;

  capa.querySelectorAll("[data-ver-carrusel-id]").forEach((tarjeta) => {
    const abrir = () => {
      const id = Number(tarjeta.getAttribute("data-ver-carrusel-id"));
      const producto = catalogoProductos.find((p) => Number(p.id) === id) || base.find((p) => Number(p.id) === id);
      if (producto && typeof abrirVisor === "function") {
        abrirVisor(producto, tarjeta.querySelector("img"));
      }
    };
    tarjeta.addEventListener("click", abrir);
    tarjeta.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        abrir();
      }
    });
  });
}
function cerrarVisor() {
  const v = $("visor");
  if (!v || !v.classList.contains("abierto")) return;
  v.classList.remove("abierto");
  v.setAttribute("aria-hidden", "true");
  document.body.classList.remove("sin-scroll");
  visorActual = null;
  if (focoVisor && focoVisor.focus) focoVisor.focus();
  reanudarCarruselHero3D();
}
