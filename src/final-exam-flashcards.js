function finalTheoryExamples(roll) {
    const frequency = [2, 2.5, 4, 5, 8, 10][roll(6)];
    const period = numberText(1 / frequency);
    const dead = [
        t('the concrete floor slab’s own weight'),
        t('the weight of a permanently attached ceiling'),
        t('the weight of a fixed partition'),
        t('the weight of the roof framing'),
        t('the weight of a permanently attached facade'),
    ][roll(5)];
    const live = [
        t('the weight of people in a room'),
        t('the weight of movable tables'),
        t('the weight of movable chairs'),
        t('the weight of people crossing the floor'),
    ][roll(4, 1)];
    const [first, second] = roll(2) ? [dead,live] : [live,dead];
    return [
        { id:'final-example-resonance', topic:0,
            given:t`The natural frequency of the floor is ${numberText(frequency)} Hz.`,
            prompt:t('Find the vibration period of the floor in seconds.'),
            answer:t`T = 1/f = 1/(${numberText(frequency)} Hz) = ${period} s.`,
            why:t('Frequency counts cycles per second. The period is how many seconds one cycle takes.'),
            drawing:'vibration' },
        { id:'final-example-loads', topic:0,
            given:t`The two loads are ${first} and ${second}.`,
            prompt:t('Identify the dead load and the live load. Explain the difference.'),
            answer:t`The dead load is ${dead}, a permanent part of the building’s weight. The live load is ${live}, which depends on how the space is used.`,
            why:t('The room can be empty or occupied. The permanent part weighs the same either way.') },
    ];
}

function finalForceExamples(roll) {
    const model = linkedForceModel(.65 + roll(11) / 10, 2 + roll(4, 1));
    const { left, right, angle, forces } = model;
    const n = numberText;
    const theta = n(angle);
    const findDiagonal = roll(2) === 0;
    return [
        { id:'final-example-joint-a', topic:1,
            given:t('Use equilibrium at joint A. Take tension as positive.'),
            prompt:t('Find the force in member AB. State whether it is in tension or compression.'),
            answer:t`AB = (${n(left)} kN)cos ${n(53.13)}° + (${n(right)} kN)cos ${n(36.87)}° ≈ +${n(forces.AB)} kN, in tension.`,
            why:t('The two pulls cancel sideways. Both pull down, so AB has to pull up. Use cosine for their vertical components because both angles are measured from vertical.'),
            front:() => linkedForceFrame(model, {}).markup },
        { id:'final-example-joint-b', topic:1,
            given:t('Use equilibrium at joint B and the force in AB shown on the diagram. Take tension as positive.'),
            prompt:findDiagonal ? t('Find the force in member BC. State whether it is in tension or compression.') :
                t('Find the force in member BD. State whether it is in tension or compression.'),
            answer:findDiagonal ? t`BC = ${n(forces.AB)} kN ÷ sin ${theta}° ≈ +${n(forces.BC)} kN, in tension.` :
                t`BD = −(${n(forces.AB)} kN) ÷ tan ${theta}° ≈ ${n(forces.BD)} kN, in compression.`,
            why:findDiagonal ? t('AB pulls down at B. BC is the only other member with an up–down component, so it has to pull up along the diagonal.') :
                t('The vertical leg of BC balances AB. Its horizontal leg points left. BD pushes right to balance that leg, so BD is in compression.'),
            front:() => linkedForceFrame(model, {AB:forces.AB}).markup },
    ];
}

