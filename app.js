let datosNegocio = null;
let catalogoProductos = [];
let carritoPickUp = [];

const HORARIOS_PICKUP_DEFAULT = [
  "08:30 - 09:00",
  "09:30 - 10:00",
  "11:30 - 12:00",
  "16:30 - 17:00",
  "17:30 - 18:00"
];

document.addEventListener("DOMContentLoaded", async () => {
  await cargarDatos();
  configurarFechaMinima();
  configurarFormulario();
  configurarPickUp();
  renderizarCarritoPickUp();
});

// 1. Cargar productos, horarios y franjas de Pick-Up desde el JSON
async function cargarDatos() {
  try {
    const respuesta = await fetch("productos.json");
    if (!respuesta.ok) throw new Error("No se pudo cargar productos.json");
    const data = await respuesta.json();

    datosNegocio = data.negocio || {};
    catalogoProductos = Array.isArray(data.productos) ? data.productos : [];

    const telefono = datosNegocio.telefonoWhatsApp || datosNegocio.whatsapp || "527979760526";
    datosNegocio.telefonoWhatsApp = telefono;

    renderizarProductos(catalogoProductos);

    if (datosNegocio.horarios) {
      renderizarHorarios(datosNegocio.horarios, datosNegocio.direccion || "");
      actualizarEstadoAbierto(datosNegocio.horarios);
    }

    cargarHorariosPickUp(data.horariosPickUp || HORARIOS_PICKUP_DEFAULT);
    actualizarEnlacesWhatsApp(telefono);
  } catch (error) {
    console.error("Error cargando datos:", error);
    const grid = document.getElementById("grid-productos");
    if (grid) {
      grid.innerHTML = `<p class="text-red-600">No se pudieron cargar los productos. Recarga la página.</p>`;
    }
    cargarHorariosPickUp(HORARIOS_PICKUP_DEFAULT);
    actualizarEnlacesWhatsApp("527979760526");
  }
}

