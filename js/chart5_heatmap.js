/* ═══════════════════════════════════════════════════════════════════════════
   chart5_heatmap.js  –  Pearson Correlation Heatmap
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  window.CHARTS = window.CHARTS || {};

  const VARS = [
    { key: 'Life_Expectancy',          label: 'Life Exp.' },
    { key: 'GDP_Per_Capita',           label: 'GDP/Cap' },
    { key: 'Birth_Rate',               label: 'Birth Rate' },
    { key: 'Infant_Mortality',         label: 'Infant Mort.' },
    { key: 'Physicians_Per_Thousand',  label: 'Physicians' },
    { key: 'Fertility_Rate',           label: 'Fertility' },
    { key: 'Urban_Population_Pct',     label: 'Urban %' },
    { key: 'Primary_Education_Enrollment', label: 'Primary Edu.' },
    { key: 'Tertiary_Education_Enrollment',label: 'Tertiary Edu.' },
    { key: 'Unemployment_Rate',        label: 'Unemploy.' },
    { key: 'OOP_Health_Expenditure',   label: 'OOP Health' },
    { key: 'CO2_Emissions',            label: 'CO₂ Emiss.' },
  ];

  function pearson(xs, ys) {
    const n = xs.length;
    if (n < 3) return 0;
    const mx = xs.reduce((a,b)=>a+b,0)/n;
    const my = ys.reduce((a,b)=>a+b,0)/n;
    let num=0, dx2=0, dy2=0;
    for (let i=0;i<n;i++){
      const dx=xs[i]-mx, dy=ys[i]-my;
      num+=dx*dy; dx2+=dx*dx; dy2+=dy*dy;
    }
    return (dx2===0||dy2===0) ? 0 : num/Math.sqrt(dx2*dy2);
  }

  window.CHARTS.heatmap = function (data) {
    const CID = 'heatmap-container';
    clearContainer(CID);
    const { w, h } = getContainerDims(CID, 560);

    const vars = VARS.filter(v => data.some(d => d[v.key] != null));
    const nv   = vars.length;
    const M    = { top: 40, right: 30, bottom: 80, left: 100 };
    const side = Math.min((w - M.left - M.right) / nv, (h - M.top - M.bottom) / nv);
    const W    = side * nv;
    const H    = side * nv;

    const svg = d3.select(`#${CID}`).append('svg')
      .attr('width', W + M.left + M.right)
      .attr('height', H + M.top + M.bottom);

    const g = svg.append('g').attr('transform', `translate(${M.left},${M.top})`);

    // Compute correlation matrix
    const matrix = [];
    vars.forEach((vi, i) => {
      vars.forEach((vj, j) => {
        const pairs = data
          .filter(d => d[vi.key] != null && d[vj.key] != null)
          .map(d => [+d[vi.key], +d[vj.key]]);
        const r = pearson(pairs.map(p=>p[0]), pairs.map(p=>p[1]));
        matrix.push({ i, j, r, vi: vi.label, vj: vj.label });
      });
    });

    const colorScale = d3.scaleDiverging()
      .domain([-1, 0, 1])
      .interpolator(d3.interpolateRdBu);

    // Cells
    g.selectAll('.hm-cell')
      .data(matrix)
      .join('rect')
      .attr('class', 'hm-cell')
      .attr('x', d => d.j * side)
      .attr('y', d => d.i * side)
      .attr('width', side - 1)
      .attr('height', side - 1)
      .attr('rx', 2)
      .attr('fill', d => colorScale(d.r))
      .attr('fill-opacity', 0)
      .style('cursor', 'pointer')
      .on('mousemove', function (event, d) {
        TTip.show(
          TTip.title(`${d.vi} × ${d.vj}`) +
          TTip.row('Pearson r', fmt.dec2(d.r)) +
          TTip.row('Strength', Math.abs(d.r) > 0.7 ? 'Strong' : Math.abs(d.r) > 0.4 ? 'Moderate' : 'Weak') +
          TTip.row('Direction', d.r > 0 ? '↑ Positive' : '↓ Negative'),
          event.clientX, event.clientY
        );
      })
      .on('mouseleave', () => TTip.hide())
      .transition().duration(400).delay((d, i) => i * 2)
      .attr('fill-opacity', 0.9);

    // Cell text
    g.selectAll('.hm-text')
      .data(matrix)
      .join('text')
      .attr('class', 'hm-text')
      .attr('x', d => d.j * side + side / 2)
      .attr('y', d => d.i * side + side / 2 + 4)
      .attr('text-anchor', 'middle')
      .attr('font-size', Math.max(8, Math.min(side * 0.3, 11)))
      .attr('font-family', 'DM Mono, monospace')
      .attr('fill', d => Math.abs(d.r) > 0.5 ? 'white' : '#888')
      .attr('fill-opacity', 0.85)
      .text(d => d.r.toFixed(2));

    // Row labels
    g.selectAll('.hm-row-label')
      .data(vars)
      .join('text')
      .attr('class', 'hm-row-label')
      .attr('x', -8)
      .attr('y', (_, i) => i * side + side / 2 + 4)
      .attr('text-anchor', 'end')
      .attr('font-size', Math.min(11, side * 0.42))
      .attr('font-family', 'DM Mono, monospace')
      .attr('fill', '#888')
      .text(d => d.label);

    // Col labels
    g.selectAll('.hm-col-label')
      .data(vars)
      .join('text')
      .attr('class', 'hm-col-label')
      .attr('x', (_, i) => i * side + side / 2)
      .attr('y', H + 14)
      .attr('text-anchor', 'start')
      .attr('transform', (_, i) => `rotate(35, ${i * side + side / 2}, ${H + 14})`)
      .attr('font-size', Math.min(11, side * 0.42))
      .attr('font-family', 'DM Mono, monospace')
      .attr('fill', '#888')
      .text(d => d.label);

    // Colour legend
    const lgW = 140, lgH = 10, lgX = W - lgW, lgY = -28;
    const defs = svg.append('defs');
    const gradId = 'hm-grad';
    const grad = defs.append('linearGradient').attr('id', gradId);
    [-1, -0.5, 0, 0.5, 1].forEach((v, i, arr) => {
      grad.append('stop')
        .attr('offset', `${i / (arr.length - 1) * 100}%`)
        .attr('stop-color', colorScale(v));
    });
    const lg = g.append('g').attr('transform', `translate(${lgX},${lgY})`);
    lg.append('text').attr('x', lgW / 2).attr('y', -8).attr('text-anchor','middle')
      .attr('fill', '#666').attr('font-size', 9).attr('font-family','DM Mono, monospace').text('PEARSON r');
    lg.append('rect').attr('width', lgW).attr('height', lgH).attr('rx', 3)
      .attr('fill', `url(#${gradId})`);
    ['-1', '0', '+1'].forEach((label, i) => {
      lg.append('text')
        .attr('x', i === 0 ? 0 : i === 1 ? lgW / 2 : lgW)
        .attr('y', lgH + 12).attr('text-anchor', 'middle')
        .attr('fill', '#888').attr('font-size', 9).attr('font-family','DM Mono, monospace')
        .text(label);
    });
  };
})();
