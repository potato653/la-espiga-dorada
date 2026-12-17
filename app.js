let datosNegocio = null;

document.addEventListener("DOMContentLoaded", async () => {
  await cargarDatos();
  configurarFechaMinima();
  configurarFormulario();
});

// 1. Cargar productos y horarios desde el archivo JSON
async function cargarDatos() {
  try {
    const respuesta = await fetch("productos.json");
    if (!respuesta.ok) throw new Error("No se pudo cargar productos.json");
    const data = await respuesta.json();

    datosNegocio = data.negocio;
    renderizarProductos(data.productos);
    renderizarHorarios(data.negocio.horarios, data.negocio.direccion);
    actualizarEstadoAbierto(data.negocio.horarios);
    actualizarEnlacesWhatsApp(data.negocio.telefonoWhatsApp);
  } catch (error) {
    console.error("Error cargando datos:", error);
    document.getElementById("grid-productos").innerHTML =
      `<p class="text-red-600">No se pudieron cargar los productos. Recarga la página.</p>`;
  }
}

// 2. Renderizar tarjetas de productos desde el JSON
function renderizarProductos(productos) {
  const contenedor = document.getElementById("grid-productos");
  contenedor.innerHTML = productos.map(prod => `
    <article class="bg-white dark:bg-stone-800 rounded-2xl shadow-sm border border-amber-100 dark:border-stone-700 overflow-hidden flex flex-col">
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
          <span class="text-xs font-semibold text-trigo-700 dark:text-amber-400 uppercase">${prod.categoria}</span>
          <h3 class="text-lg font-bold text-stone-900 dark:text-white mt-1">${prod.nombre}</h3>
          <p class="text-sm text-stone-600 dark:text-stone-300 mt-1">${prod.descripcion}</p>
        </div>
        <div class="mt-4 pt-3 border-t border-stone-100 dark:border-stone-700 flex items-center justify-between">
          <span class="text-xl font-extrabold text-trigo-800 dark:text-amber-300">$${prod.precio} MXN</span>
          <a
            href="https://wa.me/${datosNegocio.telefonoWhatsApp}?text=${encodeURIComponent(`Hola, me gustaría preguntar disponibilidad de: ${prod.nombre}`)}"
            target="_blank"
            rel="noopener noreferrer"
            class="text-sm font-semibold text-green-700 dark:text-green-400 hover:underline"
          >
            Pedir →
          </a>
        </div>
      </div>
    </article>
  `).join("");
}

// 3. Renderizar lista de horarios en la sección de Ubicación
function renderizarHorarios(horarios, direccion) {
  const lista = document.getElementById("lista-horarios");
  // Ordenar de Lunes (1) a Domingo (0)
  const ordenDias = ["1", "2", "3", "4", "5", "6", "0"];

  lista.innerHTML = ordenDias.map(clave => {
    const h = horarios[clave];
    const textoHorario = h.abierto ? `${h.apertura} - ${h.cierre}` : "Cerrado";
    return `
      <li class="py-2 flex justify-between text-sm">
        <span class="font-semibold">${h.dia}</span>
        <span>${textoHorario}</span>
      </li>
    `;
  }).join("");

  document.getElementById("texto-direccion").textContent = `📍 Dirección: ${direccion}`;
}

// 4. Calcular en tiempo real si está "Abierto ahora" o "Cerrado"
function actualizarEstadoAbierto(horarios) {
  const badge = document.getElementById("estado-negocio");
  const ahora = new Date();
  const diaSemana = ahora.getDay().toString(); // 0 = Domingo, 1 = Lunes...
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

// 5. Configurar atributo min en el input de fecha (+48 horas desde ahorita)
function configurarFechaMinima() {
  const inputFecha = document.getElementById("fecha-entrega");
  const en48Horas = new Date(Date.now() + 48 * 60 * 60 * 1000);
  // Formato YYYY-MM-DDTHH:MM requerido por datetime-local
  const localISO = new Date(en48Horas.getTime() - en48Horas.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
  inputFecha.min = localISO;
}

// 6. Validar formulario de pasteles y abrir WhatsApp
function configurarFormulario() {
  const form = document.getElementById("form-pastel");
  const cajaError = document.getElementById("form-error");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    cajaError.classList.add("hidden");

    const nombre = document.getElementById("cliente-nombre").value.trim();
    const fechaStr = document.getElementById("fecha-entrega").value;
    const sabor = document.getElementById("pastel-sabor").value;
    const tamano = document.getElementById("pastel-tamano").value;
    const notas = document.getElementById("pastel-notas").value.trim();

    // Validación 1: Campos vacíos
    if (!nombre || !fechaStr || !sabor || !tamano) {
      mostrarError("Por favor completa todos los campos obligatorios (*).");
      return;
    }

    // Validación 2: Mínimo 48 horas de anticipación
    const fechaSeleccionada = new Date(fechaStr);
    const ahora = new Date();
    // Convierte la diferencia de milisegundos a horas para validar mínimo 48h de anticipación
    const diferenciaHoras = (fechaSeleccionada - ahora) / (1000 * 60 * 60);

    if (isNaN(fechaSeleccionada.getTime()) || diferenciaHoras < 48) {
      mostrarError("Por favor elige una fecha con al menos 2 días de anticipación para poder preparar tu pastel a tiempo.");
      return;
    }

    // Armar mensaje estructurado para WhatsApp
    const fechaFormateada = fechaSeleccionada.toLocaleString("es-MX", {
      dateStyle: "medium",
      timeStyle: "short"
    });

    const mensaje = [
      `Hola *Panadería La Espiga Dorada*, quiero encargar un pastel:`,
      `• *Nombre:* ${nombre}`,
      `• *Entrega:* ${fechaFormateada}`,
      `• *Sabor:* ${sabor}`,
      `• *Tamaño:* ${tamano}`,
      notas ? `• *Notas:* ${notas}` : null
    ].filter(Boolean).join("\n");

    const telefono = datosNegocio?.telefonoWhatsApp || "521551234567527979760526";
    const urlWhatsApp = `https://wa.me/527979760526?text=${encodeURIComponent(mensaje)}`;

    window.open(urlWhatsApp, "_blank", "noopener,noreferrer");
  });

  function mostrarError(msg) {
    cajaError.textContent = msg;
    cajaError.classList.remove("hidden");
  }
}

function actualizarEnlacesWhatsApp(telefono) {
  const texto = encodeURIComponent("Hola Panadería La Espiga Dorada, me gustaría hacer una consulta.");
  const url = `https://wa.me/${527979760526}?text=${texto}`;
  document.getElementById("btn-whatsapp-flotante").href = url;
  document.getElementById("footer-wa").href = url;
}
