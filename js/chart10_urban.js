/* ═══════════════════════════════════════════════════════════════════════════
   chart10_urban.js  –  Urbanization % vs GDP per Capita
   Color = continent, size = population
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  window.CHARTS = window.CHARTS || {};

  window.CHARTS.urbanScatter = function (data) {
    const CID = 'urban-container';
    clearContainer(CID);
    const { w, h } = getContainerDims(CID, 520);
    const M = { top: 30, right: 160, bottom: 60, left: 75 };
    const W = w - M.left - M.right;
    const H = h - M.top - M.bottom;

    const continent = document.getElementById('urban-continent')?.value || 'all';
    const clean = data.filter(d =>
      d.Urban_Population_Pct != null && d.GDP_Per_Capita != null &&
      d.GDP_Per_Capita > 0 && d.Urban_Population_Pct >= 0 && d.Urban_Population_Pct <= 105 &&
      (continent === 'all' || d.Continent === continent)
    );

    const svg = d3.select(`#${CID}`).append('svg').attr('width', w).attr('height', h);
    const g = svg.append('g').attr('transform', `translate(${M.left},${M.top})`);

    const xScale = d3.scaleLinear()
      .domain([0, 105]).range([0, W]);

    const yScale = d3.scaleLog()
      .domain([d3.min(clean, d => d.GDP_Per_Capita) * 0.8, d3.max(clean, d => d.GDP_Per_Capita) * 1.2])
      .range([H, 0]);

    const rScale = d3.scaleSqrt()
      .domain(d3.extent(clean, d => d.Population || 1))
      .range([3, 28]);

    // Grid
    g.append('g').attr('class', 'grid')
      .attr('transform', `translate(0,${H})`)
      .call(d3.axisBottom(xScale).tickSize(-H).tickFormat(''))
      .select('.domain').remove();
    g.append('g').attr('class', 'grid')
      .call(d3.axisLeft(yScale).tickSize(-W).tickFormat(''))
      .select('.domain').remove();

    // Axes
    g.append('g').attr('class', 'axis')
      .attr('transform', `translate(0,${H})`)
      .call(d3.axisBottom(xScale).tickFormat(d => d + '%'));
    g.append('g').attr('class', 'axis')
      .call(d3.axisLeft(yScale)
        .tickValues([500, 1000, 2500, 5000, 10000, 25000, 50000, 100000])
        .tickFormat(d => '$' + d3.format('.2s')(d)));

    // Vertical reference lines at 25%, 50%, 75%
    [25, 50, 75].forEach(v => {
      g.append('line')
        .attr('x1', xScale(v)).attr('x2', xScale(v))
        .attr('y1', 0).attr('y2', H)
        .attr('stroke', 'rgba(255,255,255,.06)').attr('stroke-dasharray', '4,4');
      g.append('text').attr('x', xScale(v) + 3).attr('y', H - 6)
        .attr('fill', '#333').attr('font-size', 8).attr('font-family', 'DM Mono, monospace')
        .text(v + '%');
    });

    // Sort so small dots render on top
    const sortedClean = [...clean].sort((a, b) => (b.Population || 0) - (a.Population || 0));

    // Dots
    g.selectAll('.dot-point')
      .data(sortedClean)
      .join('circle')
      .attr('class', 'dot-point')
      .attr('cx', d => xScale(d.Urban_Population_Pct))
      .attr('cy', d => yScale(d.GDP_Per_Capita))
      .attr('r', d => rScale(d.Population || 1))
      .attr('fill', d => CONTINENT_COLOR[d.Continent] || '#666')
      .attr('fill-opacity', 0.7)
      .attr('stroke', 'rgba(255,255,255,0.15)').attr('stroke-width', 0.5)
      .on('mousemove', function (event, d) {
        d3.select(this).attr('fill-opacity', 1).attr('stroke', 'white').attr('stroke-width', 1.5);
        TTip.show(
          TTip.title(d.Country) +
          TTip.row('Urban %', fmt.dec1(d.Urban_Population_Pct) + '%') +
          TTip.row('GDP/Capita', '$' + fmt.num(Math.round(d.GDP_Per_Capita))) +
          TTip.row('Population', fmt.bigNum(d.Population)) +
          TTip.row('Continent', d.Continent || 'N/A'),
          event.clientX, event.clientY
        );
      })
      .on('mouseleave', function () {
        d3.select(this).attr('fill-opacity', 0.7).attr('stroke', 'rgba(255,255,255,0.15)').attr('stroke-width', 0.5);
        TTip.hide();
      });

    // Axis labels
    g.append('text').attr('class', 'axis-label')
      .attr('x', W / 2).attr('y', H + 46).attr('text-anchor', 'middle')
      .text('Urban Population (%)');
    g.append('text').attr('class', 'axis-label')
      .attr('transform', 'rotate(-90)').attr('x', -H / 2).attr('y', -58)
      .attr('text-anchor', 'middle').text('GDP per Capita (USD, log scale)');

    // Legend
    const leg = svg.append('g').attr('transform', `translate(${M.left + W + 18},${M.top + 10})`);
    leg.append('text').attr('y', -8).attr('fill', '#666').attr('font-size', 9)
      .attr('font-family', 'DM Mono, monospace').attr('letter-spacing', '.1em').text('CONTINENT');
    const conts = [...new Set(clean.map(d => d.Continent).filter(Boolean))].sort();
    conts.forEach((c, i) => {
      const row = leg.append('g').attr('transform', `translate(0,${i * 20})`);
      row.append('circle').attr('r', 5.5).attr('fill', CONTINENT_COLOR[c] || '#666').attr('fill-opacity', 0.8);
      row.append('text').attr('x', 12).attr('y', 4).attr('fill', '#aaa')
        .attr('font-size', 10.5).attr('font-family', 'DM Sans, sans-serif').text(c);
    });
  };
})();
