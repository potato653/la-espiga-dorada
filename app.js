let datosNegocio = null;
let catalogoProductos = [];
let carritoPedido = [];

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

document.addEventListener("DOMContentLoaded", async () => {
  activarNavidad();
  configurarCarritoPanel();
  await cargarDatos();
  configurarFechaMinima();
  configurarFechaRecoleccionMinima();
  configurarFormulario();
  configurarPedidoBarra();
  renderizarCarritoPedido();
  activarAnimacionesTaller();
});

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
    const respuesta = await fetch("productos.json");
    if (!respuesta.ok) throw new Error("No se pudo cargar productos.json");
    const data = await respuesta.json();

    datosNegocio = data.negocio || {};
    catalogoProductos = Array.isArray(data.productos) ? data.productos : [];

    const telefono = String(datosNegocio.telefonoWhatsApp || datosNegocio.whatsapp || "527979760526").replace(/\D/g, "") || "527979760526";
    datosNegocio.telefonoWhatsApp = telefono;

    renderizarProductos(catalogoProductos);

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
        <img
          src="${imagenSegura}"
          alt="${nombreSeguro}"
          width="600"
          height="400"
          referrerpolicy="no-referrer"
          onerror="this.onerror=null;this.src='data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22600%22 height=%22400%22><rect width=%22100%25%22 height=%22100%25%22 fill=%22%23ebe6dc%22/><text x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 fill=%22%234a3723%22 font-family=%22sans-serif%22 font-size=%2224%22>La Espiga Dorada</text></svg>';"
          class="w-full h-48 object-cover"
        />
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

  contenedor.querySelectorAll("[data-add-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.getAttribute("data-add-id"));
      const producto = catalogoProductos.find((p) => Number(p.id) === id);
      if (producto) agregarAlCarritoPedido(producto, btn);
    });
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

// 5. Configurar atributo min en el input de fecha (+48 horas / 2 días)
function configurarFechaMinima() {
  const inputFecha = document.getElementById("fecha-entrega");
  if (!inputFecha) return;

  const en48Horas = new Date(Date.now() + 48 * 60 * 60 * 1000);
  const localISO = new Date(en48Horas.getTime() - en48Horas.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
  inputFecha.min = localISO;
}

// 5b. Configurar fecha mínima para recoger en barra (hoy)
function configurarFechaRecoleccionMinima() {
  const inputRecoleccion = document.getElementById("fecha-pickup");
  if (!inputRecoleccion) return;

  const hoy = new Date();
  const hoyISO = new Date(hoy.getTime() - hoy.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
  inputRecoleccion.min = hoyISO;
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

    if (!nombre || !fechaStr || !sabor || !tamano) {
      mostrarError("Por favor completa todos los campos obligatorios (*).");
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
      `• *Entrega:* ${fechaFormateada}`,
      `• *Sabor:* ${sabor}`,
      `• *Tamaño:* ${tamano}`,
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

// 7. Carrito y confirmación para recoger en barra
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

  const total = carritoPedido.reduce((sum, item) => sum + (Number(item.precio) || 0) * item.cantidad, 0);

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
    <div class="flex justify-between font-semibold text-base border-t border-stone-200 dark:border-stone-700 pt-3">
      <span>Total estimado</span>
      <span>$${total} MXN</span>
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
  select.innerHTML = lista
    .map((h) => `<option value="${escaparHTML(h)}">${escaparHTML(h)}</option>`)
    .join("");
}

function configurarPedidoBarra() {
  const btn = document.getElementById("btn-confirmar-pickup");
  if (!btn) return;

  btn.addEventListener("click", () => {
    const fecha = document.getElementById("fecha-pickup")?.value || "";
    const hora = document.getElementById("hora-pickup")?.value || "";

    if (carritoPedido.length === 0) {
      alert("Agrega al menos una pieza del catálogo para apartar tu pedido.");
      return;
    }
    if (!fecha) {
      alert("Por favor elige el día en que pasarás a recoger tu pedido.");
      return;
    }

    const total = carritoPedido.reduce((sum, item) => sum + (Number(item.precio) || 0) * item.cantidad, 0);
    const detalle = carritoPedido
      .map((item) => `• ${item.cantidad}× ${item.nombre} ($${(Number(item.precio) || 0) * item.cantidad} MXN)`)
      .join("\n");

    const mensaje = [
      "Hola *La Espiga Dorada*, quiero apartar un pedido para recoger en barra:",
      "",
      detalle,
      "",
      `*Total estimado:* $${total} MXN`,
      `*Día para pasar:* ${fecha}`,
      `*Horario para pasar:* ${hora}`
    ].join("\n");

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


// 10. Modo Navidad: se activa solo del 1 de diciembre al 6 de enero
// (para probar: agrega ?navidad=on o ?navidad=off a la URL)
function esTemporadaNavidena(fecha = new Date()) {
  const mes = fecha.getMonth() + 1;
  const dia = fecha.getDate();
  return mes === 12 || (mes === 1 && dia <= 6);
}

function activarNavidad() {
  const forzar = new URLSearchParams(location.search).get("navidad");
  const activo = forzar === "on" || (forzar !== "off" && esTemporadaNavidena());
  document.body.classList.toggle("navidad", activo);

  const guirnalda = document.getElementById("guirnalda");
  if (activo && guirnalda && !guirnalda.children.length) {
    guirnalda.innerHTML = Array.from({ length: 48 }, () => "<span></span>").join("");
  }
}

// 11. Carrito: botón flotante, panel lateral, vuelo del producto y aviso
const $ = (id) => document.getElementById(id);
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