function finalAxialExamples(roll) {
    const b = 16 + 2 * roll(9, 2);
    const h = 18 + 2 * roll(7, 1);
    const strength = [235,250,300,350][roll(4, 2)];
    const area = b * h;
    const atYield = strength * area / 1000;
    const pull = Math.round(atYield * (roll(2) ? .8 : 1.2));
    const stress = (1000 * pull) / area;
    const n = numberText;
    const drawing = () => roll(2) ? rectangleSectionPlate(b, h) : rectangleSectionPlate(b / 10, h / 10, 'cm');
    return [
        { id:'final-example-yield-load', topic:5,
            given:t`The steel bar shown has a yield strength of ${strength} MPa.`,
            prompt:t('Calculate the tensile load that causes first yield. Give your answer in kN.'),
            answer:t`P = σᵧA = (${strength} N/mm²)(${area} mm²) = ${n(atYield * 1000)} N = ${n(atYield)} kN.`,
            why:t`Write both sides in mm first. The area is ${b} mm × ${h} mm. Multiply the force each square millimetre can carry by the number of square millimetres.`,
            front:drawing },
        { id:'final-example-yield-check', topic:5,
            given:t`The steel bar shown carries a tensile load of ${pull} kN. Its yield strength is ${strength} MPa.`,
            prompt:t('Calculate the axial stress. Will the bar start to yield?'),
            answer:stress >= strength ?
                t`Yes. σ = ${n(pull * 1000)} N ÷ ${area} mm² ≈ ${n(stress)} MPa, at or above ${strength} MPa.` :
                t`No. σ = ${n(pull * 1000)} N ÷ ${area} mm² ≈ ${n(stress)} MPa, below ${strength} MPa.`,
            why:t('Convert the pull to newtons before dividing by area. A newton per square millimetre is one MPa, so you can compare the two numbers directly.'),
            front:drawing },
    ];
}

function finalBearingExamples(roll) {
    const width = 32 + 2 * roll(11, 1);
    const selfWeight = 6 + 2 * roll(5, 2);
    const liveLoad = 26 + 3 * roll(8, 3);
    const total = selfWeight + liveLoad;
    const pressure = total / (width / 100) ** 2;
    const capacity = 10 * Math.round(pressure / 10) + (roll(2) ? 30 : -30);
    const inCm = new Intl.NumberFormat(locale, { maximumFractionDigits: 5 }).format(pressure / 10000);
    const n = numberText;
    const drawing = () => finalTopicFigure('bearing');
    return [
        { id:'final-example-bearing-pressure', topic:5,
            given:t`The column weighs ${selfWeight} kN and carries an additional load of ${liveLoad} kN. Its square base is ${width} cm on each side.`,
            prompt:t('Calculate the average bearing pressure under the column in kN/cm² and kPa.'),
            answer:t`q = ${total} kN ÷ (${width} cm × ${width} cm) ≈ ${inCm} kN/cm², or about ${n(pressure)} kPa.`,
            why:t('Include the column’s own weight. To compare with a soil limit in kPa, multiply kN/cm² by 10,000, or use square metres in the first place.'),
            front:drawing },
        { id:'final-example-bearing-check', topic:5,
            given:t`The total load on the column base is ${total} kN. The square base is ${width} cm on each side. The allowable soil bearing pressure is ${capacity} kPa.`,
            prompt:t('Calculate the average bearing pressure. Is it within the allowable limit?'),
            answer:pressure <= capacity ?
                t`Yes. q = ${total} kN ÷ (${n(width / 100)} m)² ≈ ${n(pressure)} kPa, below ${capacity} kPa.` :
                t`No. q = ${total} kN ÷ (${n(width / 100)} m)² ≈ ${n(pressure)} kPa, above ${capacity} kPa.`,
            why:t('Picture the same load spread across a bigger pad. Each bit of ground carries less. This calculation checks average pressure. Settlement is a separate check.'),
            front:drawing },
    ];
}

