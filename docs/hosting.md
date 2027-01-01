# Hosting estático de Bayzen — cabeceras recomendadas

Bayzen es una app sin backend: `dist/index.html` (dividido) o `dist/bayzen.html`
(single-file) se sirve desde cualquier hosting estático. Recomendaciones de
respuesta (ajusta a tu servidor):

## Nginx

```nginx
server {
    listen 443 ssl http2;
    server_name taller.example.com;
    root /var/www/bayzen/dist;
    index index.html;

    # La app funciona en file://, pero la sincronización por carpeta
    # (showDirectoryPicker) exige contexto seguro: https o localhost.
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;

    # HTML sin caché agresiva (actualizaciones inmediatas); assets con hash, 1 año.
    location = /index.html {
        add_header Cache-Control "no-cache";
    }
    location /assets/ {
        add_header Cache-Control "public, max-age=31536000, immutable";
    }
}
```

## Apache (`.htaccess`)

```apache
<IfModule mod_headers.c>
  Header set X-Content-Type-Options "nosniff"
  Header set Referrer-Policy "strict-origin-when-cross-origin"
  Header set Permissions-Policy "camera=(), microphone=(), geolocation=()"
</IfModule>
<FilesMatch "\.(html)$">
  Header set Cache-Control "no-cache"
</FilesMatch>
<FilesMatch "\.(js|css|woff2|glb|png|jpg|jpeg|svg)$">
  Header set Cache-Control "public, max-age=31536000, immutable"
</FilesMatch>
```

## Notas

- **CSP**: con el build single-file (`vite-plugin-singlefile`) todo el JS/CSS va
  dentro del HTML; una CSP estricta debe permitir `'unsafe-inline'` para ese
  artefacto o preferir el build dividido con hashes. Las fotos y GLB se cargan
  de terceros (Wikimedia/Openverse/CDN de GitHub/Sketchfab): piensa en
  `img-src https: data: blob:` y `connect-src https: blob:` si añades una CSP.
- **Sin Service Worker**: la app no registra SW a propósito (funciona en
  `file://`); la PWA es instalable vía manifest pero sin precache offline.
- **Datos**: todo vive en el navegador (localStorage + IndexedDB). Sirve la app
  desde **un único origen estable** por equipo: cambiar de dominio/puerto
  presenta una base de datos vacía (los datos no viajan entre orígenes).
