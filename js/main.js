/* ═══════════════════════════════════════════════════════════════════════════
   main.js  –  Entry point: stats, navigation, tooltip helper, chart init
   ═══════════════════════════════════════════════════════════════════════════ */

// ─── GLOBAL TOOLTIP ──────────────────────────────────────────────────────────
const TTip = (() => {
  const el = document.getElementById('tooltip');
  let _hide;
  return {
    show(html, x, y) {
      clearTimeout(_hide);
      el.innerHTML = html;
      el.classList.add('visible');
      TTip.move(x, y);
    },
    move(x, y) {
      const pad = 14, W = window.innerWidth, H = window.innerHeight;
      const ew = el.offsetWidth + pad, eh = el.offsetHeight + pad;
      el.style.left = (x + pad + ew > W ? x - ew : x + pad) + 'px';
      el.style.top  = (y + pad + eh > H ? y - eh : y + pad) + 'px';
    },
    hide() {
      _hide = setTimeout(() => el.classList.remove('visible'), 80);
    },
    row(k, v) { return `<div class="tooltip-row"><span class="tooltip-key">${k}</span><span class="tooltip-val">${v}</span></div>`; },
    title(t)  { return `<div class="tooltip-title">${t}</div>`; },
  };
})();
window.TTip = TTip;

// ─── COLOUR PALETTE ──────────────────────────────────────────────────────────
const COLORS = {
  cyan:   '#00d4ff',
  green:  '#00ff88',
  orange: '#ff6b35',
  pink:   '#ff3d7f',
  yellow: '#ffd60a',
  purple: '#9b5de5',
  blue:   '#4361ee',
  teal:   '#00c9b1',
};
window.COLORS = COLORS;

const CONTINENT_COLOR = {
  'Africa':        '#ff6b35',
  'Asia':          '#00d4ff',
  'Europe':        '#9b5de5',
  'North America': '#00ff88',
  'South America': '#ffd60a',
  'Oceania':       '#ff3d7f',
  'Other':         '#666',
};
window.CONTINENT_COLOR = CONTINENT_COLOR;

// ─── FORMATTERS ──────────────────────────────────────────────────────────────
const fmt = {
  num:     d3.format(','),
  money:   d3.format('$,.0f'),
  moneyK:  v => v >= 1e9 ? `$${d3.format('.2f')(v/1e9)}B` : v >= 1e6 ? `$${d3.format('.2f')(v/1e6)}M` : `$${d3.format(',.0f')(v)}`,
  pct:     d3.format('.1f'),
  dec1:    d3.format('.1f'),
  dec2:    d3.format('.2f'),
  bigNum:  v => v >= 1e12 ? `${d3.format('.2f')(v/1e12)}T` : v >= 1e9 ? `${d3.format('.2f')(v/1e9)}B` : v >= 1e6 ? `${d3.format('.2f')(v/1e6)}M` : d3.format(',')(v),
};
window.fmt = fmt;

// ─── UTILITY ─────────────────────────────────────────────────────────────────
function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
window.debounce = debounce;

function getContainerDims(id, fallbackH = 500) {
  const el = document.getElementById(id);
  if (!el) return { w: 800, h: fallbackH };
  const rect = el.getBoundingClientRect();
  return { w: rect.width || 800, h: rect.height || fallbackH };
}
window.getContainerDims = getContainerDims;

function clearContainer(id) {
  d3.select(`#${id}`).selectAll('*').remove();
}
window.clearContainer = clearContainer;

function showNoData(id, msg = 'No data after preprocessing.py') {
  const el = document.getElementById(id);
  if (!el) return;
  el.innerHTML = `<div class="no-data-msg"><span>⚠</span><span>${msg}</span></div>`;
}