function finalBeamExamples(roll) {
    const start = 1 + roll(7, 1);
    const w = 4 + 2 * roll(6, 3);
    const run = 1.5 + roll(5, 1) / 2;
    const segment = uniformShearSegment(start, start + run + 2, w * run, w);
    const n = numberText;
    const peak = [78,84,92,103,110,120,135,143][roll(8)];
    const smaller = 24 + 5 * roll(7, 2);
    const [negative, positive] = roll(2) ? [-smaller,peak] : [-peak,smaller];
    const requiredSection = peak * 1000 / 250;
    const inMillimetres = new Intl.NumberFormat(locale).format(requiredSection * 1000);
    const rows = steelProfiles.filter(([id]) => ['W250×33','W250×39','W200×59'].includes(id));
    const sizing = steelQ('S', requiredSection, rows);
    return [
        { id:'final-example-shear-area', topic:4,
            given:t('The x-coordinates on the diagram are measured from the left end of the beam.'),
            prompt:t('Find x where the shear force is zero. Calculate the change in bending moment from the start of the segment to that point.'),
            answer:t`d = ${n(segment.initial)} kN ÷ (${n(w)} kN/m) = ${n(run)} m. x = ${n(start)} m + ${n(run)} m = ${n(segment.zero)} m. ΔM = ½(${n(run)} m)(${n(segment.initial)} kN) = +${n(segment.area)} kN·m.`,
            why:t('The load lowers shear by the same amount each metre. Once shear reaches zero, the distance you travelled is the base of the positive triangle. Its area is how much moment increases.'),
            front:() => shearSegmentFigure(segment),
            back:() => shearSegmentFigure(segment, {base:true,crossing:true,area:true}) },
        { id:'final-example-section', topic:9,
            given:t`The beam’s extreme bending moments are ${n(negative)} and +${n(positive)} kN·m. Use a steel yield strength of 250 MPa.`,
            prompt:t('Find the required section modulus Sₓ in cm³ at first yield. Select the lightest section from the table that meets it.'),
            answer:t`Use ${peak} kN·m in magnitude. Sₓ = (${peak} × 10⁶ N·mm) ÷ (250 N/mm²) = ${inMillimetres} mm³ = ${requiredSection} cm³. Choose ${sizing.opts[sizing.answer]}.`,
            why:t('Use the moment farthest from zero. Cross out the rows under the required Sₓ. Then choose by mass per metre. Each 10³ mm³ in the table equals 1 cm³.'),
            front:() => steelTable(rows, { sectionModulusOnly:true }) },
    ];
}

function finalTrussExamples(roll) {
    const width = 4 + roll(6, 1);
    const upper = 3 + roll(5, 2);
    const lower = 4 + roll(5, 3);
    const push = 38 + 4 * roll(11, 3);
    const topLoad = 19 + 3 * roll(8, 2);
    const sideLoad = 23 + 2 * roll(9, 1);
    const model = mixedFinalTruss(width, lower, upper, push, topLoad, sideLoad);
    const angle = Math.atan2(width, upper) * 180 / Math.PI;
    const n = numberText;
    const diagram = () => trussQuizOverview(model, 'whole', {}).markup;
    return [
        { id:'final-example-truss-reaction', topic:8,
            given:t('Take moments about A. Use up as the positive direction for forces.'),
            prompt:t('Find the vertical reaction Bᵧ at support B.'),
            answer:t`Bᵧ(${width} m) − (${push} kN)(${model.depth} m) − (${sideLoad} kN)(${width} m) = 0. Bᵧ ≈ +${n(model.forces.Bᵧ)} kN.`,
            why:t('The down arrow at E passes through A, so its moment arm is zero. The sideways arrow at E uses the full vertical height as its arm.'),
            front:diagram },
        { id:'final-example-truss-member', topic:8,
            given:t`At joint E, member ED is inclined at ${n(angle)}° to the vertical. Take tension as positive.`,
            prompt:t('Find the force in member ED. State whether it is in tension or compression.'),
            answer:t`ΣFₓ = ${push} kN + ED sin ${n(angle)}° = 0. ED ≈ ${n(model.forces.ED)} kN, in compression.`,
            why:t('CE is straight up and down. Only ED can balance the rightward load. The negative answer flips the pull you drew into a push toward E.'),
            front:diagram },
    ];
}

function makeFinalExampleCards(seed) {
    const roll = (size, offset = 0) => (seed + offset) % size;
    return [
        ...finalTheoryExamples(roll),
        ...finalForceExamples(roll),
        ...finalAxialExamples(roll),
        ...finalBearingExamples(roll),
        ...finalBeamExamples(roll),
        ...finalTrussExamples(roll),
    ];
}

const finalExampleIds = makeFinalExampleCards(1).map(card => card.id);
