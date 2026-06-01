/* ═══════════════════════════════════════════════════════════════════════════
   chart4_scatter_birth.js  –  Birth Rate vs Infant Mortality Scatter Plot
   Color encodes Life Expectancy via diverging scale
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  window.CHARTS = window.CHARTS || {};

  window.CHARTS.scatterBirth = function (data) {
    const CID = 'scatter-birth-container';
    clearContainer(CID);
    const { w, h } = getContainerDims(CID, 520);
    const M = { top: 30, right: 130, bottom: 60, left: 65 };
    const W = w - M.left - M.right;
    const H = h - M.top - M.bottom;

    const clean = data.filter(d =>
      d.Birth_Rate != null && d.Infant_Mortality != null && d.Life_Expectancy != null
    );

    const svg = d3.select(`#${CID}`).append('svg')
      .attr('width', w).attr('height', h);

    const g = svg.append('g').attr('transform', `translate(${M.left},${M.top})`);

    const xScale = d3.scaleLinear()
      .domain([0, d3.max(clean, d => d.Birth_Rate) + 3])
      .range([0, W]);

    const yScale = d3.scaleLinear()
      .domain([0, d3.max(clean, d => d.Infant_Mortality) + 5])
      .range([H, 0]);

    const leExtent = d3.extent(clean, d => d.Life_Expectancy);
    const colorScale = d3.scaleSequential()
      .domain(leExtent)
      .interpolator(d3.interpolateRdYlGn);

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
      .call(d3.axisBottom(xScale).ticks(8));

    g.append('g').attr('class', 'axis')
      .call(d3.axisLeft(yScale).ticks(8));

    // Axis labels
    g.append('text').attr('class', 'axis-label')
      .attr('x', W / 2).attr('y', H + 46)
      .attr('text-anchor', 'middle').text('Birth Rate (per 1,000 population)');

    g.append('text').attr('class', 'axis-label')
      .attr('transform', 'rotate(-90)')
      .attr('x', -H / 2).attr('y', -50)
      .attr('text-anchor', 'middle').text('Infant Mortality (per 1,000 live births)');

    // Regression line
    const n = clean.length;
    const sumX = d3.sum(clean, d => d.Birth_Rate);
    const sumY = d3.sum(clean, d => d.Infant_Mortality);
    const sumXY = d3.sum(clean, d => d.Birth_Rate * d.Infant_Mortality);
    const sumX2 = d3.sum(clean, d => d.Birth_Rate * d.Birth_Rate);
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    const xr = d3.extent(clean, d => d.Birth_Rate);

    g.append('line')
      .attr('x1', xScale(xr[0])).attr('y1', yScale(slope * xr[0] + intercept))
      .attr('x2', xScale(xr[1])).attr('y2', yScale(slope * xr[1] + intercept))
      .attr('stroke', 'rgba(255,255,255,0.3)')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '6,4');

    // Dots
    g.selectAll('.dot-point')
      .data(clean)
      .join('circle')
      .attr('class', 'dot-point')
      .attr('cx', d => xScale(d.Birth_Rate))
      .attr('cy', d => yScale(d.Infant_Mortality))
      .attr('r', 5.5)
      .attr('fill', d => colorScale(d.Life_Expectancy))
      .attr('fill-opacity', 0.82)
      .attr('stroke', 'rgba(0,0,0,0.25)')
      .attr('stroke-width', 0.5)
      .on('mousemove', function (event, d) {
        d3.select(this).attr('r', 8).attr('stroke', 'white').attr('stroke-width', 1.5);
        TTip.show(
          TTip.title(d.Country) +
          TTip.row('Birth Rate', fmt.dec1(d.Birth_Rate) + ' per 1k') +
          TTip.row('Infant Mortality', fmt.dec1(d.Infant_Mortality) + ' per 1k') +
          TTip.row('Life Expectancy', fmt.dec1(d.Life_Expectancy) + ' yrs') +
          TTip.row('Continent', d.Continent || 'N/A'),
          event.clientX, event.clientY
        );
      })
      .on('mouseleave', function () {
        d3.select(this).attr('r', 5.5).attr('stroke', 'rgba(0,0,0,0.25)').attr('stroke-width', 0.5);
        TTip.hide();
      });

    // Colour legend (Life Expectancy)
    const lgH = 120, lgW = 10;
    const lgX = W + 20, lgY = 10;
    const defs = svg.append('defs');
    const gradId = 'scatter-grad';
    const grad = defs.append('linearGradient').attr('id', gradId).attr('x1','0%').attr('x2','0%').attr('y1','0%').attr('y2','100%');
    [0, 0.25, 0.5, 0.75, 1].forEach(t => {
      grad.append('stop').attr('offset', `${t * 100}%`)
        .attr('stop-color', colorScale.interpolator()(1 - t));
    });

    const lg = svg.append('g').attr('transform', `translate(${M.left + lgX}, ${M.top + lgY})`);
    lg.append('text').attr('y', -8).attr('fill', '#666').attr('font-size', 9)
      .attr('font-family', 'DM Mono, monospace').text('LIFE EXP');
    lg.append('rect').attr('width', lgW).attr('height', lgH)
      .attr('rx', 3).attr('fill', `url(#${gradId})`);

    [leExtent[1], leExtent[0]].forEach((v, i) => {
      lg.append('text')
        .attr('x', lgW + 6).attr('y', i === 0 ? 8 : lgH)
        .attr('fill', '#888').attr('font-size', 9)
        .attr('font-family', 'DM Mono, monospace')
        .text(fmt.dec1(v) + ' yrs');
    });
  };
})();
