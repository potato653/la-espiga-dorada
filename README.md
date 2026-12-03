# Panadería La Espiga Dorada

Sitio estático (HTML + CSS + JS sin frameworks) para un negocio local.

## Cómo correrlo
`fetch()` no funciona abriendo el archivo directo, usa un servidor local:
`python3 -m http.server 8000` y abre http://localhost:8000

## Cómo editar
- **Productos y precios:** `productos.json` (nombre, categoría, precio). Una categoría nueva se crea sola.
- **Horarios:** `horario.json`, 7 días empezando en domingo. Para cerrar un día: `{}`.
- **WhatsApp:** cambia `WHATSAPP` en `app.js`.
- **Dominio:** reemplaza `TU-USUARIO.github.io/la-espiga-dorada` en `index.html`, `sitemap.xml` y `robots.txt`.

## Decisiones
- Mobile-first, una columna que crece a 56rem.
- Horario y fechas se calculan en zona `America/Mexico_City`, no en la del visitante.
- "48 horas" = la fecha de entrega debe ser mínimo hoy + 2 días (se valida en el input y en JS).
- Modo oscuro con `prefers-color-scheme`. Sin librerías ni fuentes externas para mejorar rendimiento.
- Pendiente: fotos en WebP con `loading="lazy"` y `og.webp` (1200×630) para Open Graph.

## Publicar
GitHub → Settings → Pages → rama `main`, carpeta `/root`.
