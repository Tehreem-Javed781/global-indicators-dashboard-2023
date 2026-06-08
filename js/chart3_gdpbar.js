/* ═══════════════════════════════════════════════════════════════════════════
   chart3_gdpbar.js  –  GDP Rankings (Animated Horizontal Bar)
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  window.CHARTS = window.CHARTS || {};

  window.CHARTS.gdpBar = function (data) {
    const CID = 'gdpbar-container';
    clearContainer(CID);
    const { w, h } = getContainerDims(CID, 580);
    const M = { top: 20, right: 110, bottom: 40, left: 150 };
    const W = w - M.left - M.right;

    const continent = document.getElementById('gdpbar-continent')?.value || 'all';
    const metric    = document.getElementById('gdpbar-metric')?.value || 'GDP';
    const metaMap = {
      GDP:            { label: 'Total GDP (USD)',       fmt: v => '$' + fmt.bigNum(v) },
      GDP_Per_Capita: { label: 'GDP per Capita (USD)',  fmt: v => '$' + fmt.num(Math.round(v)) },
    };
    const meta = metaMap[metric] || metaMap.GDP;

    const sorted = data
      .filter(d => d[metric] != null && d[metric] > 0)
      .filter(d => continent === 'all' || d.Continent === continent)
      .sort((a, b) => b[metric] - a[metric])
      .slice(0, 20);

    const n = sorted.length;
    if (!n) return;

    const rowH = Math.min(30, Math.floor((h - M.top - M.bottom) / n));
    const H    = rowH * n;
    const containerH = H + M.top + M.bottom;

    const svg = d3.select(`#${CID}`).append('svg')
      .attr('width', w).attr('height', containerH)
      .style('background', 'transparent');

    const g = svg.append('g').attr('transform', `translate(${M.left},${M.top})`);

    const xScale = d3.scaleLinear()
      .domain([0, d3.max(sorted, d => d[metric]) * 1.08])
      .range([0, W]);

    const yScale = d3.scaleBand()
      .domain(sorted.map(d => d.Country))
      .range([0, H])
      .padding(0.25);

    // Grid
    g.append('g').attr('class', 'grid')
      .attr('transform', `translate(0,${H})`)
      .call(d3.axisBottom(xScale).tickSize(-H).tickFormat(''))
      .select('.domain').remove();

    // Axes
    g.append('g').attr('class', 'axis')
      .attr('transform', `translate(0,${H})`)
      .call(d3.axisBottom(xScale).ticks(5)
        .tickFormat(v => metric === 'GDP' ? '$' + d3.format('.2s')(v) : '$' + d3.format('.2s')(v)));

    g.append('g').attr('class', 'axis')
      .call(d3.axisLeft(yScale).tickSize(0))
      .select('.domain').remove();

    // Colour by continent
    const cScale = d3.scaleOrdinal()
      .domain(['Africa','Asia','Europe','North America','South America','Oceania'])
      .range(Object.values(CONTINENT_COLOR));

    // Bars — animate from 0
    const bars = g.selectAll('.bar-rect')
      .data(sorted)
      .join('rect')
      .attr('class', 'bar-rect')
      .attr('x', 0)
      .attr('y', d => yScale(d.Country))
      .attr('height', yScale.bandwidth())
      .attr('width', 0)
      .attr('rx', 3)
      .attr('fill', d => CONTINENT_COLOR[d.Continent] || '#4361ee')
      .attr('fill-opacity', 0.85)
      .style('cursor', 'pointer');

    bars.transition().duration(700).delay((_, i) => i * 25)
      .attr('width', d => xScale(d[metric]));

    // Value labels
    const labels = g.selectAll('.bar-label')
      .data(sorted)
      .join('text')
      .attr('class', 'bar-label')
      .attr('x', 4)
      .attr('y', d => yScale(d.Country) + yScale.bandwidth() / 2 + 4)
      .attr('fill', 'rgba(255,255,255,0)')
      .attr('font-size', Math.min(rowH * 0.55, 11))
      .attr('font-family', 'DM Mono, monospace')
      .text(d => meta.fmt(d[metric]));

    labels.transition().duration(700).delay((_, i) => i * 25 + 200)
      .attr('x', d => xScale(d[metric]) + 6)
      .attr('fill', '#aaa');

    // Rank numbers removed — were overlapping country name labels

    // Tooltip
    bars.on('mousemove', function (event, d) {
      d3.select(this).attr('fill-opacity', 1);
      TTip.show(
        TTip.title(d.Country) +
        TTip.row(meta.label, meta.fmt(d[metric])) +
        TTip.row('GDP / Capita', d.GDP_Per_Capita != null ? '$' + fmt.num(Math.round(d.GDP_Per_Capita)) : 'N/A') +
        TTip.row('Population', d.Population != null ? fmt.bigNum(d.Population) : 'N/A') +
        TTip.row('Continent', d.Continent || 'N/A'),
        event.clientX, event.clientY
      );
    })
    .on('mouseleave', function () {
      d3.select(this).attr('fill-opacity', 0.85);
      TTip.hide();
    });

    // X axis label
    g.append('text').attr('class', 'axis-label')
      .attr('x', W / 2).attr('y', H + 36)
      .attr('text-anchor', 'middle').text(meta.label);
  };
})();