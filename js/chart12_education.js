/* ═══════════════════════════════════════════════════════════════════════════
   chart12_education.js  –  Education Enrollment Grouped Bar Chart
   Primary vs Tertiary enrollment, top 20 countries with both values
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  window.CHARTS = window.CHARTS || {};

  window.CHARTS.education = function (data) {
    const CID = 'education-container';
    clearContainer(CID);
    const { w, h } = getContainerDims(CID, 520);
    const M = { top: 30, right: 180, bottom: 120, left: 60 };
    const W = w - M.left - M.right;
    const H = h - M.top - M.bottom;

    const clean = data
      .filter(d => d.Primary_Education_Enrollment != null && d.Tertiary_Education_Enrollment != null)
      .sort((a, b) => b.Tertiary_Education_Enrollment - a.Tertiary_Education_Enrollment)
      .slice(0, 20);

    const categories = ['Primary_Education_Enrollment', 'Tertiary_Education_Enrollment'];
    const labels     = { Primary_Education_Enrollment: 'Primary', Tertiary_Education_Enrollment: 'Tertiary' };
    const barColors  = { Primary_Education_Enrollment: COLORS.cyan, Tertiary_Education_Enrollment: COLORS.purple };

    const svg = d3.select(`#${CID}`).append('svg').attr('width', w).attr('height', h);
    const g = svg.append('g').attr('transform', `translate(${M.left},${M.top})`);

    const x0 = d3.scaleBand()
      .domain(clean.map(d => d.Country))
      .range([0, W]).paddingInner(0.18).paddingOuter(0.05);

    const x1 = d3.scaleBand()
      .domain(categories).range([0, x0.bandwidth()]).padding(0.1);

    const yScale = d3.scaleLinear()
      .domain([0, Math.min(160, d3.max(clean, d => Math.max(d.Primary_Education_Enrollment, d.Tertiary_Education_Enrollment)) * 1.1)])
      .range([H, 0]);

    // Grid
    g.append('g').attr('class', 'grid')
      .call(d3.axisLeft(yScale).tickSize(-W).tickFormat(''))
      .select('.domain').remove();

    // Reference line at 100%
    g.append('line')
      .attr('x1', 0).attr('x2', W)
      .attr('y1', yScale(100)).attr('y2', yScale(100))
      .attr('stroke', 'rgba(255,255,255,0.15)').attr('stroke-dasharray', '5,4');
    g.append('text').attr('x', W + 4).attr('y', yScale(100) + 4)
      .attr('fill', '#555').attr('font-size', 8.5)
      .attr('font-family', 'DM Mono, monospace').text('100%');

    // Axes
    g.append('g').attr('class', 'axis')
      .attr('transform', `translate(0,${H})`)
      .call(d3.axisBottom(x0).tickSize(0))
      .selectAll('text')
      .attr('transform', 'rotate(-38)')
      .style('text-anchor', 'end')
      .attr('dx', '-0.5em').attr('dy', '0.4em')
      .attr('font-size', Math.min(10, W / clean.length * 0.7));

    g.append('g').attr('class', 'axis')
      .call(d3.axisLeft(yScale).ticks(6).tickFormat(d => d + '%'));

    // Bars
    const groups = g.selectAll('.edu-group')
      .data(clean).join('g')
      .attr('class', 'edu-group')
      .attr('transform', d => `translate(${x0(d.Country)},0)`);

    categories.forEach(cat => {
      groups.append('rect')
        .attr('x', x1(cat))
        .attr('width', x1.bandwidth())
        .attr('y', H)
        .attr('height', 0)
        .attr('rx', 2)
        .attr('fill', barColors[cat])
        .attr('fill-opacity', 0.8)
        .on('mousemove', function (event, d) {
          d3.select(this).attr('fill-opacity', 1);
          TTip.show(
            TTip.title(d.Country) +
            TTip.row(labels[cat] + ' Enroll.', fmt.dec1(d[cat]) + '%') +
            TTip.row('Life Exp.', d.Life_Expectancy != null ? fmt.dec1(d.Life_Expectancy) + ' yrs' : 'N/A') +
            TTip.row('GDP/Cap', d.GDP_Per_Capita != null ? '$' + fmt.num(Math.round(d.GDP_Per_Capita)) : 'N/A'),
            event.clientX, event.clientY
          );
        })
        .on('mouseleave', function () {
          d3.select(this).attr('fill-opacity', 0.8);
          TTip.hide();
        })
        .transition().duration(600).delay((_, i) => i * 18)
        .attr('y', d => yScale(Math.min(d[cat], 160)))
        .attr('height', d => H - yScale(Math.min(d[cat], 160)));
    });

    // Axis labels
    g.append('text').attr('class', 'axis-label')
      .attr('x', W / 2).attr('y', H + 72)
      .attr('text-anchor', 'middle').text('Country (sorted by Tertiary Enrollment)');
    g.append('text').attr('class', 'axis-label')
      .attr('transform', 'rotate(-90)').attr('x', -H / 2).attr('y', -46)
      .attr('text-anchor', 'middle').text('Gross Enrollment Ratio (%)');

    // Legend
    const leg = svg.append('g')
      .attr('transform', `translate(${M.left + W + 20},${M.top + 20})`);
    leg.append('text').attr('y', -10).attr('fill', '#666').attr('font-size', 9)
      .attr('font-family', 'DM Mono, monospace').attr('letter-spacing', '.1em').text('LEVEL');

    categories.forEach((cat, i) => {
      const row = leg.append('g').attr('transform', `translate(0,${i * 26})`);
      row.append('rect').attr('width', 14).attr('height', 10).attr('rx', 2)
        .attr('y', -8).attr('fill', barColors[cat]).attr('fill-opacity', 0.85);
      row.append('text').attr('x', 20).attr('fill', '#aaa')
        .attr('font-size', 11).attr('font-family', 'DM Sans, sans-serif')
        .text(labels[cat]);
    });

    // Note about >100% gross enrollment
    leg.append('text').attr('y', categories.length * 26 + 20)
      .attr('fill', '#444').attr('font-size', 8.5)
      .attr('font-family', 'DM Mono, monospace')
      .text('*Gross ratio can');
    leg.append('text').attr('y', categories.length * 26 + 32)
      .attr('fill', '#444').attr('font-size', 8.5)
      .attr('font-family', 'DM Mono, monospace')
      .text('exceed 100%');
  };
})();