// ─── INIT ────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  if (!window.WORLD_DATA || window.WORLD_DATA.length === 0) {
    document.querySelectorAll('.chart-container').forEach(el => {
      el.innerHTML = `<div class="no-data-msg">
        <span>⚠</span>
        <span>Run <code>python preprocessing.py</code> first to generate data/data.js</span>
      </div>`;
    });
    return;
  }

  const data = window.WORLD_DATA;

  // Compute per-capita CO2 (not always in source)
  data.forEach(d => {
    d.co2_per_capita = (d.CO2_Emissions && d.Population)
      ? d.CO2_Emissions / d.Population * 1e6   // per million pop
      : null;
  });

  // ── HERO STATS ─────────────────────────────────────────────────────────────
  const le  = data.map(d => d.Life_Expectancy).filter(v => v != null);
  const gdp = data.map(d => d.GDP_Per_Capita).filter(v => v != null);
  const pop = data.map(d => d.Population).filter(v => v != null);
  const im  = data.map(d => d.Infant_Mortality).filter(v => v != null);
  const ph  = data.map(d => d.Physicians_Per_Thousand).filter(v => v != null);

  const avg  = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
  const med  = arr => { const s = [...arr].sort((a,b)=>a-b); return s[Math.floor(s.length/2)]; };

  setText('stat-countries',  data.length);
  setText('stat-life-exp',   fmt.dec1(avg(le)) + ' yrs');
  setText('stat-gdp',        '$' + fmt.bigNum(med(gdp)));
  setText('stat-pop',        fmt.bigNum(pop.reduce((a,b)=>a+b,0)));
  setText('stat-infant',     fmt.dec1(avg(im)));
  setText('stat-physicians', fmt.dec2(avg(ph)));

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  // ── DRAW ALL CHARTS ────────────────────────────────────────────────────────
  const draw = window.CHARTS || {};
  const safeCall = (fn, ...args) => { try { fn(...args); } catch(e) { console.warn(fn.name, e); } };

  safeCall(draw.choropleth,    data);
  safeCall(draw.bubble,        data);
  safeCall(draw.gdpBar,        data);
  safeCall(draw.scatterBirth,  data);
  safeCall(draw.heatmap,       data);
  safeCall(draw.histogram,     data);
  safeCall(draw.treemap,       data);
  safeCall(draw.physicians,    data);
  safeCall(draw.co2Bar,        data);
  safeCall(draw.urbanScatter,  data);
  safeCall(draw.unemployment,  data);
  safeCall(draw.education,     data);
  safeCall(draw.fertility,     data);
  safeCall(draw.parallel,      data);

  // ── CONTROLS WIRING ───────────────────────────────────────────────────────
  on('choropleth-metric',    'change', () => safeCall(draw.choropleth, data));
  on('choropleth-reset',     'click',  () => safeCall(draw.choropleth, data));
  on('gdpbar-n',             'change', () => safeCall(draw.gdpBar,     data));
  on('gdpbar-metric',        'change', () => safeCall(draw.gdpBar,     data));
  on('bubble-continent',     'change', () => safeCall(draw.bubble,     data));
  on('histogram-continent',  'change', () => safeCall(draw.histogram,  data));
  on('co2-metric',           'change', () => safeCall(draw.co2Bar,     data));
  on('co2-n',                'change', () => safeCall(draw.co2Bar,     data));
  on('parallel-color',       'change', () => safeCall(draw.parallel,   data));

  function on(id, event, fn) {
    const el = document.getElementById(id);
    if (el) el.addEventListener(event, fn);
  }

  // ── SIDEBAR NAV ────────────────────────────────────────────────────────────
  const navItems = document.querySelectorAll('.nav-item');
  const sections = document.querySelectorAll('section[id]');

  // Click
  navItems.forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      const target = item.dataset.target;
      const sec = document.getElementById(target);
      if (sec) sec.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Scroll spy
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        navItems.forEach(n => n.classList.toggle('active', n.dataset.target === id));
      }
    });
  }, { threshold: 0.35 });
  sections.forEach(s => observer.observe(s));

  // ── RESIZE ─────────────────────────────────────────────────────────────────
  window.addEventListener('resize', debounce(() => {
    safeCall(draw.choropleth,    data);
    safeCall(draw.bubble,        data);
    safeCall(draw.gdpBar,        data);
    safeCall(draw.scatterBirth,  data);
    safeCall(draw.heatmap,       data);
    safeCall(draw.histogram,     data);
    safeCall(draw.treemap,       data);
    safeCall(draw.physicians,    data);
    safeCall(draw.co2Bar,        data);
    safeCall(draw.urbanScatter,  data);
    safeCall(draw.unemployment,  data);
    safeCall(draw.education,     data);
    safeCall(draw.fertility,     data);
    safeCall(draw.parallel,      data);
  }, 400));
});
