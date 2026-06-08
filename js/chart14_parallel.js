/* ═══════════════════════════════════════════════════════════════════════════
   chart14_parallel.js  –  Parallel Coordinates Plot
   6 axes, draggable, brushable, color by continent or life expectancy
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  window.CHARTS = window.CHARTS || {};

  const AXES = [
    { key: 'Life_Expectancy',         label: 'Life Exp.\n(yrs)' },
    { key: 'GDP_Per_Capita',          label: 'GDP/Cap\n(USD)',    log: true },
    { key: 'Infant_Mortality',        label: 'Infant Mort.\n(/1k)' },
    { key: 'Physicians_Per_Thousand', label: 'Physicians\n(/1k)' },
    { key: 'Fertility_Rate',          label: 'Fertility\nRate' },
    { key: 'Urban_Population_Pct',    label: 'Urban\n(%)' },
  ];

  window.CHARTS.parallel = function (data) {
    const CID = 'parallel-container';
    clearContainer(CID);
    const { w, h } = getContainerDims(CID, 560);
    const M = { top: 80, right: 160, bottom: 40, left: 60 };
    const W = w - M.left - M.right;
    const H = h - M.top - M.bottom;

    const colorMode = document.getElementById('parallel-color')?.value || 'Continent';

    const clean = data.filter(d => AXES.every(a => d[a.key] != null && isFinite(d[a.key])));

    // Colour setup
    let getColor;
    if (colorMode === 'Continent') {
      getColor = d => CONTINENT_COLOR[d.Continent] || '#666';
    } else {
      const leExt = d3.extent(clean, d => d.Life_Expectancy);
      const cs = d3.scaleSequential().domain(leExt).interpolator(d3.interpolateRdYlGn);
      getColor = d => cs(d.Life_Expectancy);
    }

    // Per-axis scales
    const axisScales = {};
    AXES.forEach(a => {
      const vals = clean.map(d => +d[a.key]).filter(isFinite);
      if (a.log) {
        axisScales[a.key] = d3.scaleLog()
          .domain([Math.max(d3.min(vals), 1), d3.max(vals)])
          .range([H, 0]);
      } else {
        axisScales[a.key] = d3.scaleLinear()
          .domain(d3.extent(vals))
          .range([H, 0]);
      }
    });

    let dimensions = AXES.map(a => a.key);
    const xScale = d3.scalePoint().domain(dimensions).range([0, W]).padding(0.2);

    const svg = d3.select(`#${CID}`).append('svg').attr('width', w).attr('height', h);
    const g = svg.append('g').attr('transform', `translate(${M.left},${M.top})`);

    // Lines
    function position(d) {
      return d3.line()(
        dimensions.map(dim => [xScale(dim), axisScales[dim](Math.max(d[dim], axisScales[dim].domain()[0]))])
      );
    }

    const lines = g.append('g').attr('class', 'lines');
    const paths = lines.selectAll('.parallel-line')
      .data(clean)
      .join('path')
      .attr('class', 'parallel-line')
      .attr('d', position)
      .attr('stroke', d => getColor(d))
      .on('mousemove', function (event, d) {
        paths.classed('dimmed', true);
        d3.select(this).classed('dimmed', false).classed('highlighted', true);
        const html = TTip.title(d.Country) +
          AXES.map(a => {
            const v = d[a.key];
            const lbl = a.label.replace('\n', ' ');
            return TTip.row(lbl, a.log ? '$' + fmt.num(Math.round(v)) : fmt.dec1(v));
          }).join('');
        TTip.show(html, event.clientX, event.clientY);
      })
      .on('mouseleave', function () {
        paths.classed('dimmed', false).classed('highlighted', false);
        TTip.hide();
      });

    // Draggable axes
    const dragging = {};
    function dragstarted(event, d) { dragging[d] = xScale(d); }
    function dragged(event, d) {
      dragging[d] = Math.min(W, Math.max(0, event.x));
      dimensions.sort((a, b) => position2(a) - position2(b));
      xScale.domain(dimensions);
      axisGroups.attr('transform', dim => `translate(${position2(dim)},0)`);
      paths.attr('d', position);
    }
    function dragended() {
      Object.keys(dragging).forEach(k => delete dragging[k]);
      axisGroups.attr('transform', dim => `translate(${xScale(dim)},0)`);
      paths.transition().duration(200).attr('d', position);
    }
    function position2(d) { return d in dragging ? dragging[d] : xScale(d); }

    // Brushes (per axis)
    const brushSelections = {};

    function brushed(event, dim) {
      if (!event.selection) {
        delete brushSelections[dim];
      } else {
        brushSelections[dim] = event.selection;
      }
      paths.classed('dimmed', d => {
        return Object.keys(brushSelections).some(k => {
          const s = brushSelections[k];
          if (!s) return false;
          const yVal = axisScales[k](Math.max(d[k], axisScales[k].domain()[0]));
          return yVal < s[0] || yVal > s[1];
        });
      });
    }

    const axisGroups = g.selectAll('.axis-g')
      .data(dimensions)
      .join('g')
      .attr('class', 'axis-g')
      .attr('transform', d => `translate(${xScale(d)},0)`)
      .call(d3.drag()
        .on('start', dragstarted)
        .on('drag', dragged)
        .on('end', dragended)
      );

    axisGroups.each(function (dim) {
      const ax = AXES.find(a => a.key === dim);
      d3.select(this).append('g').attr('class', 'axis')
        .call(d3.axisLeft(axisScales[dim]).ticks(6)
          .tickFormat(v => ax.log ? '$' + d3.format('.2s')(v) : v)
        );
    });

    // Axis labels (2-line)
    axisGroups.append('text')
      .attr('y', -14)
      .attr('text-anchor', 'middle')
      .attr('font-size', 10)
      .attr('font-family', 'DM Mono, monospace')
      .attr('fill', '#888')
      .style('cursor', 'grab')
      .each(function (dim) {
        const ax = AXES.find(a => a.key === dim);
        const lines2 = ax.label.split('\n');
        lines2.forEach((line, i) => {
          d3.select(this.parentNode).append('text')
            .attr('y', -26 + i * 13)
            .attr('text-anchor', 'middle')
            .attr('font-size', 9.5)
            .attr('font-family', 'DM Mono, monospace')
            .attr('fill', COLORS.cyan)
            .style('cursor', 'grab')
            .text(line);
        });
      });

    // Brush per axis
    axisGroups.append('g')
      .attr('class', 'brush')
      .each(function (dim) {
        d3.select(this).call(
          d3.brushY()
            .extent([[-10, 0], [10, H]])
            .on('brush end', (event) => brushed(event, dim))
        );
      });

    // Continent legend
    if (colorMode === 'Continent') {
      const leg = svg.append('g').attr('transform', `translate(${w - 100},${M.top})`);
      const conts = [...new Set(clean.map(d => d.Continent).filter(Boolean))].sort();
      conts.forEach((c, i) => {
        const row = leg.append('g').attr('transform', `translate(0,${i * 18})`).style('cursor', 'pointer');
        row.append('circle').attr('r', 4).attr('fill', CONTINENT_COLOR[c]).attr('fill-opacity', 0.8);
        row.append('text').attr('x', 10).attr('y', 4)
          .attr('fill', '#aaa').attr('font-size', 10).attr('font-family', 'DM Sans, sans-serif').text(c);
        row.on('click', () => {
          const sel = d3.select(row.node()).classed('selected');
          paths.classed('dimmed', d => !sel && d.Continent !== c);
        });
      });
    }

    // Instruction text
    g.append('text')
      .attr('x', W / 2).attr('y', H + 20)
      .attr('text-anchor', 'middle')
      .attr('fill', '#333').attr('font-size', 10)
      .attr('font-family', 'DM Mono, monospace')
      .text('Drag axis labels to reorder • Brush an axis to filter');
  };
})();
