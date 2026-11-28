function stationLabel(stations, index) {
    const station = stations[index];
    let side = '';
    if (stations[index - 1]?.x === station.x) side = t(' · right');
    else if (stations[index + 1]?.x === station.x) side = t(' · left');
    return `x = ${numberText(station.x)} m${side}`;
}

function graphSegmentLabel(question, index) {
    const start = question.stations[index].x;
    const end = question.stations[index + 1].x;
    return start === end ? t`Jump at x = ${numberText(start)} m` : `${numberText(start)}–${numberText(end)} m`;
}

const shapeLabels = {
    line: t('Straight'),
    positive: t('Parabola bows toward positive M'),
    negative: t('Parabola bows toward negative M'),
};

function graphScale(question, values) {
    return Math.max(5, Math.ceil(Math.max(...question.answer.map(Math.abs),
        ...values.filter(Number.isFinite).map(Math.abs)) / 5) * 5);
}

function graphIncrement(scale) {
    if (scale <= 10) return .25;
    if (scale <= 25) return .5;
    if (scale <= 60) return 1;
    return Math.ceil(scale / 50);
}

function snapOrdinate(value, scale, ordinates, target, unitsPerPixel) {
    const step = graphIncrement(scale);
    const reach = Math.max(step / 3, 3.5 * unitsPerPixel);
    // Two valid heights can share the same screen pixel. Give the active station priority there.
    if (Math.abs(target - value) <= reach) return target;
    const nearest = ordinates.reduce((best, ordinate) => Math.abs(ordinate - value) < Math.abs(best - value) ? ordinate : best, Infinity);
    if (Math.abs(nearest - value) <= reach) return nearest;
    return Number(fmt(Math.max(-scale, Math.min(scale, Math.round(value / step) * step))));
}

function graphX(question, position) { return 55 + 430 * position / question.b.L; }
function graphPositiveUp(question) { return question.kind !== 'M' || question.positiveMomentUp; }
function graphY(question, scale, value) { return 133 + (graphPositiveUp(question) ? -1 : 1) * value / scale * 94; }

function firstGraphError(question, input) {
    const scale = graphScale(question, []);
    const station = question.answer.findIndex((value, i) => !Number.isFinite(input.values[i]) ||
        Math.abs(input.values[i] - value) > Math.max(.05, Math.abs(value) * .005, input.sketched[i] ? scale * .045 : 0));
    if (station >= 0) return { station };
    const segment = question.shapes.findIndex((shape, i) => shape !== input.shapes[i]);
    return segment >= 0 ? { segment } : null;
}

