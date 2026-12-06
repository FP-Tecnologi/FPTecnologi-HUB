# Video tutorial del CRM comercial

Para el equipo comercial. Una comercial de ejemplo (Lucía Ramos, datos inventados) recorre el CRM en tres partes:

1. **Tu día en el CRM**: ingresar, Inicio, menú, nuevo cliente (RUC/DNI), oportunidades, ficha, actividades, embudo, agenda, chat de la web, reportes.
2. **Herramientas de venta**: cotizaciones, presupuestos, landing pages, mailing, recursos, presentaciones, folletos, tarjeta digital.
3. **Tu cuenta**: perfil, notificaciones, tema claro u oscuro, ayuda (Tutorial y Video).

1920×1080, unos 6 minutos, voz Edge TTS `es-PE-CamilaNeural` y subtítulos por frase.

## Cómo rehacerlo

- Texto de cada escena (voz, subtítulo y tomas): `guion.json`.
- Capturas: levantar la API simulada en el puerto 3001 y el CRM en el 3010. Correr `node capturar.cjs <ruta-a-puppeteer>`. Deja los PNG y `focos.json` (los recuadros que se resaltan, medidos en la página).
- Voz: `python voz.py`, con Python 3.12 y `edge-tts`.
- Composición: `node generar.mjs`, luego `npx hyperframes check` y `npm run render`.
- Publicarlo en el CRM: comprimir con ffmpeg (`-crf 26 -movflags +faststart`) a `apps/crm/public/tutorial/tutorial-crm.mp4` y la miniatura `.jpg`.
