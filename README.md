[index.html](https://github.com/user-attachments/files/35781293/index.html)
# la-espiga-dorada<!DOCTYPE html>
<html lang="es-MX">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Panadería La Espiga Dorada · Pan dulce y pasteles por encargo</title>
<meta name="description" content="Pan dulce, bolillo y pasteles por encargo hechos cada día. Consulta precios, horarios y pide tu pastel por WhatsApp.">
<meta name="theme-color" content="#1e1b3a">
<link rel="canonical" href="https://TU-USUARIO.github.io/la-espiga-dorada/">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_MX">
<meta property="og:title" content="Panadería La Espiga Dorada">
<meta property="og:description" content="Pan dulce, bolillo y pasteles por encargo. Pide el tuyo por WhatsApp.">
<meta property="og:url" content="https://TU-USUARIO.github.io/la-espiga-dorada/">
<meta property="og:image" content="https://TU-USUARIO.github.io/la-espiga-dorada/og.webp">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"Bakery","name":"Panadería La Espiga Dorada","telephone":"+52 55 1234 5678","priceRange":"$","servesCuisine":"Panadería mexicana","url":"https://TU-USUARIO.github.io/la-espiga-dorada/",
"address":{"@type":"PostalAddress","streetAddress":"Calle Ejemplo 123, Col. Centro","addressLocality":"Ciudad de México","addressCountry":"MX"},
"openingHoursSpecification":[
{"@type":"OpeningHoursSpecification","dayOfWeek":["Monday","Tuesday","Wednesday","Thursday","Friday"],"opens":"07:00","closes":"20:00"},
{"@type":"OpeningHoursSpecification","dayOfWeek":"Saturday","opens":"07:00","closes":"21:00"},
{"@type":"OpeningHoursSpecification","dayOfWeek":"Sunday","opens":"08:00","closes":"15:00"}],
"sameAs":["https://facebook.com/","https://instagram.com/"]}
</script>
<link rel="stylesheet" href="styles.css">
<script src="app.js" defer></script>
</head>
<body>
<a class="skip" href="#productos">Saltar al contenido</a>
<header class="top">
  <a class="logo" href="#inicio">La Espiga Dorada</a>
  <nav aria-label="Principal">
    <a href="#productos">Productos</a><a href="#pasteles">Pasteles</a><a href="#nosotros">Nosotros</a><a href="#horarios">Horarios</a><a href="#ubicacion">Ubicación</a>
  </nav>
</header>

<main>
<section id="inicio" class="hero">
  <p class="sign" id="estado" role="status" aria-live="polite">Revisando horario…</p>
  <h1>Pan de hoy,<br>pastel para tu fiesta.</h1>
  <p class="lead">Horneamos desde las 5 de la mañana en la colonia desde hace 15 años. Mira precios, horarios y pide tu pastel sin esperar respuesta.</p>
  <div class="cta">
    <a class="btn" href="#pasteles">Pedir un pastel</a>
    <a class="btn ghost" href="#productos">Ver precios</a>
  </div>
</section>

<section id="productos" class="wrap">
  <h2>Productos y precios</h2>
  <div id="lista-productos" aria-live="polite"><p>Cargando productos…</p></div>
</section>

<section id="pasteles" class="wrap band">
  <h2>Pasteles por encargo</h2>
  <p>Pídelo con al menos 48 horas de anticipación. Llena el formulario y te abrimos el chat de WhatsApp con tu pedido listo.</p>
  <form id="form-pastel" novalidate>
    <label for="nombre">Nombre</label>
    <input id="nombre" name="nombre" autocomplete="name" required>
    <label for="fecha">Fecha de entrega</label>
    <input id="fecha" name="fecha" type="date" required>
    <label for="sabor">Sabor</label>
    <select id="sabor" name="sabor" required>
      <option value="">Elige un sabor</option><option>Tres leches</option><option>Chocolate</option><option>Vainilla con fresas</option><option>Zanahoria</option>
    </select>
    <label for="tamano">Tamaño</label>
    <select id="tamano" name="tamano" required>
      <option value="">Elige un tamaño</option><option>Chico (8 personas)</option><option>Mediano (15 personas)</option><option>Grande (25 personas)</option>
    </select>
    <label for="notas">Notas (dedicatoria, alergias, etc.)</label>
    <textarea id="notas" name="notas" rows="3" required></textarea>
    <p id="errores" class="errores" role="alert"></p>
    <button class="btn" type="submit">Enviar pedido por WhatsApp</button>
  </form>
</section>

<section id="nosotros" class="wrap">
  <h2>Nosotros</h2>
  <p>La Espiga Dorada es un negocio familiar. Empezamos con una charola de bolillos y hoy hacemos pan dulce, bolillo y pasteles para las fiestas de la colonia. Todo se hornea el mismo día.</p>
</section>

<section id="horarios" class="wrap band">
  <h2>Horarios</h2>
  <table><caption class="sr">Horario de atención por día</caption><tbody id="tabla-horarios"></tbody></table>
</section>

<section id="ubicacion" class="wrap">
  <h2>Ubicación</h2>
  <p>Calle Ejemplo 123, Col. Centro, Ciudad de México.</p>
  <iframe title="Mapa de Google con la ubicación de la panadería" loading="lazy" referrerpolicy="no-referrer-when-downgrade"
    src="https://www.google.com/maps?q=Zocalo+Ciudad+de+Mexico&output=embed"></iframe>
</section>
</main>

<footer>
  <p>© <span id="anio"></span> Panadería La Espiga Dorada</p>
  <p><a href="https://facebook.com/" rel="noopener">Facebook</a> · <a href="https://instagram.com/" rel="noopener">Instagram</a></p>
</footer>

<a id="wa-flotante" class="wa" href="#" aria-label="Escribir por WhatsApp">WhatsApp</a>
</body>
</html>
