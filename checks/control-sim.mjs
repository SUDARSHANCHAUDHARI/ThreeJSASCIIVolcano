// Control for sim-check.mjs: the same check on the page with the crater click broken, so it answers 'eruption' but
// never erupts. It must fail.
import { check, pageSim } from './sim-check.mjs';

const broken = pageSim().replace('return erupt(sim);', "return 'eruption';");
if (broken === pageSim()) throw new Error('control could not find the crater click to break');
check(broken);
console.log('control passed: sim-check cannot tell a crater click that never erupts');
