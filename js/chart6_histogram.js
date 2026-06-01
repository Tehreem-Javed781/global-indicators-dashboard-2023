/* ═══════════════════════════════════════════════════════════════════════════
   chart6_histogram.js  –  Life Expectancy Distribution (Histogram + KDE)
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  window.CHARTS = window.CHARTS || {};

  /* Kernel density estimator */
  function kde(kernel, thresholds, values) {
    return thresholds.map(x => [x, d3.mean(values, v => kernel(x - v))]);
  }
  function epanechnikov(bw) {
    return x => Math.abs(x /= bw) <= 1 ? 0.75 * (1 - x * x) / bw : 0;
  }

  window.CHARTS.histogram = function (data) {
    const CID = 'histogram-container';
    clearContainer(CID);
    const { w, h } = getContainerDims(CID, 480);
    const M = { top: 30, right: 40, bottom: 58, left: 60 };
    const W = w - M.left - M.right;
    const H = h - M.top - M.bottom;

    const continent = document.getElementById('histogram-continent')?.value || 'all';
    let filtered = data.filter(d => d.Life_Expectancy != null);
    if (continent !== 'all') filtered = filtered.filter(d => d.Continent === continent);

    const values = filtered.map(d => d.Life_Expectancy);
    if (!values.length) return;

    const svg = d3.select(`#${CID}`).append('svg')
      .attr('width', w).attr('height', h);

    const g = svg.append('g').attr('transform', `translate(${M.left},${M.top})`);

    const xScale = d3.scaleLinear()
      .domain([d3.min(values) - 2, d3.max(values) + 2])
      .range([0, W]);

    const bins = d3.bin().domain(xScale.domain()).thresholds(22)(values);

    const yScale = d3.scaleLinear()
      .domain([0, d3.max(bins, d => d.length) * 1.12])
      .range([H, 0]);

    // Grid
    g.append('g').attr('class', 'grid')
      .call(d3.axisLeft(yScale).tickSize(-W).tickFormat(''))
      .select('.domain').remove();

    // Axes
    g.append('g').attr('class', 'axis')
      .attr('transform', `translate(0,${H})`)
      .call(d3.axisBottom(xScale).ticks(10));

    g.append('g').attr('class', 'axis')
      .call(d3.axisLeft(yScale).ticks(6));

    // Bars
    const barColor = CONTINENT_COLOR[continent] || COLORS.cyan;

    g.selectAll('.hist-bar')
      .data(bins)
      .join('rect')
      .attr('class', 'hist-bar')
      .attr('x', d => xScale(d.x0) + 1)
      .attr('width', d => Math.max(0, xScale(d.x1) - xScale(d.x0) - 2))
      .attr('y', H)
      .attr('height', 0)
      .attr('fill', barColor)
      .attr('fill-opacity', 0.6)
      .attr('rx', 2)
      .on('mousemove', function (event, d) {
        d3.select(this).attr('fill-opacity', 0.9);
        TTip.show(
          TTip.title(`${fmt.dec1(d.x0)}–${fmt.dec1(d.x1)} yrs`) +
          TTip.row('Countries', d.length) +
          TTip.row('Range', `${fmt.dec1(d.x0)} – ${fmt.dec1(d.x1)} yrs`),
          event.clientX, event.clientY
        );
      })
      .on('mouseleave', function () {
        d3.select(this).attr('fill-opacity', 0.6);
        TTip.hide();
      })
      .transition().duration(500).delay((_, i) => i * 20)
      .attr('y', d => yScale(d.length))
      .attr('height', d => H - yScale(d.length));

    // KDE overlay
    const bw = 3.5;
    const thresholds = d3.range(xScale.domain()[0], xScale.domain()[1], 0.25);
    const density    = kde(epanechnikov(bw), thresholds, values);

    // Scale KDE to match histogram
    const totalArea = bins.reduce((s,b) => s + b.length * (b.x1 - b.x0), 0);
    const kdeScale = d3.scaleLinear()
      .domain([0, d3.max(density, d => d[1])])
      .range([H, H - (H - yScale(d3.max(bins, d => d.length))) * 1.0]);

    const line = d3.line()
      .x(d => xScale(d[0]))
      .y(d => kdeScale(d[1]))
      .curve(d3.curveBasis);

    g.append('path')
      .datum(density)
      .attr('fill', 'none')
      .attr('stroke', 'white')
      .attr('stroke-width', 2)
      .attr('stroke-dasharray', '0')
      .attr('d', line)
      .attr('opacity', 0)
      .transition().duration(800).delay(300)
      .attr('opacity', 0.7);

    // Mean & Median
    const mean   = d3.mean(values);
    const median = d3.median(values);

    [
      { v: mean,   color: COLORS.cyan,   label: `Mean: ${fmt.dec1(mean)} yrs` },
      { v: median, color: COLORS.yellow, label: `Median: ${fmt.dec1(median)} yrs` },
    ].forEach(({ v, color, label }) => {
      g.append('line')
        .attr('x1', xScale(v)).attr('x2', xScale(v))
        .attr('y1', 0).attr('y2', H)
        .attr('stroke', color).attr('stroke-width', 1.5)
        .attr('stroke-dasharray', '5,4');

      g.append('text')
        .attr('x', xScale(v) + 5).attr('y', 16)
        .attr('fill', color)
        .attr('font-size', 9.5)
        .attr('font-family', 'DM Mono, monospace')
        .text(label);
    });

    // Axis labels
    g.append('text').attr('class', 'axis-label')
      .attr('x', W / 2).attr('y', H + 46)
      .attr('text-anchor', 'middle').text('Life Expectancy (years)');

    g.append('text').attr('class', 'axis-label')
      .attr('transform', 'rotate(-90)')
      .attr('x', -H / 2).attr('y', -46)
      .attr('text-anchor', 'middle').text('Number of Countries');

    // Stats annotation
    const std = d3.deviation(values);
    const annotations = [
      `n = ${values.length}`,
      `μ = ${fmt.dec1(mean)} yrs`,
      `σ = ${fmt.dec1(std)} yrs`,
    ];
    annotations.forEach((txt, i) => {
      g.append('text')
        .attr('x', W - 8).attr('y', 20 + i * 16)
        .attr('text-anchor', 'end')
        .attr('fill', '#555').attr('font-size', 10)
        .attr('font-family', 'DM Mono, monospace')
        .text(txt);
    });
  };
})();
