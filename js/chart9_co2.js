/* ═══════════════════════════════════════════════════════════════════════════
   chart9_co2.js  –  Top CO₂ Emitters (Horizontal Bar, toggleable metric)
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  window.CHARTS = window.CHARTS || {};

  window.CHARTS.co2Bar = function (data) {
    const CID = 'co2-container';
    clearContainer(CID);
    const { w, h } = getContainerDims(CID, 580);

    const metric    = document.getElementById('co2-metric')?.value || 'CO2_Emissions';
    const continent = document.getElementById('co2-continent')?.value || 'all';

    // Add per-capita if not already done
    data.forEach(d => {
      if (d.co2_per_capita == null && d.CO2_Emissions && d.Population) {
        d.co2_per_capita = d.CO2_Emissions / d.Population * 1e3;
      }
    });

    const metaMap = {
      CO2_Emissions:  { label: 'CO₂ Emissions (tons)', fmt: v => fmt.bigNum(v) + ' t', unit: 'tons' },
      co2_per_capita: { label: 'CO₂ per Capita (kg/person)', fmt: v => fmt.dec1(v) + ' t', unit: 't/person' },
    };
    const meta = metaMap[metric] || metaMap.CO2_Emissions;

    const sorted = data
      .filter(d => d[metric] != null && d[metric] > 0)
      .filter(d => continent === 'all' || d.Continent === continent)
      .sort((a, b) => b[metric] - a[metric])
      .slice(0, 20);

    const n = sorted.length;
    if (!n) return;

    const M = { top: 20, right: 120, bottom: 42, left: 160 };
    const W = w - M.left - M.right;
    const rowH = Math.min(28, Math.floor((h - M.top - M.bottom) / n));
    const H = rowH * n;

    const svg = d3.select(`#${CID}`).append('svg')
      .attr('width', w).attr('height', H + M.top + M.bottom);

    const g = svg.append('g').attr('transform', `translate(${M.left},${M.top})`);

    const xScale = d3.scaleLinear()
      .domain([0, d3.max(sorted, d => d[metric]) * 1.1])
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
        .tickFormat(v => metric === 'CO2_Emissions' ? d3.format('.2s')(v) : fmt.dec1(v)));

    g.append('g').attr('class', 'axis')
      .call(d3.axisLeft(yScale).tickSize(0))
      .select('.domain').remove();

    // Colour: orange gradient by rank
    const colorInterp = d3.scaleSequential()
      .domain([0, sorted.length - 1])
      .interpolator(t => d3.interpolateOranges(0.95 - t * 0.55));

    const bars = g.selectAll('.co2-bar')
      .data(sorted)
      .join('rect')
      .attr('class', 'co2-bar')
      .attr('x', 0)
      .attr('y', d => yScale(d.Country))
      .attr('height', yScale.bandwidth())
      .attr('width', 0)
      .attr('rx', 3)
      .attr('fill', (_, i) => colorInterp(i))
      .attr('fill-opacity', 0.85);

    bars.transition().duration(700).delay((_, i) => i * 22)
      .attr('width', d => xScale(d[metric]));

    // Labels
    const labels = g.selectAll('.co2-label')
      .data(sorted)
      .join('text')
      .attr('class', 'co2-label')
      .attr('x', 2)
      .attr('y', d => yScale(d.Country) + yScale.bandwidth() / 2 + 4)
      .attr('font-size', Math.min(10, rowH * 0.55))
      .attr('font-family', 'DM Mono, monospace')
      .attr('fill', 'rgba(255,255,255,0)');

    labels.transition().duration(600).delay((_, i) => i * 22 + 200)
      .attr('x', d => xScale(d[metric]) + 5)
      .attr('fill', '#bbb')
      .text(d => meta.fmt(d[metric]));

    // Tooltip
    bars.on('mousemove', function (event, d) {
      d3.select(this).attr('fill-opacity', 1);
      TTip.show(
        TTip.title(d.Country) +
        TTip.row(meta.label, meta.fmt(d[metric])) +
        TTip.row('CO₂ Total', d.CO2_Emissions != null ? fmt.bigNum(d.CO2_Emissions) + ' t' : 'N/A') +
        TTip.row('Population', d.Population != null ? fmt.bigNum(d.Population) : 'N/A') +
        TTip.row('GDP/Cap', d.GDP_Per_Capita != null ? '$' + fmt.num(Math.round(d.GDP_Per_Capita)) : 'N/A'),
        event.clientX, event.clientY
      );
    }).on('mouseleave', function () {
      d3.select(this).attr('fill-opacity', 0.85);
      TTip.hide();
    });

    // X label
    g.append('text').attr('class', 'axis-label')
      .attr('x', W / 2).attr('y', H + 36)
      .attr('text-anchor', 'middle').text(meta.label);
  };
})();