'use strict';
const TZ = 'America/Mexico_City';
const WHATSAPP = '525512345678'; // Cambia por el número real (código de país + número)
const DIAS = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const $ = (id) => document.getElementById(id);
const waLink = (txt) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(txt)}`;
const aMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

// Hora actual en la zona del negocio (día de la semana y minutos desde medianoche)
function ahoraNegocio() {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const get = (t) => p.find((x) => x.type === t).value;
  return { dia: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(get('weekday')), min: Number(get('hour')) * 60 + Number(get('minute')) };
}

function pintarEstado(horario) {
  const { dia, min } = ahoraNegocio();
  const h = horario[dia];
  const abierto = h && h.abre && min >= aMin(h.abre) && min < aMin(h.cierra);
  const el = $('estado');
  el.className = 'sign ' + (abierto ? 'abierto' : 'cerrado');
  el.textContent = abierto ? `Abierto ahora · cerramos a las ${h.cierra}` : 'Cerrado ahora';
}

function pintarHorarios(horario) {
  const hoy = ahoraNegocio().dia;
  $('tabla-horarios').innerHTML = horario.map((h, i) =>
    `<tr${i === hoy ? ' class="hoy"' : ''}><td>${DIAS[i]}</td><td>${h.abre ? `${h.abre} – ${h.cierra}` : 'Cerrado'}</td></tr>`).join('');
}

function pintarProductos(lista) {
  const peso = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
  const grupos = {};
  lista.forEach((p) => (grupos[p.categoria] ||= []).push(p));
  $('lista-productos').innerHTML = Object.entries(grupos).map(([cat, items]) =>
    `<h3>${cat}</h3>` + items.map((p) =>
      `<div class="prod"><div>${p.nombre}${p.descripcion ? `<small>${p.descripcion}</small>` : ''}</div><span class="precio">${peso.format(p.precio)}</span></div>`).join('')).join('');
}

// Formulario: validación y mensaje a WhatsApp
function fechaMinima() {
  const d = new Date(); d.setDate(d.getDate() + 2);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function iniciarFormulario() {
  const form = $('form-pastel');
  $('fecha').min = fechaMinima();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const errores = [];
    Object.entries({ nombre: 'nombre', fecha: 'fecha de entrega', sabor: 'sabor', tamano: 'tamaño', notas: 'notas' })
      .forEach(([k, etiqueta]) => { if (!String(d[k] || '').trim()) errores.push(`Falta completar: ${etiqueta}.`); });
    if (d.fecha && d.fecha < fechaMinima()) errores.push('La entrega debe ser con al menos 48 horas de anticipación.');
    $('errores').textContent = errores.join(' ');
    if (errores.length) return;
    const [y, m, dd] = d.fecha.split('-');
    window.open(waLink(`Hola, quiero encargar un pastel.\nNombre: ${d.nombre.trim()}\nEntrega: ${dd}/${m}/${y}\nSabor: ${d.sabor}\nTamaño: ${d.tamano}\nNotas: ${d.notas.trim()}`), '_blank', 'noopener');
  });
}

async function cargar(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url);
  return r.json();
}

document.addEventListener('DOMContentLoaded', async () => {
  $('anio').textContent = new Date().getFullYear();
  $('wa-flotante').href = waLink('Hola, vi su página y quiero más información.');
  iniciarFormulario();
  try {
    const [horario, productos] = await Promise.all([cargar('horario.json'), cargar('productos.json')]);
    pintarHorarios(horario); pintarEstado(horario); pintarProductos(productos);
    setInterval(() => pintarEstado(horario), 60000);
  } catch (err) {
    $('lista-productos').textContent = 'No pudimos cargar los productos. Escríbenos por WhatsApp.';
    $('estado').textContent = 'Consulta horarios por WhatsApp';
  }
});