function graphCanvas(question, values, shapes, selected = -1, showAnswer = false) {
    const moment = question.kind === 'M';
    const units = moment ? 'kN·m' : 'kN';
    const scale = graphScale(question, values);
    const x = position => graphX(question, position);
    const y = value => graphY(question, scale, value);
    const solution = showAnswer ? analyze(question.b) : null;
    const segment = (value, previous, index, shape, exact) => {
        const current = question.stations[index];
        const end = `${x(current.x)} ${y(value)}`;
        if (!shape || shape === 'line') return `L${end}`;

        const start = question.stations[index - 1].x;
        const midpoint = (current.x + start) / 2;
        const chord = (previous + value) / 2;
        const intensity = question.b.udls.reduce((sum, load) =>
            midpoint > load.s && midpoint < load.e ? sum + load.w : sum, 0);
        // The quadratic control point is twice the midpoint offset from the chord.
        const bend = Math.abs(intensity) * (current.x - start) ** 2 / 4 || scale * .24;
        const control = exact
            ? 2 * solution.M(midpoint) - chord
            : chord + (shape === 'positive' ? bend : -bend);
        return `Q${x(midpoint)} ${y(control)} ${end}`;
    };
    const segmentPath = (ordinates, i, shape, exact = false) => {
        const start = ordinates[i], end = ordinates[i + 1];
        if (!Number.isFinite(start) || !Number.isFinite(end)) return '';
        return `M${x(question.stations[i].x)} ${y(start)}${segment(end, start, i + 1, shape, exact)}`;
    };
    const requiresShape = i => i < question.shapes.length && !shapes[i];
    const learnerSegments = values.slice(1).map((_, i) => segmentPath(values, i, shapes[i]));
    const grid = Array.from({ length: 9 }, (_, i) => scale * (i - 4) / 4).map(value => `
        <path class="${value === 0 ? 'axis' : 'grid-line'}" d="M55 ${y(value)}H485"/>
        <text x="5" y="${y(value) + 4}">${numberText(value)}</text>`).join('');
    const positions = [...new Set(question.stations.map(station => station.x))];
    const shapeTargets = !showAnswer && selected === -1 && values.every(Number.isFinite) ? question.shapes.map((_, i) =>
        `<path class="graph-shape-hit" data-shape-hit="${i}" d="${learnerSegments[i]}"/>`).join('') : '';
    const solvedSegments = showAnswer ? question.answer.slice(1).map((_, i) => segmentPath(question.answer, i, question.shapes[i], true)) : [];
    const crossing = question.zeroShearAt;
    const signedAreas = Number.isFinite(crossing);
    const closedAreas = showAnswer && (question.givenOrdinates || signedAreas) ? solvedSegments.map((path, i) =>
        `${path}V${y(0)}H${x(question.stations[i].x)}Z`) : [];
    const areaGroups = signedAreas ? [
        [' area-positive', closedAreas.filter((_, i) => question.answer[i] + question.answer[i + 1] > 0)],
        [' area-negative', closedAreas.filter((_, i) => question.answer[i] + question.answer[i + 1] < 0)],
    ] : [['', closedAreas]];
    const solvedAreas = areaGroups.filter(([, areas]) => areas.length).map(([style, areas]) =>
        `<path class="solution-area${style}" d="${areas.join(' ')}"/>`).join('');
    return `<text x="55" y="15">${question.kind} (${units}) · + ${graphPositiveUp(question) ? t('up') : t('down')}</text>
        ${grid}
        ${positions.map(position => `<path class="grid-line" d="M${x(position)} 28V230"/>`).join('')}
        ${positions.filter((position, i) => i === 0 || x(position) - x(positions[i - 1]) >= 31).map(position =>
            `<text x="${x(position)}" y="244" text-anchor="middle">${numberText(position)}</text>`).join('')}
        <text x="515" y="244" text-anchor="end">m</text>
        ${selected >= 0 ? `<path class="active-station" d="M${x(question.stations[selected].x)} 28V236"/>` : ''}
        <path class="learner-curve" d="${learnerSegments.filter((_, i) => !requiresShape(i)).join(' ')}"/>
        <path class="pending-curve" d="${learnerSegments.filter((_, i) => requiresShape(i)).join(' ')}"/>
        ${values.map((value, i) => value === null ? '' :
            `<circle class="learner-ordinate" cx="${x(question.stations[i].x)}" cy="${y(value)}" r="4"/>`).join('')}
        ${shapeTargets}
        ${showAnswer ? `${solvedAreas}<path class="solution-curve" d="${solvedSegments.join(' ')}"/>
            ${signedAreas ? `<path class="graph-zero-leader" d="M${x(crossing)} ${y(0)}v37h-7"/>
                <circle class="graph-zero-mark" cx="${x(crossing)}" cy="${y(0)}" r="2.5"/>
                <text x="${x(crossing)-12}" y="${y(0)+41}" text-anchor="end">x = ${numberText(crossing)} m</text>` : ''}
            <text x="485" y="258" text-anchor="end">${t`Dashed line · solution`}</text>` :
        `<g class="plot-preview" visibility="hidden" aria-hidden="true">
            <path class="preview-height"/><path class="preview-segment"/><circle r="6"/>
            <g class="plot-tooltip"><rect width="80" height="25" rx="4"/><text x="9" y="17"></text></g>
        </g>`}`;
}