// 2. Renderizar tarjetas de productos con estética sobria + botón para Pick-Up
function renderizarProductos(productos) {
  const contenedor = document.getElementById("grid-productos");
  if (!contenedor) return;

  const telefono = datosNegocio?.telefonoWhatsApp || "527979760526";

  contenedor.innerHTML = productos.map((prod) => {
    const mensajeDirecto = encodeURIComponent(
      `Hola, me gustaría preguntar disponibilidad de: ${prod.nombre}`
    );

    return `
      <article class="card-editorial bg-white dark:bg-stone-800 rounded-2xl shadow-sm border border-amber-100 dark:border-stone-700 overflow-hidden flex flex-col">
        <img
          src="${prod.imagen}"
          alt="${prod.nombre}"
          loading="lazy"
          width="600"
          height="400"
          class="w-full h-48 object-cover"
        />
        <div class="p-5 flex-1 flex flex-col justify-between">
          <div>
            <span class="text-xs font-semibold text-trigo-700 dark:text-amber-400 uppercase tracking-wide">${prod.categoria}</span>
            <h3 class="text-lg font-bold text-stone-900 dark:text-white mt-1">${prod.nombre}</h3>
            <p class="text-sm text-stone-600 dark:text-stone-300 mt-1">${prod.descripcion}</p>
          </div>
          <div class="mt-4 pt-3 border-t border-stone-100 dark:border-stone-700 flex items-center justify-between gap-2">
            <span class="text-xl font-extrabold text-trigo-800 dark:text-amber-300">$${prod.precio} MXN</span>
            <div class="flex items-center gap-3">
              <button
                type="button"
                data-add-id="${prod.id}"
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
      if (producto) agregarAlCarritoPickUp(producto);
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
      const textoHorario = h.abierto ? `${h.apertura} - ${h.cierre}` : "Cerrado";
      return `
        <li class="py-2 flex justify-between text-sm">
          <span class="font-semibold">${h.dia}</span>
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

  const [horaAp, minAp] = horarioHoy.apertura.split(":").map(Number);
  const [horaCi, minCi] = horarioHoy.cierre.split(":").map(Number);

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

// 6. Validar formulario de pasteles (mensaje accesible para adultos mayores) y abrir WhatsApp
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
    // Convierte la diferencia de milisegundos a horas para validar mínimo 2 días (48h)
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

// 7. Carrito y confirmación de Pick-Up por franja horaria
function agregarAlCarritoPickUp(producto) {
  const existente = carritoPickUp.find((item) => Number(item.id) === Number(producto.id));
  if (existente) {
    existente.cantidad += 1;
  } else {
    carritoPickUp.push({ ...producto, cantidad: 1 });
  }
  renderizarCarritoPickUp();
}

function cambiarCantidadPickUp(id, delta) {
  carritoPickUp = carritoPickUp
    .map((item) => Number(item.id) === Number(id) ? { ...item, cantidad: item.cantidad + delta } : item)
    .filter((item) => item.cantidad > 0);
  renderizarCarritoPickUp();
}

function renderizarCarritoPickUp() {
  const contenedor = document.getElementById("resumen-carrito");
  if (!contenedor) return;

  if (carritoPickUp.length === 0) {
    contenedor.innerHTML = `<p class="text-stone-500 text-sm">Aún no has agregado piezas del catálogo. Usa "+ Apartar" en cualquier pan.</p>`;
    return;
  }

  const total = carritoPickUp.reduce((sum, item) => sum + Number(item.precio) * item.cantidad, 0);

  contenedor.innerHTML = `
    <ul class="divide-y divide-stone-100 dark:divide-stone-700 mb-4">
      ${carritoPickUp.map((item) => `
        <li class="py-2 flex items-center justify-between gap-3 text-sm">
          <div>
            <span class="font-medium">${item.nombre}</span>
            <span class="text-stone-500 ml-1">($${item.precio} c/u)</span>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" data-delta="-1" data-id="${item.id}" class="px-2 py-0.5 border rounded">−</button>
            <span class="w-5 text-center font-semibold">${item.cantidad}</span>
            <button type="button" data-delta="1" data-id="${item.id}" class="px-2 py-0.5 border rounded">+</button>
          </div>
        </li>
      `).join("")}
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
      cambiarCantidadPickUp(id, delta);
    });
  });
}

function cargarHorariosPickUp(horarios = []) {
  const select = document.getElementById("hora-pickup");
  if (!select) return;

  const lista = Array.isArray(horarios) && horarios.length ? horarios : HORARIOS_PICKUP_DEFAULT;
  select.innerHTML = lista.map((h) => `<option value="${h}">${h}</option>`).join("");
}

function configurarPickUp() {
  const btn = document.getElementById("btn-confirmar-pickup");
  if (!btn) return;

  btn.addEventListener("click", () => {
    const fecha = document.getElementById("fecha-pickup")?.value || "";
    const hora = document.getElementById("hora-pickup")?.value || "";

    if (carritoPickUp.length === 0) {
      alert("Agrega al menos una pieza del catálogo para apartar tu pedido Pick-Up.");
      return;
    }
    if (!fecha) {
      alert("Por favor elige el día en que pasarás a recoger tu pedido.");
      return;
    }

    const total = carritoPickUp.reduce((sum, item) => sum + Number(item.precio) * item.cantidad, 0);
    const detalle = carritoPickUp
      .map((item) => `• ${item.cantidad}× ${item.nombre} ($${Number(item.precio) * item.cantidad} MXN)`)
      .join("\n");

    const mensaje = [
      "Hola *La Espiga Dorada*, quiero confirmar un pedido *Pick-Up*:",
      "",
      detalle,
      "",
      `*Total estimado:* $${total} MXN`,
      `*Día de recolección:* ${fecha}`,
      `*Franja horaria:* ${hora}`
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
  const numeroLimpio = String(telefono || "527979760526").replace(/\D/g, "");
  const texto = encodeURIComponent("Hola Panadería La Espiga Dorada, me gustaría hacer una consulta.");
  const url = `https://wa.me/${numeroLimpio}?text=${texto}`;

  const flotante = document.getElementById("btn-whatsapp-flotante");
  const footerWa = document.getElementById("footer-wa");
  if (flotante) flotante.href = url;
  if (footerWa) footerWa.href = url;
}
