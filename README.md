# La ciudad debajo del agua · Lector

Un lector para las entregas de la novela y su primera versión. Permite navegar por capítulos y páginas, ajustar el tamaño de letra y conservar el progreso en el navegador.

## Abrir el lector

Desde esta carpeta, ejecuta:

```sh
python3 -m http.server 8000
```

Abre la dirección del servidor en tu navegador. Es necesario usar un servidor HTTP para que el lector pueda cargar los archivos Markdown. Las flechas izquierda y derecha del teclado también pasan páginas; en pantallas táctiles se puede deslizar horizontalmente sobre la página. El botón «Ampliar lectura» maximiza el espacio dentro del panel, sin activar la pantalla completa del navegador.

Los textos están en los archivos Markdown de la raíz. La versión actual se lee en el orden definido en `app.js`; la primera versión se conserva por separado para compararla.

## Biblia de la saga

El enlace «Biblia de la saga» abre una guía navegable con búsqueda. Incluye el final y los giros previstos: está separada del lector para evitar revelaciones accidentales. La fuente es `Biblia_de_la_saga_plan_general.md`; para regenerar la página HTML después de editarla:

```sh
python3 -m pip install markdown2
python3 scripts/generar_guia.py
```

La página generada es estática y no necesita dependencias para visitarla.
