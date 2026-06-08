/* ═══════════════════════════════════════════════════════════════════════════
   chart11_unemployment.js  –  Unemployment Rate Lollipop Chart
   Top 25 by unemployment rate, colored by continent
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  window.CHARTS = window.CHARTS || {};

  window.CHARTS.unemployment = function (data) {
    const CID = 'unemployment-container';
    clearContainer(CID);
    const { w, h } = getContainerDims(CID, 560);

    const clean = data.filter(d => 
      d.Unemployment_Rate != null && 
      d.Unemployment_Rate > 0 &&
      d.Country && 
      !/[^\x00-\x7F]/.test(d.Country)
    )
      .sort((a, b) => b.Unemployment_Rate - a.Unemployment_Rate)
      .slice(0, 25);

    const M = { top: 20, right: 50, bottom: 60, left: 165 };
    const W = w - M.left - M.right;
    const rowH = Math.min(26, Math.floor((h - M.top - M.bottom) / clean.length));
    const H = rowH * clean.length;

    const svg = d3.select(`#${CID}`).append('svg')
      .attr('width', w).attr('height', H + M.top + M.bottom);
    const g = svg.append('g').attr('transform', `translate(${M.left},${M.top})`);

    const xScale = d3.scaleLinear()
      .domain([0, d3.max(clean, d => d.Unemployment_Rate) * 1.1])
      .range([0, W]);

    const yScale = d3.scaleBand()
      .domain(clean.map(d => d.Country))
      .range([0, H])
      .padding(0.4);

    // Grid
    g.append('g').attr('class', 'grid')
      .attr('transform', `translate(0,${H})`)
      .call(d3.axisBottom(xScale).tickSize(-H).tickFormat(''))
      .select('.domain').remove();

    // Reference lines at 10%, 20%, 30%
    [10, 20, 30].forEach(v => {
      if (v < xScale.domain()[1]) {
        g.append('line')
          .attr('x1', xScale(v)).attr('x2', xScale(v))
          .attr('y1', 0).attr('y2', H)
          .attr('stroke', 'rgba(255,214,10,0.15)').attr('stroke-dasharray', '4,4');
        g.append('text').attr('x', xScale(v) + 3).attr('y', -6)
          .attr('fill', '#555').attr('font-size', 8).attr('font-family', 'DM Mono, monospace')
          .text(v + '%');
      }
    });

    // Axes
    g.append('g').attr('class', 'axis')
      .attr('transform', `translate(0,${H})`)
      .call(d3.axisBottom(xScale).ticks(6).tickFormat(d => d + '%'));
    g.append('g').attr('class', 'axis')
      .call(d3.axisLeft(yScale).tickSize(0))
      .select('.domain').remove();

    // Stems
    g.selectAll('.lollipop-line')
      .data(clean)
      .join('line')
      .attr('class', 'lollipop-line')
      .attr('x1', 0)
      .attr('x2', 0)
      .attr('y1', d => yScale(d.Country) + yScale.bandwidth() / 2)
      .attr('y2', d => yScale(d.Country) + yScale.bandwidth() / 2)
      .attr('stroke', d => CONTINENT_COLOR[d.Continent] || '#555')
      .attr('stroke-width', 1.5)
      .attr('stroke-opacity', 0.5)
      .transition().duration(600).delay((_, i) => i * 20)
      .attr('x2', d => xScale(d.Unemployment_Rate));

    // Circles
    const circles = g.selectAll('.lollipop-dot')
      .data(clean)
      .join('circle')
      .attr('class', 'lollipop-dot')
      .attr('cx', 0)
      .attr('cy', d => yScale(d.Country) + yScale.bandwidth() / 2)
      .attr('r', Math.min(yScale.bandwidth() * 0.55, 8))
      .attr('fill', d => CONTINENT_COLOR[d.Continent] || '#666')
      .attr('fill-opacity', 0.9)
      .attr('stroke', 'rgba(0,0,0,0.3)').attr('stroke-width', 0.5)
      .style('cursor', 'pointer');

    circles.transition().duration(600).delay((_, i) => i * 20)
      .attr('cx', d => xScale(d.Unemployment_Rate));

    // Value labels
    const vlabels = g.selectAll('.lollipop-val')
      .data(clean)
      .join('text')
      .attr('class', 'lollipop-val')
      .attr('x', 0)
      .attr('y', d => yScale(d.Country) + yScale.bandwidth() / 2 + 4)
      .attr('font-size', 9)
      .attr('font-family', 'DM Mono, monospace')
      .attr('fill', 'rgba(255,255,255,0)');

    vlabels.transition().duration(600).delay((_, i) => i * 20 + 200)
      .attr('x', d => xScale(d.Unemployment_Rate) + 10)
      .attr('fill', '#888')
      .text(d => fmt.dec1(d.Unemployment_Rate) + '%');

    // Tooltip
    circles.on('mousemove', function (event, d) {
      d3.select(this).attr('r', Math.min(yScale.bandwidth() * 0.55, 8) + 3)
        .attr('stroke', 'white').attr('stroke-width', 1.5);
      TTip.show(
        TTip.title(d.Country) +
        TTip.row('Unemployment', fmt.dec1(d.Unemployment_Rate) + '%') +
        TTip.row('GDP/Capita', d.GDP_Per_Capita != null ? '$' + fmt.num(Math.round(d.GDP_Per_Capita)) : 'N/A') +
        TTip.row('Life Exp.', d.Life_Expectancy != null ? fmt.dec1(d.Life_Expectancy) + ' yrs' : 'N/A') +
        TTip.row('Continent', d.Continent || 'N/A'),
        event.clientX, event.clientY
      );
    }).on('mouseleave', function () {
      d3.select(this).attr('r', Math.min(yScale.bandwidth() * 0.55, 8))
        .attr('stroke', 'rgba(0,0,0,0.3)').attr('stroke-width', 0.5);
      TTip.hide();
    });

    // X label
    g.append('text').attr('class', 'axis-label')
      .attr('x', W / 2).attr('y', H + 46)
      .attr('text-anchor', 'middle').text('Unemployment Rate (%)');
  };
})();
