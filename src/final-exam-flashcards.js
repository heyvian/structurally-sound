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
            prompt:t`A floor has a natural frequency of ${numberText(frequency)} Hz. How many seconds between repeated pushes would put it at resonance?`,
            answer:t`T = 1/f = 1/(${numberText(frequency)} Hz) = ${period} s between pushes.`,
            why:t('Each push arrives after one natural cycle, like pushing a swing at the same point every time. The motion can build up.'),
            drawing:'vibration' },
        { id:'final-example-loads', topic:0,
            prompt:t`Which is a dead load, ${first} or ${second}? Give a reason.`,
            answer:t`The dead load is ${dead} because it comes from a permanent part of the building.`,
            why:t`The live load is ${live}. It depends on who or what is using the room.` },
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
            prompt:t('At joint A, what signed force acts in AB? Take tension as positive.'),
            answer:t`AB = (${n(left)} kN)cos ${n(53.13)}° + (${n(right)} kN)cos ${n(36.87)}° ≈ +${n(forces.AB)} kN, in tension.`,
            why:t('The two pulls cancel sideways. Both pull down, so AB has to pull up. Use cosine for their vertical components because both angles are measured from vertical.'),
            front:() => linkedForceFrame(model, {}).markup },
        { id:'final-example-joint-b', topic:1,
            prompt:findDiagonal ? t('At joint B, use the shown force in AB to find signed BC. Take tension as positive.') :
                t('At joint B, use the shown force in AB to find signed BD. Take tension as positive.'),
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
            prompt:t`This steel bar yields at ${strength} MPa. What axial tensile load causes first yield? Give your answer in kN.`,
            answer:t`P = σᵧA = (${strength} N/mm²)(${area} mm²) = ${n(atYield * 1000)} N = ${n(atYield)} kN.`,
            why:t`Write both sides in mm first. The area is ${b} mm × ${h} mm. Multiply the force each square millimetre can carry by the number of square millimetres.`,
            front:drawing },
        { id:'final-example-yield-check', topic:5,
            prompt:t`The steel bar shown is pulled with ${pull} kN. Its yield stress is ${strength} MPa. Does it reach first yield in this calculation?`,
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
            prompt:t`A column weighs ${selfWeight} kN and carries another ${liveLoad} kN. Its square base is ${width} cm on each side. What average pressure reaches the soil in kN/cm² and kPa?`,
            answer:t`q = ${total} kN ÷ (${width} cm × ${width} cm) ≈ ${inCm} kN/cm², or about ${n(pressure)} kPa.`,
            why:t('Include the column’s own weight. To compare with a soil limit in kPa, multiply kN/cm² by 10,000, or use square metres in the first place.'),
            front:drawing },
        { id:'final-example-bearing-check', topic:5,
            prompt:t`A total of ${total} kN bears on a ${width} cm square base. The soil’s allowable bearing pressure is ${capacity} kPa. Does the average-pressure check pass?`,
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
            prompt:t('Where does shear reach zero in this loaded segment? Find x and the change in moment from the start of the segment to that point.'),
            answer:t`d = ${n(segment.initial)} kN ÷ (${n(w)} kN/m) = ${n(run)} m. x = ${n(start)} m + ${n(run)} m = ${n(segment.zero)} m. ΔM = ½(${n(run)} m)(${n(segment.initial)} kN) = +${n(segment.area)} kN·m.`,
            why:t('The load lowers shear by the same amount each metre. Once shear reaches zero, the distance you travelled is the base of the positive triangle. Its area is how much moment increases.'),
            front:() => shearSegmentFigure(segment),
            back:() => shearSegmentFigure(segment, {base:true,crossing:true,area:true}) },
        { id:'final-example-section', topic:9,
            prompt:t`The two extreme bending moments are ${n(negative)} and +${n(positive)} kN·m. Using 250 MPa, find the required Sₓ in cm³ and choose the lightest section that passes.`,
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
            prompt:t('Take moments about A to find the vertical reaction Bᵧ. Take up as positive.'),
            answer:t`Bᵧ(${width} m) − (${push} kN)(${model.depth} m) − (${sideLoad} kN)(${width} m) = 0. Bᵧ ≈ +${n(model.forces.Bᵧ)} kN.`,
            why:t('The down arrow at E passes through A, so its moment arm is zero. The sideways arrow at E uses the full vertical height as its arm.'),
            front:diagram },
        { id:'final-example-truss-member', topic:8,
            prompt:t`At joint E, member ED makes an angle of about ${n(angle)}° with vertical. What is its signed force if tension is positive?`,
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