function graphMarkup(question) {
    const given = question.givenOrdinates;
    let sign = t('Positive shear goes above the baseline.');
    let shapeInstruction = t('Dotted segments still need a shape. After placing all the points, tap a segment or its button to cycle through shapes, or use the dropdown. A positive bow curves downward from the straight line between the points.');
    if (question.kind === 'M') sign = question.positiveMomentUp ? t('Positive moment goes above the baseline.') : t('Positive sagging goes below the baseline.');
    if (question.positiveMomentUp) shapeInstruction = t('Tap each dotted segment or its button to choose straight or curved. A positive bow curves above the straight line between the points.');
    else if (given) shapeInstruction = t('Tap each dotted segment or its button to choose straight or curved. A positive bow curves below the straight line between the points.');
    const scale = graphScale(question, []);
    const suggested = [...new Set([...question.answer, ...Array.from({ length: 9 }, (_, i) => scale * (i - 4) / 4)]
        .map(value => Number(fmt(value))))].sort((a, b) => a - b);
    const heightControls = `<div class="graph-height-controls">
            <label>${t('Height options')}
                <select data-graph-heights>
                    <option value="">${t('Choose a height')}</option>
                    ${suggested.map(value => `<option value="${studyInputText(value)}">${numberText(value)}</option>`).join('')}
                </select>
            </label>
            <label>${t('Selected height')} (${question.kind === 'M' ? 'kN·m' : 'kN'})
                <input type="text" class="study-number" inputmode="decimal" data-graph-height>
            </label>
            <button type="button" data-graph-adjust="-1" aria-label="${t('Decrease height by 0.1')}">−</button>
            <button type="button" data-graph-adjust="1" aria-label="${t('Increase height by 0.1')}">+</button>
            <button type="button" data-graph-place>${t('Place point')}</button>
        </div>`;
    return `
        <p id="graph-instructions">${sign} ${given ? t('Select a station, then tap its given height on the graph.') :
            t('Choose a station, then tap its height on the graph, pick it from the list, or enter it exactly.')}</p>
        <div class="graph-station-buttons${given ? ' graph-given-stations' : ''}" role="group" aria-label="${t`Stations to plot`}">${question.stations.map((_, i) =>
            `<button type="button" data-plot-station="${i}" aria-pressed="false">${stationLabel(question.stations, i)}</button>`).join('')}</div>
        <svg id="graph-plot" class="diagram graph" viewBox="0 0 520 263" role="img"
            aria-label="${t`Your diagram sketch`}" aria-describedby="graph-instructions"></svg>
        <p class="graph-placement" data-graph-placement></p>
        ${given ? `<details class="graph-exact-entry"><summary>${t('Enter a height exactly')}</summary>${heightControls}</details>` : heightControls}
        <button class="graph-clear" type="button" data-graph-clear>${t('Clear values')}</button>
        <p class="graph-announcement" role="status" data-graph-announcement></p>
        ${given ? '' : `<fieldset class="diagram-fields"><legend>${question.kind === 'M' ? t('Moment ordinates · kN·m') : t('Shear ordinates · kN')}</legend>
            <div class="station-grid">${question.stations.map((_, i) =>
                `<label>${stationLabel(question.stations, i)}<input class="study-number" type="text" inputmode="decimal" data-station="${i}"></label>`).join('')}</div>
        </fieldset>`}
        ${question.shapes.length ? `<fieldset class="diagram-fields"><legend>${t`Segment geometry`}</legend>
            <p>${shapeInstruction}</p>
            <div class="graph-station-buttons" role="group" aria-label="${t`Cycle segment shapes`}">
            ${question.shapes.map((_, i) => `<button type="button" data-shape-cycle="${i}"></button>`).join('')}</div>
            ${given ? '' : `<div class="station-grid">
            ${question.shapes.map((_, i) => `<label>${graphSegmentLabel(question, i)}
                <select data-segment="${i}"><option value="">${t`Choose a shape`}</option>
                ${Object.entries(shapeLabels).map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}
                </select></label>`).join('')}</div>`}</fieldset>` : ''}`;
}

