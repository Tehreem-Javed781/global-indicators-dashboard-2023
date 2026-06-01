/* ═══════════════════════════════════════════════════════════════════════════
   chart2_bubble.js  –  GDP per Capita vs Life Expectancy (Bubble Chart)
   Bubble size = population, color = continent, log X-axis, continent filter
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  window.CHARTS = window.CHARTS || {};

  window.CHARTS.bubble = function (data) {
    const CID = 'bubble-container';
    clearContainer(CID);
    const { w, h } = getContainerDims(CID, 550);
    const M = { top: 30, right: 180, bottom: 60, left: 70 };
    const W = w - M.left - M.right;
    const H = h - M.top - M.bottom;

    const selectedContinent = document.getElementById('bubble-continent')?.value || 'all';

    const clean = data.filter(d =>
      d.GDP_Per_Capita != null && d.Life_Expectancy != null &&
      d.Population != null && d.Continent &&
      d.GDP_Per_Capita > 0 && d.Life_Expectancy > 0
    );

    const svg = d3.select(`#${CID}`).append('svg')
      .attr('width', w).attr('height', h)
      .style('background', 'transparent');

    const g = svg.append('g').attr('transform', `translate(${M.left},${M.top})`);

    // Scales
    const xScale = d3.scaleLog()
      .domain([d3.min(clean, d => d.GDP_Per_Capita) * 0.9, d3.max(clean, d => d.GDP_Per_Capita) * 1.1])
      .range([0, W]);

    const yScale = d3.scaleLinear()
      .domain([d3.min(clean, d => d.Life_Expectancy) - 3, d3.max(clean, d => d.Life_Expectancy) + 3])
      .range([H, 0]);

    const popExtent = d3.extent(clean, d => d.Population);
    const rScale = d3.scaleSqrt().domain(popExtent).range([4, 36]);

    // Grids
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
      .call(d3.axisBottom(xScale)
        .tickValues([500, 1000, 2500, 5000, 10000, 25000, 50000, 100000])
        .tickFormat(d => '$' + d3.format('.2s')(d)));

    g.append('g').attr('class', 'axis')
      .call(d3.axisLeft(yScale).ticks(8));

    // Axis labels
    g.append('text').attr('class', 'axis-label')
      .attr('x', W / 2).attr('y', H + 48)
      .attr('text-anchor', 'middle')
      .text('GDP per Capita (USD, log scale)');

    g.append('text').attr('class', 'axis-label')
      .attr('transform', 'rotate(-90)')
      .attr('x', -H / 2).attr('y', -52)
      .attr('text-anchor', 'middle')
      .text('Life Expectancy (years)');

    // Trend line (log regression)
    const logX = clean.map(d => Math.log(d.GDP_Per_Capita));
    const lY   = clean.map(d => d.Life_Expectancy);
    const n    = logX.length;
    const sumX  = logX.reduce((a,b)=>a+b,0);
    const sumY  = lY.reduce((a,b)=>a+b,0);
    const sumXY = logX.reduce((s,x,i)=>s+x*lY[i],0);
    const sumX2 = logX.reduce((s,x)=>s+x*x,0);
    const slope = (n*sumXY - sumX*sumY) / (n*sumX2 - sumX*sumX);
    const intercept = (sumY - slope*sumX) / n;
    const trendData = d3.range(
      Math.log(d3.min(clean, d=>d.GDP_Per_Capita)),
      Math.log(d3.max(clean, d=>d.GDP_Per_Capita)),
      0.1
    ).map(lx => ({ x: Math.exp(lx), y: slope*lx + intercept }));

    g.append('path')
      .datum(trendData)
      .attr('fill', 'none')
      .attr('stroke', 'rgba(255,255,255,0.25)')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '6,4')
      .attr('d', d3.line().x(d => xScale(d.x)).y(d => yScale(d.y)).curve(d3.curveMonotoneX));

    // Bubbles
    const circles = g.selectAll('.bubble')
      .data(clean)
      .join('circle')
      .attr('class', 'bubble dot-point')
      .attr('cx', d => xScale(d.GDP_Per_Capita))
      .attr('cy', d => yScale(d.Life_Expectancy))
      .attr('r', d => rScale(d.Population))
      .attr('fill', d => CONTINENT_COLOR[d.Continent] || '#666')
      .attr('fill-opacity', d =>
        selectedContinent === 'all' || d.Continent === selectedContinent ? 0.75 : 0.07)
      .attr('stroke', d =>
        selectedContinent === 'all' || d.Continent === selectedContinent ? 'rgba(255,255,255,0.25)' : 'none')
      .attr('stroke-width', 0.7)
      .style('cursor', 'pointer')
      .on('mousemove', function (event, d) {
        d3.select(this).attr('stroke', 'white').attr('stroke-width', 1.5);
        TTip.show(
          TTip.title(d.Country) +
          TTip.row('GDP / Capita', '$' + fmt.num(Math.round(d.GDP_Per_Capita))) +
          TTip.row('Life Expectancy', fmt.dec1(d.Life_Expectancy) + ' yrs') +
          TTip.row('Population', fmt.bigNum(d.Population)) +
          TTip.row('Continent', d.Continent),
          event.clientX, event.clientY
        );
      })
      .on('mouseleave', function (_, d) {
        d3.select(this)
          .attr('stroke', selectedContinent === 'all' || d.Continent === selectedContinent ? 'rgba(255,255,255,0.25)' : 'none')
          .attr('stroke-width', 0.7);
        TTip.hide();
      });

    // Legend
    const continents = [...new Set(clean.map(d => d.Continent))].sort();
    const leg = svg.append('g').attr('transform', `translate(${M.left + W + 18}, ${M.top + 10})`);
    leg.append('text').attr('y', -8).attr('fill', '#666')
      .attr('font-size', 9).attr('font-family', 'DM Mono, monospace')
      .attr('letter-spacing', '0.1em').text('CONTINENT');

    continents.forEach((c, i) => {
      const row = leg.append('g').attr('transform', `translate(0,${i * 22})`).style('cursor', 'pointer');
      row.append('circle').attr('r', 6).attr('fill', CONTINENT_COLOR[c] || '#666').attr('fill-opacity', 0.8);
      row.append('text').attr('x', 14).attr('y', 4).attr('fill', '#aaa')
        .attr('font-size', 11).attr('font-family', 'DM Sans, sans-serif').text(c);
    });

    // Pop size legend
    const sz = svg.append('g')
      .attr('transform', `translate(${M.left + W + 18}, ${M.top + H - 80})`);
    sz.append('text').attr('y', -8).attr('fill', '#666')
      .attr('font-size', 9).attr('font-family', 'DM Mono, monospace')
      .attr('letter-spacing', '0.1em').text('POPULATION');
    [1e7, 1e8, 1e9].forEach((p, i) => {
      const r = rScale(p);
      sz.append('circle').attr('cx', 20).attr('cy', i * 28 + r).attr('r', r)
        .attr('fill', 'none').attr('stroke', '#555').attr('stroke-width', 1);
      sz.append('text').attr('x', 44).attr('y', i * 28 + r + 4)
        .attr('fill', '#666').attr('font-size', 9)
        .attr('font-family', 'DM Mono, monospace').text(fmt.bigNum(p));
    });
  };
})();
