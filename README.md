# FANI México Panel

Panel histórico de avistamientos de Fenómenos Aéreos No Identificados (FANI/OVNI) en la República Mexicana.

Dashboard interactivo que visualiza 326 reportes ciudadanos del NUFORC (1944–2026) y 6 casos notables documentados sobre un mapa coroplético de los 32 estados.

## Vista previa

**Datos mostrados:**
- 326 avistamientos NUFORC asignados a 24 estados vía point-in-polygon
- 6 casos notables con tres niveles de evidencia: oficial, hemerográfico y ciudadano
- Rango temporal: 1944–2026

## Casos notables incluidos

| Caso | Año | Estado | Evidencia |
|------|-----|--------|-----------|
| Incidente Coyame | 1974 | Chihuahua | Hemerográfico |
| Avistamientos del Eclipse Solar | 1991 | Ciudad de México | Ciudadano masivo |
| Incidente FLIR — Fuerza Aérea Mexicana | 2004 | Campeche | Oficial (FAM/SEDENA) |
| Objeto cilíndrico en Popocatépetl | 2012 | Puebla | Hemerográfico |
| Encuentros de Juanito Juan | 2022 | Tamaulipas | Ciudadano |
| Esfera sobre Pico de Orizaba | 2025 | Veracruz | Ciudadano |

## Funcionalidades

- Mapa coroplético de México coloreado por densidad de avistamientos por estado
- Marcadores de estrella para casos notables con colores por nivel de evidencia
- Slider temporal para filtrar por rango de años
- Filtro por forma del objeto (disco, esfera, triángulo, luz, etc.)
- Panel lateral al hacer click en un estado o caso notable
- Gráfica de barras de avistamientos por año
- Tooltip al hover sobre cada estado
- Toggle para mostrar/ocultar la capa de casos notables
- Responsive: desktop, tablet y mobile

## Stack

- React 18 + Vite
- D3.js v7 (mapa + gráficas)
- topojson-client (conversión TopoJSON a GeoJSON)
- Sin frameworks de UI adicionales

## Fuentes de datos

| Capa | Fuente | Registros |
|------|--------|-----------|
| Ciudadano estructurado | [NUFORC](https://nuforc.org) — dataset GitHub + scraping web | 326 |
| Casos notables | [Grokipedia](https://grokipedia.com/page/UFO_sightings_in_Mexico), SEDENA/FAM, prensa | 6 |
| GeoJSON estados | INEGI (TopoJSON con 32 polígonos estatales) | 32 |

## Instalación

```bash
npm install
npm run dev
```

Para regenerar los datos desde cero:

```bash
# Descargar y filtrar dataset NUFORC original (~81K → ~227 México)
npm run preprocess

# Fusionar datos scrapeados de nuforc.org (100 registros adicionales)
node scripts/merge-nuforc-web.mjs

# Traducir descripciones al español
node scripts/translate-full.mjs
```

## Arquitectura de datos

El modelo contempla tres capas de evidencia, de las cuales dos están implementadas:

```
┌─────────────────────────────────────────┐
│  Capa 1: Oficial (SEDENA/SENEAM/FAM)   │  ← 1 caso (Campeche 2004)
├─────────────────────────────────────────┤
│  Capa 2: Hemerográfico (prensa)         │  ← 2 casos (Coyame, Popocatépetl)
├─────────────────────────────────────────┤
│  Capa 3: Ciudadano estructurado         │  ← 326 NUFORC + 3 casos notables
└─────────────────────────────────────────┘
```

## Estructura del proyecto

```
├── public/
│   ├── mexico-states.json          # TopoJSON INEGI (32 estados)
│   ├── mexico-sightings.json       # 326 avistamientos procesados
│   └── mexico-notable-cases.json   # 6 casos notables curados
├── scripts/
│   ├── preprocess.mjs              # CSV NUFORC → JSON filtrado
│   ├── merge-nuforc-web.mjs        # Fusión con datos scrapeados
│   ├── nuforc-scraped-raw.json     # Datos crudos de nuforc.org
│   └── translate-*.mjs             # Scripts de traducción
└── src/
    ├── App.jsx / App.css           # Layout y tema oscuro
    ├── components/
    │   ├── MexicoMap.jsx           # Mapa D3 + marcadores
    │   ├── StatePanel.jsx          # Panel de avistamientos por estado
    │   ├── NotableCasePanel.jsx    # Panel de caso notable
    │   ├── NotableCasesList.jsx    # Barra de casos documentados
    │   ├── TimeChart.jsx           # Gráfica temporal
    │   ├── TimeSlider.jsx          # Slider de años
    │   ├── ShapeFilter.jsx         # Filtro de forma
    │   ├── LayerToggle.jsx         # Toggle de capas
    │   ├── StatsBar.jsx            # Contador
    │   └── Tooltip.jsx             # Tooltip hover
    ├── hooks/
    │   └── useFilteredData.js      # Filtrado reactivo central
    └── utils/
        ├── constants.js            # Paleta y configuración
        └── geo.js                  # Proyección y escala de color
```

## Licencia

MIT