function bindGraph(question, onChange, { root = document, draft, onDraft } = {}) {
    const plot = root.querySelector('#graph-plot');
    const inputs = [...root.querySelectorAll('[data-station]')];
    const stations = [...root.querySelectorAll('[data-plot-station]')];
    const segments = [...root.querySelectorAll('[data-segment]')];
    const cycles = [...root.querySelectorAll('[data-shape-cycle]')];
    const clear = root.querySelector('[data-graph-clear]');
    const placement = root.querySelector('[data-graph-placement]');
    const height = root.querySelector('[data-graph-height]');
    const heights = root.querySelector('[data-graph-heights]');
    const place = root.querySelector('[data-graph-place]');
    const adjustments = [...root.querySelectorAll('[data-graph-adjust]')];
    const announcement = root.querySelector('[data-graph-announcement]');
    const units = question.kind === 'M' ? 'kN·m' : 'kN';
    const answer = {
        values: question.stations.map((_, i) => Number.isFinite(draft?.values?.[i]) ? draft.values[i] : null),
        shapes: question.shapes.map((_, i) => Object.hasOwn(shapeLabels, draft?.shapes?.[i]) ? draft.shapes[i] : null),
        sketched: question.stations.map((_, i) => draft?.sketched?.[i] === true),
    };
    const firstEmpty = () => answer.values.findIndex(value => value === null);
    let selected = firstEmpty();
    const ordinates = [...new Set(question.answer.map(value => Number(fmt(value))))];
    const availableHeights = new Set(Array.from(heights.options, option => option.value));
    const stationStatus = () => {
        if (selected >= 0) placement.textContent = t`Placing ${stationLabel(question.stations, selected)}.`;
        else placement.textContent = answer.shapes.includes(null) ? t('All stations placed. Choose a shape for each dotted segment.') :
            t('All stations placed. Select any station to move its point.');
    };
    const updateHeightChoice = value => {
        const option = studyInputText(value);
        heights.value = availableHeights.has(option) ? option : '';
    };
    const paint = (showAnswer = false) => {
        plot.classList.toggle('placing-station', !showAnswer && selected >= 0);
        plot.innerHTML = graphCanvas(question, answer.values, answer.shapes, showAnswer ? -1 : selected, showAnswer);
        stations.forEach((button, i) => {
            button.setAttribute('aria-pressed', selected === i);
            const value = answer.values[i];
            const label = stationLabel(question.stations, i);
            if (question.givenOrdinates) {
                const given = question.answer[i];
                button.toggleAttribute('data-station-placed', value !== null);
                button.innerHTML = `<span>${label}</span><strong>${given > 0 ? '+' : ''}${numberText(given)} ${units}</strong>${value === null ? '' : '<span class="graph-placed-mark" aria-hidden="true">●</span>'}`;
                button.title = value === null ? '' : t`Plotted at ${numberText(value)} ${units}.`;
            } else button.textContent = `${label}${value === null ? '' : ` · ${numberText(value)} ${units}`}`;
        });
        cycles.forEach((button, i) => {
            const range = graphSegmentLabel(question, i);
            const shape = answer.shapes[i];
            button.textContent = `${range} · ${shapeLabels[shape] ?? t('Choose shape')}`;
            button.toggleAttribute('data-shape-pending', !shape);
            segments[i]?.toggleAttribute('data-shape-pending', !shape);
        });
        clear.disabled = answer.values.every(value => value === null) && answer.shapes.every(shape => shape === null);
        height.disabled = showAnswer || selected < 0;
        heights.disabled = height.disabled;
        adjustments.forEach(button => { button.disabled = height.disabled; });
        const currentHeight = answer.values[selected];
        height.value = height.disabled || currentHeight == null ? '' : studyInputText(currentHeight);
        updateHeightChoice(currentHeight);
        place.disabled = height.disabled || currentHeight == null;
        stationStatus();
    };
    const update = () => {
        if (onDraft) onDraft({ values: [...answer.values], shapes: [...answer.shapes], sketched: [...answer.sketched] });
        onChange(answer.values.every(Number.isFinite) && answer.shapes.every(Boolean) ? answer : null);
        paint();
    };
    inputs.forEach((input, i) => {
        input.value = answer.values[i] === null ? '' : studyInputText(answer.values[i]);
        input.addEventListener('focus', () => { selected = i; paint(); });
        input.addEventListener('input', () => {
            const value = parseStudyNumber(input.value);
            answer.values[i] = Number.isFinite(value) ? value : null;
            answer.sketched[i] = false;
            if (firstEmpty() === -1) selected = -1;
            update();
        });
    });
    stations.forEach((button, i) => button.addEventListener('click', () => { selected = i; paint(); }));
    segments.forEach((select, i) => {
        select.value = answer.shapes[i] ?? '';
        select.addEventListener('change', () => {
            answer.shapes[i] = select.value || null;
            selected = firstEmpty();
            update();
        });
    });
    const shapeKeys = Object.keys(shapeLabels);
    const cycleShape = i => {
        answer.shapes[i] = shapeKeys[(shapeKeys.indexOf(answer.shapes[i]) + 1) % shapeKeys.length];
        if (segments[i]) segments[i].value = answer.shapes[i];
        selected = firstEmpty();
        announcement.textContent = t`Segment from ${stationLabel(question.stations, i)}: ${shapeLabels[answer.shapes[i]]}.`;
        update();
    };
    cycles.forEach((button, i) => button.addEventListener('click', () => cycleShape(i)));
    clear.addEventListener('click', () => {
        inputs.forEach(input => { input.value = ''; });
        segments.forEach(select => { select.value = ''; });
        answer.values.fill(null);
        answer.shapes.fill(null);
        answer.sketched.fill(false);
        selected = 0;
        announcement.textContent = t('Diagram values cleared.');
        update();
        stations[0].focus();
    });
    const snappedHeight = event => {
        if (selected < 0) return null;
        const matrix = plot.getScreenCTM();
        if (!matrix) return null;
        const svgPoint = plot.createSVGPoint();
        svgPoint.x = event.clientX;
        svgPoint.y = event.clientY;
        const point = svgPoint.matrixTransform(matrix.inverse());
        if (point.x < 44 || point.x > 495 || point.y < 32 || point.y > 234) return null;
        const scale = graphScale(question, answer.values);
        const value = (point.y - 133) * scale / ((graphPositiveUp(question) ? -1 : 1) * 94);
        const unitsPerPixel = scale / (94 * Math.hypot(matrix.c, matrix.d));
        const target = Number(fmt(question.answer[selected]));
        return { point, scale, value: snapOrdinate(value, scale, ordinates, target, unitsPerPixel) };
    };
    const clearPreview = () => {
        plot.querySelector('.plot-preview')?.setAttribute('visibility', 'hidden');
        stationStatus();
    };
    const drawPreview = (value, scale, point) => {
        if (selected < 0 || !Number.isFinite(value) || Math.abs(value) > scale) { clearPreview(); return; }
        const x = graphX(question, question.stations[selected].x);
        const y = graphY(question, scale, value);
        const cursor = point || { x, y };
        const preview = plot.querySelector('.plot-preview');
        preview.setAttribute('visibility', 'visible');
        preview.querySelector('.preview-height').setAttribute('d', `M55 ${y}H485`);
        const neighbors = [selected - 1, selected + 1].filter(i => Number.isFinite(answer.values[i]));
        preview.querySelector('.preview-segment').setAttribute('d', neighbors.map(i =>
            `M${graphX(question, question.stations[i].x)} ${graphY(question, scale, answer.values[i])}L${x} ${y}`).join(' '));
        const dot = preview.querySelector('circle');
        dot.setAttribute('cx', x);
        dot.setAttribute('cy', y);
        const tooltip = preview.querySelector('.plot-tooltip');
        const caption = tooltip.querySelector('text');
        caption.textContent = `${numberText(value)} ${units}`;
        const width = caption.getComputedTextLength() + 18;
        tooltip.querySelector('rect').setAttribute('width', width);
        tooltip.setAttribute('transform', `translate(${cursor.x + width + 14 < 520 ? cursor.x + 14 : cursor.x - width - 13} ${Math.max(2, cursor.y - 31)})`);
        placement.textContent = t`${stationLabel(question.stations, selected)} · ${numberText(value)} ${units}. Click to place.`;
    };
    const previewAt = event => {
        const snap = snappedHeight(event);
        if (!snap) { clearPreview(); return; }
        height.value = studyInputText(snap.value);
        updateHeightChoice(snap.value);
        place.disabled = false;
        drawPreview(snap.value, snap.scale, snap.point);
    };
    const placeHeight = (value, sketched) => {
        if (selected < 0 || !Number.isFinite(value)) return;
        announcement.textContent = t`${stationLabel(question.stations, selected)} placed at ${numberText(value)} ${units}.`;
        answer.values[selected] = value;
        if (inputs[selected]) inputs[selected].value = studyInputText(value);
        answer.sketched[selected] = sketched;
        selected = firstEmpty();
        update();
    };
    const sketchAt = event => {
        const hit = event.target.closest('[data-shape-hit]');
        if (hit) { cycleShape(Number(hit.dataset.shapeHit)); return; }
        const snap = snappedHeight(event);
        if (snap) placeHeight(snap.value, true);
    };
    const typedHeight = () => parseStudyNumber(height.value);
    const previewTypedHeight = () => {
        const value = typedHeight();
        updateHeightChoice(value);
        place.disabled = !Number.isFinite(value);
        drawPreview(value, graphScale(question, answer.values));
    };
    const adjustHeight = amount => {
        const value = typedHeight();
        height.value = studyInputText(Number(fmt((Number.isFinite(value) ? value : 0) + amount * .1)));
        previewTypedHeight();
    };
    heights.addEventListener('change', () => {
        height.value = heights.value;
        previewTypedHeight();
    });
    height.addEventListener('input', previewTypedHeight);
    height.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === 'ArrowUp' || event.key === 'ArrowDown') event.preventDefault();
        if (event.key === 'Enter') placeHeight(typedHeight(), false);
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') adjustHeight(event.key === 'ArrowUp' ? 1 : -1);
    });
    place.addEventListener('click', () => placeHeight(typedHeight(), false));
    adjustments.forEach(button => button.addEventListener('click', () => adjustHeight(Number(button.dataset.graphAdjust))));
    plot.addEventListener('pointermove', previewAt);
    plot.addEventListener('pointerleave', clearPreview);
    plot.addEventListener('click', sketchAt);
    update();
    return () => {
        plot.removeEventListener('click', sketchAt);
        plot.removeEventListener('pointermove', previewAt);
        plot.removeEventListener('pointerleave', clearPreview);
        [...stations, ...cycles, ...inputs, ...segments].forEach(control => { control.disabled = true; });
        paint(true);
        clear.disabled = true;
        placement.textContent = '';
    };
}

function graphSolution(question, includePlot = true) {
    const units = question.kind === 'M' ? 'kN·m' : 'kN';
    return `${includePlot ? `<svg class="diagram graph" viewBox="0 0 520 263" role="img" aria-label="${t`Solution diagram`}">
            ${graphCanvas(question, question.stations.map(() => null), [], -1, true)}
        </svg>` : ''}
        <details class="ordinates"><summary>${t`Solution ordinates and segment shapes`}</summary><ul>
            ${question.stations.map((_, i) => `<li>${stationLabel(question.stations, i)} = ${numberText(question.answer[i])} ${units}${i < question.shapes.length ?
                t` · next segment: ${shapeLabels[question.shapes[i]]}` : ''}</li>`).join('')}
        </ul></details>`;
}
