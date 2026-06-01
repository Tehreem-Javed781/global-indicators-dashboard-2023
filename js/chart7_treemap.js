/* ═══════════════════════════════════════════════════════════════════════════
   chart7_treemap.js  –  World Population Treemap (Zoomable)
   Area = population, Color = Life Expectancy, Click continent to zoom
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  window.CHARTS = window.CHARTS || {};

  window.CHARTS.treemap = function (data) {
    const CID = 'treemap-container';
    clearContainer(CID);
    const { w, h } = getContainerDims(CID, 520);

    const clean = data.filter(d => d.Population != null && d.Population > 0 && d.Continent);

    const colorScale = d3.scaleSequential()
      .domain(d3.extent(clean, d => d.Life_Expectancy || 60))
      .interpolator(d3.interpolateRdYlGn);

    // Build hierarchy
    const buildTree = (items, level) => {
      if (level === 'all') {
        const byContinent = d3.group(items, d => d.Continent);
        return {
          name: 'World',
          children: [...byContinent.entries()].map(([cont, countries]) => ({
            name: cont,
            children: countries.map(d => ({
              name: d.Country,
              value: d.Population,
              data: d,
            }))
          }))
        };
      } else {
        const countries = items.filter(d => d.Continent === level);
        return {
          name: level,
          children: countries.map(d => ({
            name: d.Country,
            value: d.Population,
            data: d,
          }))
        };
      }
    };

    let currentLevel = 'all';

    function draw(level) {
      currentLevel = level;
      d3.select(`#${CID}`).selectAll('*').remove();

      // Breadcrumb
      const bc = document.getElementById('treemap-breadcrumb');
      const backBtn = document.getElementById('treemap-back');
      if (bc) bc.textContent = level === 'all' ? 'All Continents' : level;
      if (backBtn) backBtn.style.display = level === 'all' ? 'none' : 'inline-block';

      const root = d3.hierarchy(buildTree(clean, level))
        .sum(d => d.value)
        .sort((a, b) => b.value - a.value);

      d3.treemap()
        .size([w, h])
        .paddingOuter(level === 'all' ? 4 : 2)
        .paddingInner(level === 'all' ? 3 : 1)
        .paddingTop(level === 'all' ? 22 : 0)
        .round(true)(root);

      const svg = d3.select(`#${CID}`).append('svg')
        .attr('width', w).attr('height', h)
        .style('background', 'transparent');

      const leaves = root.leaves();

      // Cells
      const cell = svg.selectAll('.tm-cell')
        .data(leaves)
        .join('g')
        .attr('class', 'tm-cell')
        .attr('transform', d => `translate(${d.x0},${d.y0})`)
        .style('cursor', level === 'all' ? 'zoom-in' : 'default');

      cell.append('rect')
        .attr('width', d => Math.max(0, d.x1 - d.x0))
        .attr('height', d => Math.max(0, d.y1 - d.y0))
        .attr('rx', 2)
        .attr('fill', d => {
          const le = d.data.data?.Life_Expectancy;
          return le != null ? colorScale(le) : (CONTINENT_COLOR[d.data.name] || '#333');
        })
        .attr('fill-opacity', 0)
        .attr('stroke', 'rgba(8,10,15,0.7)')
        .attr('stroke-width', 1)
        .transition().duration(400).delay((_, i) => i * 3)
        .attr('fill-opacity', 0.85);

      // Labels
      cell.filter(d => (d.x1 - d.x0) > 40 && (d.y1 - d.y0) > 22)
        .append('text')
        .attr('x', 5).attr('y', 14)
        .attr('font-size', d => Math.min(12, Math.max(7, (d.x1 - d.x0) / 10)))
        .attr('font-family', 'DM Sans, sans-serif')
        .attr('font-weight', '500')
        .attr('fill', 'rgba(255,255,255,0.92)')
        .text(d => d.data.name)
        .each(function (d) {
          const maxW = d.x1 - d.x0 - 10;
          let t = this;
          while (t.getComputedTextLength && t.getComputedTextLength() > maxW) {
            const txt = d3.select(t).text();
            d3.select(t).text(txt.slice(0, -2) + '…');
          }
        });

      cell.filter(d => (d.x1 - d.x0) > 55 && (d.y1 - d.y0) > 36)
        .append('text')
        .attr('x', 5).attr('y', 27)
        .attr('font-size', d => Math.min(9, Math.max(6, (d.x1 - d.x0) / 13)))
        .attr('font-family', 'DM Mono, monospace')
        .attr('fill', 'rgba(255,255,255,0.5)')
        .text(d => fmt.bigNum(d.data.value || d.value));

      // Continent headers (only at 'all' level)
      if (level === 'all') {
        const contNodes = root.descendants().filter(d => d.depth === 1);
        contNodes.forEach(cn => {
          svg.append('text')
            .attr('x', cn.x0 + 5).attr('y', cn.y0 + 15)
            .attr('font-size', 10)
            .attr('font-family', 'Syne, sans-serif')
            .attr('font-weight', '700')
            .attr('fill', CONTINENT_COLOR[cn.data.name] || '#fff')
            .attr('fill-opacity', 0.9)
            .attr('letter-spacing', '0.06em')
            .text(cn.data.name.toUpperCase());
        });
      }

      // Tooltip + click zoom
      cell.on('mousemove', function (event, d) {
        const country = d.data.data;
        if (!country) return;
        TTip.show(
          TTip.title(country.Country) +
          TTip.row('Population', fmt.bigNum(country.Population)) +
          TTip.row('Life Exp.', country.Life_Expectancy != null ? fmt.dec1(country.Life_Expectancy) + ' yrs' : 'N/A') +
          TTip.row('GDP/Cap', country.GDP_Per_Capita != null ? '$' + fmt.num(Math.round(country.GDP_Per_Capita)) : 'N/A') +
          TTip.row('Continent', country.Continent),
          event.clientX, event.clientY
        );
      })
      .on('mouseleave', () => TTip.hide())
      .on('click', (_, d) => {
        if (level === 'all' && d.parent?.data?.name) draw(d.parent.data.name);
      });
    }

    // Back button
    const backBtn = document.getElementById('treemap-back');
    if (backBtn) {
      // Remove old listener by cloning
      const newBtn = backBtn.cloneNode(true);
      backBtn.parentNode.replaceChild(newBtn, backBtn);
      newBtn.addEventListener('click', () => draw('all'));
    }

    draw('all');
  };
})();
