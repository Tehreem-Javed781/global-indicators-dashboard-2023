/* ═══════════════════════════════════════════════════════════════════════════
   chart13_fertility.js  –  Fertility Rate by Continent (Strip Plot)
   Each dot = country, jittered vertically, color = life expectancy
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  window.CHARTS = window.CHARTS || {};

  window.CHARTS.fertility = function (data) {
    const CID = 'fertility-container';
    clearContainer(CID);
    const { w, h } = getContainerDims(CID, 480);
    const M = { top: 30, right: 140, bottom: 60, left: 100 };
    const W = w - M.left - M.right;
    const H = h - M.top - M.bottom;

    const clean = data.filter(d =>
      d.Fertility_Rate != null && d.Continent && d.Continent !== 'Other'
    );

    const continents = [...new Set(clean.map(d => d.Continent))].sort();
    const leExtent   = d3.extent(clean, d => d.Life_Expectancy || 60);

    const xScale = d3.scalePoint()
      .domain(continents)
      .range([0, W])
      .padding(0.5);

    const yScale = d3.scaleLinear()
      .domain([0.5, d3.max(clean, d => d.Fertility_Rate) + 0.5])
      .range([H, 0]);

    const colorScale = d3.scaleSequential()
      .domain(leExtent)
      .interpolator(d3.interpolateRdYlGn);

    const svg = d3.select(`#${CID}`).append('svg').attr('width', w).attr('height', h);
    const g = svg.append('g').attr('transform', `translate(${M.left},${M.top})`);

    // Grid
    g.append('g').attr('class', 'grid')
      .call(d3.axisLeft(yScale).tickSize(-W).tickFormat(''))
      .select('.domain').remove();

    // Axes
    g.append('g').attr('class', 'axis')
      .attr('transform', `translate(0,${H})`)
      .call(d3.axisBottom(xScale).tickSize(0))
      .select('.domain').remove();

    g.append('g').attr('class', 'axis')
      .call(d3.axisLeft(yScale).ticks(7));

    // Reference line at 2.1 (replacement level)
    g.append('line')
      .attr('x1', 0).attr('x2', W)
      .attr('y1', yScale(2.1)).attr('y2', yScale(2.1))
      .attr('stroke', 'rgba(255,214,10,0.4)').attr('stroke-dasharray', '5,4');
    g.append('text').attr('x', W + 4).attr('y', yScale(2.1) + 4)
      .attr('fill', '#887730').attr('font-size', 8.5)
      .attr('font-family', 'DM Mono, monospace').text('2.1 replacement');

    // Violin-like background shapes (box summary per continent)
    continents.forEach(cont => {
      const vals = clean.filter(d => d.Continent === cont).map(d => d.Fertility_Rate).sort(d3.ascending);
      if (!vals.length) return;
      const q1  = d3.quantile(vals, 0.25);
      const q3  = d3.quantile(vals, 0.75);
      const med = d3.quantile(vals, 0.5);
      const cx  = xScale(cont);
      const bw  = xScale.step() * 0.18;

      // Box
      g.append('rect')
        .attr('x', cx - bw).attr('width', bw * 2)
        .attr('y', yScale(q3)).attr('height', yScale(q1) - yScale(q3))
        .attr('fill', 'rgba(255,255,255,0.04)')
        .attr('stroke', 'rgba(255,255,255,0.1)').attr('rx', 2);

      // Median line
      g.append('line')
        .attr('x1', cx - bw).attr('x2', cx + bw)
        .attr('y1', yScale(med)).attr('y2', yScale(med))
        .attr('stroke', 'rgba(255,255,255,0.35)').attr('stroke-width', 1.5);
    });

    // Seeded jitter per country (deterministic)
    const seededJitter = (i, bw) => ((i * 7919) % 100 / 100 - 0.5) * bw * 1.4;

    // Dots
    const dotsByContinent = {};
    continents.forEach(c => {
      dotsByContinent[c] = clean.filter(d => d.Continent === c);
    });

    clean.forEach((d, globalIdx) => {
      const ci = continents.indexOf(d.Continent);
      const localIdx = dotsByContinent[d.Continent].indexOf(d);
      const bw = xScale.step() * 0.28;
      const jx = seededJitter(localIdx, bw);
      d._jx = jx;
    });

    g.selectAll('.strip-dot')
      .data(clean)
      .join('circle')
      .attr('class', 'strip-dot dot-point')
      .attr('cx', d => xScale(d.Continent) + d._jx)
      .attr('cy', d => yScale(d.Fertility_Rate))
      .attr('r', 4.5)
      .attr('fill', d => colorScale(d.Life_Expectancy || leExtent[0]))
      .attr('fill-opacity', 0.75)
      .attr('stroke', 'rgba(0,0,0,0.2)').attr('stroke-width', 0.4)
      .on('mousemove', function (event, d) {
        d3.select(this).attr('r', 7).attr('stroke', 'white').attr('stroke-width', 1.5);
        TTip.show(
          TTip.title(d.Country) +
          TTip.row('Fertility Rate', fmt.dec2(d.Fertility_Rate)) +
          TTip.row('Life Exp.', d.Life_Expectancy != null ? fmt.dec1(d.Life_Expectancy) + ' yrs' : 'N/A') +
          TTip.row('Birth Rate', d.Birth_Rate != null ? fmt.dec1(d.Birth_Rate) : 'N/A') +
          TTip.row('Continent', d.Continent),
          event.clientX, event.clientY
        );
      })
      .on('mouseleave', function () {
        d3.select(this).attr('r', 4.5).attr('stroke', 'rgba(0,0,0,0.2)').attr('stroke-width', 0.4);
        TTip.hide();
      });

    // Axis labels
    g.append('text').attr('class', 'axis-label')
      .attr('x', W / 2).attr('y', H + 46).attr('text-anchor', 'middle')
      .text('Continent');
    g.append('text').attr('class', 'axis-label')
      .attr('transform', 'rotate(-90)').attr('x', -H / 2).attr('y', -76)
      .attr('text-anchor', 'middle').text('Fertility Rate (avg births per woman)');

    // Colour legend (Life Expectancy)
    const lgH = 100, lgW = 10, lgX = W + 20, lgY = 10;
    const defs = svg.append('defs');
    const gradId = 'fert-grad';
    const grad = defs.append('linearGradient').attr('id', gradId)
      .attr('x1','0%').attr('x2','0%').attr('y1','0%').attr('y2','100%');
    [0,0.25,0.5,0.75,1].forEach(t => {
      grad.append('stop').attr('offset', `${t*100}%`)
        .attr('stop-color', colorScale.interpolator()(1-t));
    });
    const lg = svg.append('g').attr('transform', `translate(${M.left+lgX},${M.top+lgY})`);
    lg.append('text').attr('y',-8).attr('fill','#666').attr('font-size',9)
      .attr('font-family','DM Mono, monospace').text('LIFE EXP');
    lg.append('rect').attr('width',lgW).attr('height',lgH).attr('rx',3)
      .attr('fill',`url(#${gradId})`);
    [leExtent[1],leExtent[0]].forEach((v,i)=>{
      lg.append('text').attr('x',lgW+5).attr('y',i===0?8:lgH)
        .attr('fill','#888').attr('font-size',9)
        .attr('font-family','DM Mono, monospace').text(fmt.dec1(v)+' yrs');
    });
  };
})();
