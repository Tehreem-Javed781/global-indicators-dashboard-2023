/* ═══════════════════════════════════════════════════════════════════════════
   chart1_choropleth.js  –  Interactive World Choropleth Map
   Loads world GeoJSON from CDN, joins with WORLD_DATA, supports zoom/pan,
   swappable metric, tooltip.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* Country name synonyms (GeoJSON name → our dataset name) */
  const NAME_MAP = {
    'United States of America': 'United States',
    'USA': 'United States',    
    'Democratic Republic of the Congo': 'Democratic Republic of the Congo',
    'Republic of Congo': 'Congo',
    'Viet Nam': 'Vietnam',
    "Côte d'Ivoire": 'Ivory Coast',
    'Ivory Coast': 'Ivory Coast',
    'Russian Federation': 'Russia',
    'Iran (Islamic Republic of)': 'Iran',
    "Lao PDR": 'Laos',
    'Syrian Arab Republic': 'Syria',
    'Republic of Korea': 'South Korea',
    "Dem. Rep. Korea": 'North Korea',
    "United Republic of Tanzania": 'Tanzania',
    'Bolivia (Plurinational State of)': 'Bolivia',
    'Venezuela (Bolivarian Republic of)': 'Venezuela',
    'Moldova, Republic of': 'Moldova',
    'Republic of Moldova': 'Moldova',
    'Macedonia': 'North Macedonia',
    'Taiwan, Province of China': 'Taiwan',
    'Czechia': 'Czech Republic',
    'Burma': 'Myanmar',
    'Congo': 'Republic of the Congo',
    'Swaziland': 'Eswatini',
    'The Gambia': 'Gambia',
    'England': 'United Kingdom',
    'Greenland': 'Denmark',
    'Scotland': 'United Kingdom',
    'Wales': 'United Kingdom',
    'Northern Ireland': 'United Kingdom',
  };

  const METRIC_META = {
    Life_Expectancy:         { label: 'Life Expectancy',      unit: 'yrs',  fmt: d3.format('.1f'), scheme: d3.interpolateRdYlGn,   domain: [45, 85] },
    GDP_Per_Capita:          { label: 'GDP per Capita',       unit: 'USD',  fmt: d => '$' + d3.format(',.0f')(d), scheme: d3.interpolateYlOrRd, domain: [0, 60000], log: true },
    Infant_Mortality:        { label: 'Infant Mortality',     unit: '/1k',  fmt: d3.format('.1f'), scheme: d3.interpolateOrRd,    domain: [1, 80], rev: true },
    Physicians_Per_Thousand: { label: 'Physicians per 1000',  unit: '/1k',  fmt: d3.format('.2f'), scheme: d3.interpolateBlues,   domain: [0, 5] },
    Birth_Rate:              { label: 'Birth Rate',           unit: '/1k',  fmt: d3.format('.1f'), scheme: d3.interpolatePuRd,    domain: [5, 50] },
    Fertility_Rate:          { label: 'Fertility Rate',       unit: 'avg',  fmt: d3.format('.1f'), scheme: d3.interpolateRdPu,    domain: [1, 7] },
  };

  window.CHARTS = window.CHARTS || {};

  window.CHARTS.choropleth = function (data) {
    const CID = 'choropleth-container';
    clearContainer(CID);
    const { w, h } = getContainerDims(CID, 520);

    const metricKey = document.getElementById('choropleth-metric')?.value || 'Life_Expectancy';
    const meta      = METRIC_META[metricKey] || METRIC_META.Life_Expectancy;

    /* Build lookup: normalized country name → data row */
    const lookup = new Map();
    data.forEach(d => {
      if (d.Country) lookup.set(d.Country.trim(), d);
    });

    /* SVG */
    const svg = d3.select(`#${CID}`).append('svg')
      .attr('width', w).attr('height', h)
      .style('background', 'transparent');

    const g = svg.append('g');

    /* Colour scale */
    let colorScale;
    const validVals = data.map(d => d[metricKey]).filter(v => v != null && isFinite(v));
    const [lo, hi] = meta.domain;

    if (meta.log) {
      colorScale = d3.scaleSequentialLog()
        .domain([Math.max(lo, 1), hi])
        .interpolator(meta.scheme);
    } else {
      colorScale = d3.scaleSequential()
        .domain(meta.rev ? [hi, lo] : [lo, hi])
        .interpolator(meta.scheme);
    }

    /* Projection */
    const projection = d3.geoNaturalEarth1()
      .scale(w / 6.5)
      .translate([w / 2, h / 2 + 20]);
    const path = d3.geoPath().projection(projection);

    /* Graticule */
    const graticule = d3.geoGraticule().step([30, 30]);
    g.append('path')
      .datum(graticule())
      .attr('class', 'graticule')
      .attr('d', path)
      .attr('fill', 'none')
      .attr('stroke', 'rgba(255,255,255,.04)')
      .attr('stroke-width', .4);

    /* Load world GeoJSON */
    const GEO_URL = 'https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson';

    d3.json(GEO_URL).then(world => {
      g.selectAll('.country-path')
        .data(world.features)
        .join('path')
        .attr('class', 'country-path')
        .attr('d', path)
        .attr('fill', feature => {
          const rawName = feature.properties.name;
          const key = NAME_MAP[rawName] || rawName;
          const row = lookup.get(key);
          const val = row ? row[metricKey] : null;
          return (val != null && isFinite(val)) ? colorScale(val) : '#1c1f2a';
        })
        .on('mousemove', function (event, feature) {
          const rawName = feature.properties.name;
          const key = NAME_MAP[rawName] || rawName;
          const row = lookup.get(key);
          let html = TTip.title(rawName);
          if (row) {
            const val = row[metricKey];
            html += TTip.row(meta.label, val != null ? meta.fmt(val) + ' ' + meta.unit : 'N/A');
            html += TTip.row('Life Expectancy', row.Life_Expectancy != null ? fmt.dec1(row.Life_Expectancy) + ' yrs' : 'N/A');
            html += TTip.row('GDP / Capita', row.GDP_Per_Capita != null ? '$' + fmt.num(Math.round(row.GDP_Per_Capita)) : 'N/A');
            html += TTip.row('Population', row.Population != null ? fmt.bigNum(row.Population) : 'N/A');
          } else {
            html += TTip.row('Data', 'Not available');
          }
          TTip.show(html, event.clientX, event.clientY);
        })
        .on('mouseleave', () => TTip.hide());

      /* Legend */
      drawLegend(svg, colorScale, meta, w, h);
    }).catch(() => {
      svg.append('text')
        .attr('x', w / 2).attr('y', h / 2)
        .attr('text-anchor', 'middle')
        .attr('fill', '#888')
        .attr('font-size', 13)
        .text('Map requires internet connection to load GeoJSON.');
    });

    /* Zoom */
    const zoom = d3.zoom()
      .scaleExtent([0.8, 12])
      .on('zoom', e => g.attr('transform', e.transform));
    svg.call(zoom);

    /* Reset button */
    document.getElementById('choropleth-reset')?.addEventListener('click', () => {
      svg.transition().duration(500).call(zoom.transform, d3.zoomIdentity);
    }, { once: true });
  };

  /* ─── LEGEND ─────────────────────────────────────────────────────────────── */
  function drawLegend(svg, scale, meta, W, H) {
    const lw = 180, lh = 10, lx = 28, ly = H - 44;
    const defs = svg.append('defs');
    const gradId = 'choro-grad-' + Date.now();
    const grad = defs.append('linearGradient').attr('id', gradId);
    const stops = d3.range(0, 1.01, .1);
    stops.forEach(t => {
      grad.append('stop')
        .attr('offset', `${t * 100}%`)
        .attr('stop-color', scale.interpolator()(meta.rev ? 1 - t : t));
    });

    const lg = svg.append('g').attr('transform', `translate(${lx},${ly})`);
    lg.append('text')
      .attr('x', 0).attr('y', -6)
      .attr('fill', '#888').attr('font-size', 9.5)
      .attr('font-family', 'DM Mono, monospace')
      .text(meta.label);
    lg.append('rect')
      .attr('width', lw).attr('height', lh)
      .attr('rx', 3).attr('fill', `url(#${gradId})`);
    const dom = scale.domain();
    [dom[0], dom[1]].forEach((v, i) => {
      lg.append('text')
        .attr('x', i === 0 ? 0 : lw).attr('y', lh + 13)
        .attr('text-anchor', i === 0 ? 'start' : 'end')
        .attr('fill', '#888').attr('font-size', 8.5)
        .attr('font-family', 'DM Mono, monospace')
        .text(meta.fmt(v));
    });
  }
})();
