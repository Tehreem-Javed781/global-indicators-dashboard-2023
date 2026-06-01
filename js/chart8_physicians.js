/* ═══════════════════════════════════════════════════════════════════════════
   chart8_physicians.js  –  Healthcare Access vs Life Expectancy
   X = Physicians per 1000, Y = Life Expectancy, Color = GDP per Capita
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  window.CHARTS = window.CHARTS || {};

  window.CHARTS.physicians = function (data) {
    const CID = 'physicians-container';
    clearContainer(CID);
    const { w, h } = getContainerDims(CID, 520);
    const M = { top: 30, right: 130, bottom: 60, left: 65 };
    const W = w - M.left - M.right;
    const H = h - M.top - M.bottom;

    const clean = data.filter(d =>
      d.Physicians_Per_Thousand != null && d.Life_Expectancy != null &&
      d.GDP_Per_Capita != null && d.Physicians_Per_Thousand >= 0
    );

    const svg = d3.select(`#${CID}`).append('svg').attr('width', w).attr('height', h);
    const g = svg.append('g').attr('transform', `translate(${M.left},${M.top})`);

    const xScale = d3.scaleLinear()
      .domain([0, d3.max(clean, d => d.Physicians_Per_Thousand) * 1.05])
      .range([0, W]);

    const yScale = d3.scaleLinear()
      .domain([d3.min(clean, d => d.Life_Expectancy) - 3, d3.max(clean, d => d.Life_Expectancy) + 3])
      .range([H, 0]);

    const gdpExtent = d3.extent(clean, d => d.GDP_Per_Capita);
    const colorScale = d3.scaleSequentialLog()
      .domain([Math.max(gdpExtent[0], 100), gdpExtent[1]])
      .interpolator(d3.interpolateYlOrRd);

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

    // Labels
    g.append('text').attr('class', 'axis-label')
      .attr('x', W / 2).attr('y', H + 46).attr('text-anchor', 'middle')
      .text('Physicians per 1,000 People');
    g.append('text').attr('class', 'axis-label')
      .attr('transform', 'rotate(-90)').attr('x', -H / 2).attr('y', -50)
      .attr('text-anchor', 'middle').text('Life Expectancy (years)');

    // Reference lines
    [1, 2, 3].forEach(v => {
      g.append('line')
        .attr('x1', xScale(v)).attr('x2', xScale(v))
        .attr('y1', 0).attr('y2', H)
        .attr('stroke', 'rgba(255,255,255,0.06)')
        .attr('stroke-dasharray', '4,4');
      g.append('text').attr('x', xScale(v) + 3).attr('y', 12)
        .attr('fill', '#444').attr('font-size', 8)
        .attr('font-family', 'DM Mono, monospace').text(v);
    });

    // Dots
    g.selectAll('.dot-point')
      .data(clean)
      .join('circle')
      .attr('class', 'dot-point')
      .attr('cx', d => xScale(d.Physicians_Per_Thousand))
      .attr('cy', d => yScale(d.Life_Expectancy))
      .attr('r', 5.5)
      .attr('fill', d => colorScale(Math.max(d.GDP_Per_Capita, 100)))
      .attr('fill-opacity', 0.82)
      .attr('stroke', 'rgba(0,0,0,0.2)').attr('stroke-width', 0.5)
      .on('mousemove', function (event, d) {
        d3.select(this).attr('r', 8).attr('stroke', 'white').attr('stroke-width', 1.5);
        TTip.show(
          TTip.title(d.Country) +
          TTip.row('Physicians/1k', fmt.dec2(d.Physicians_Per_Thousand)) +
          TTip.row('Life Exp.', fmt.dec1(d.Life_Expectancy) + ' yrs') +
          TTip.row('GDP/Cap', '$' + fmt.num(Math.round(d.GDP_Per_Capita))) +
          TTip.row('Continent', d.Continent || 'N/A'),
          event.clientX, event.clientY
        );
      })
      .on('mouseleave', function () {
        d3.select(this).attr('r', 5.5).attr('stroke', 'rgba(0,0,0,0.2)').attr('stroke-width', 0.5);
        TTip.hide();
      });

    // Colour legend (GDP)
    const lgH = 120, lgW = 10, lgX = W + 22, lgY = 10;
    const defs = svg.append('defs');
    const gradId = 'phys-grad';
    const grad = defs.append('linearGradient').attr('id', gradId).attr('x1','0%').attr('x2','0%').attr('y1','0%').attr('y2','100%');
    [0,0.25,0.5,0.75,1].forEach(t => {
      grad.append('stop').attr('offset', `${t*100}%`)
        .attr('stop-color', colorScale.interpolator()(1-t));
    });
    const lg = svg.append('g').attr('transform', `translate(${M.left+lgX},${M.top+lgY})`);
    lg.append('text').attr('y', -8).attr('fill', '#666').attr('font-size', 9)
      .attr('font-family', 'DM Mono, monospace').text('GDP/CAP');
    lg.append('rect').attr('width', lgW).attr('height', lgH).attr('rx', 3)
      .attr('fill', `url(#${gradId})`);
    [gdpExtent[1], gdpExtent[0]].forEach((v, i) => {
      lg.append('text').attr('x', lgW + 6).attr('y', i === 0 ? 8 : lgH)
        .attr('fill', '#888').attr('font-size', 9)
        .attr('font-family', 'DM Mono, monospace').text('$' + d3.format('.0s')(v));
    });
  };
})();
