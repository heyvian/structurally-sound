const quickDecisionTitle = t('Quick decisions');

function makeQuickDecisionCards(seed) {
    const pick = (stride, size) => Math.floor(seed / stride) % size;
    const amount = 5 + pick(1, 26);
    const compression = pick(3, 2) === 0;
    const assumeCompression = pick(59, 2) === 0;
    const arrowCompression = pick(5, 2) === 0;
    const otherSide = pick(7, 2) === 0;
    const member = otherSide ? 'BC' : 'AB';
    const signed = (compression === assumeCompression ? '+' : '−') + numberText(amount) + ' kN';
    const signGiven = assumeCompression ? t`Assume compression is positive. The calculated force in member ${member} is ${signed}.` :
        t`Assume tension is positive. The calculated force in member ${member} is ${signed}.`;
    const signedAnswer = compression ? t`Compression, ${numberText(amount)} kN.` : t`Tension, ${numberText(amount)} kN.`;
    const signWhy = compression === assumeCompression ? t('A plus sign keeps the arrow you drew. An assumed push stays a push, and an assumed pull stays a pull.') :
        t('A minus sign flips the arrow you drew. An assumed push becomes a pull, and an assumed pull becomes a push.');
    const fromHorizontal = pick(11, 2) === 0;
    const decideVertical = pick(13, 2) === 0;
    const startTop = pick(17, 2) === 0;
    const model = mixedFinalTruss(5+pick(19,4), 4+pick(23,4), 3+pick(29,3), 30+amount, amount, amount+4);
    const frontArrows = () => {
        const x = otherSide ? 306 : 154;
        const adjacent = otherSide ? -1 : 1;
        const direction = adjacent * (arrowCompression ? -1 : 1);
        return plate(t('One joint and the force exerted on it by a member'), `
            <path class="diagram-dash" d="M154 91H306"/>
            ${forceGlyph({x:arrowCompression ? x + adjacent * 55 : x,y:91,dx:direction,dy:0,length:51,name:member})}
            <circle class="truss-quiz-node" cx="${x}" cy="91" r="5"/>
            <text x="${x}" y="115" text-anchor="middle">${otherSide ? member[1] : member[0]}</text>`, 141);
    };
    const angleFigure = () => {
        const run = 75 + 9 * pick(31,5), rise = 46 + 8 * pick(41,4);
        const angle = Math.atan2(fromHorizontal ? rise : run, fromHorizontal ? run : rise) * 180 / Math.PI;
        const [ox,oy] = [126,118], hx=ox+run, hy=oy-rise;
        const length = Math.hypot(run, rise), r = 23;
        const arc = fromHorizontal ? `M${ox+r} ${oy}A${r} ${r} 0 0 0 ${ox+r*run/length} ${oy-r*rise/length}` :
            `M${hx} ${hy+r}A${r} ${r} 0 0 1 ${hx-r*run/length} ${hy+r*rise/length}`;
        const ax = fromHorizontal ? ox+32 : hx-9;
        const ay = fromHorizontal ? oy-7 : hy+24;
        return plate(t('A force arrow and its horizontal and vertical components'), `
            <path class="diagram-dash" d="M${ox} ${oy}H${hx}V${hy}"/>
            <path class="diagram-arrow" d="M${ox} ${oy}L${hx} ${hy}"/>
            <path class="section-measure section-link" d="${arc}"/>
            <text x="${ax}" y="${ay}" text-anchor="${fromHorizontal ? 'start' : 'end'}">θ = ${numberText(angle)}°</text>
            <text x="${(ox+hx)/2}" y="${oy+19}">Fₓ</text><text x="${hx+9}" y="${(oy+hy)/2}">Fᵧ</text>`, 150);
    };
    const adjacent = decideVertical !== fromHorizontal;
    const inspectJoint = startTop ? 'E' : 'A';
    const other = startTop ? 'D' : 'B';
    const pivot = otherSide ? 'B' : 'A';
    const otherPivot = otherSide ? 'A' : 'B';
    const beam = { L: 6 + pick(43,6), a: 0, b: 6 + pick(43,6),
        points: [{x:2,p:amount}], udls:[] };
    const concentrated = pick(47,2) === 0;
    const drawnLoad = concentrated ? beam : { ...beam, points:[], couples:[{x:2,m:(compression?-1:1)*amount}] };
    return [
        { id:'quick-start', topic:8, given:t('The support reactions are known.'),
            prompt:t`Which joint would you analyze first, ${inspectJoint} or ${other}? Explain your choice.`,
            answer:t`Start at ${inspectJoint}. It has two unknown member forces, which the two equilibrium equations can determine.`,
            why:t`You get one left–right equation and one up–down equation. ${other} has three unknowns, so it has to wait.`,
            front:() => trussQuizOverview(model, 'supports', Object.fromEntries(Object.entries(model.forces).slice(0,3))).markup },
        { id:'quick-sign', topic:8, given:signGiven, prompt:t('State whether the member is in tension or compression.'), answer:signedAnswer, why:signWhy },
        { id:'quick-arrows', topic:8, prompt:t`From the arrow shown, determine whether member ${member} is in tension or compression.`,
            answer:arrowCompression ? t('The member pushes on the joint, so it is in compression.') :
                t('The member pulls on the joint, so it is in tension.'),
            why:arrowCompression ? t('Follow the arrowhead. It points into the joint, like a hand pushing on it.') :
                t('Follow the arrowhead. It points away from the joint, like a rope pulling on it.'), front:frontArrows },
        { id:'quick-projection', topic:1, prompt:decideVertical ? t('For the angle θ shown, which ratio gives the vertical component Fᵧ, sine or cosine?') :
                t('For the angle θ shown, which ratio gives the horizontal component Fₓ, sine or cosine?'),
            answer:adjacent ? t('Multiply the force magnitude by cos θ.') : t('Multiply the force magnitude by sin θ.'),
            why:adjacent ? t('That component is the leg beside the marked angle. In SOH CAH TOA, cosine goes with adjacent.') :
                t('That component is the leg across from the marked angle. In SOH CAH TOA, sine goes with opposite.'),
            front:angleFigure },
        { id:'quick-pivot', topic:3, prompt:t`Choose a point to take moments about so the vertical reaction at ${pivot} drops out. Explain why.`,
            answer:t`Take moments about ${pivot}. Its vertical reaction acts through that point, so its moment arm is zero.`,
            why:t`Think of ${pivot} as a hinge. A push through that hinge cannot turn the beam about it. The reaction at ${otherPivot} is still far enough away to turn it.`,
            front:() => beamFigure(beam) },
        { id:'quick-jump', topic:4, prompt:t('Which diagram jumps at the load shown, shear force or bending moment?'),
            answer:concentrated ? t`Shear jumps down by ${numberText(amount)} kN. Moment stays continuous.` :
                t`Moment jumps by ${numberText(amount)} kN·m in magnitude. Shear stays continuous.`,
            why:concentrated ? t('The straight arrow adds a vertical force at one spot. That makes a step in shear.') :
                t('The curved arrow adds a turning effect at one spot. It adds no vertical force.'),
            front:() => beamFigure(drawnLoad) },
    ];
}

const quickDecisionIds = makeQuickDecisionCards(1).map(card => card.id);
