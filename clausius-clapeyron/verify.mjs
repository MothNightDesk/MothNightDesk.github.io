// Independent physics verification for Exhibit 178: Clausius–Clapeyron Phase Coexistence
const R_KJ = 8.314462618e-3;
const H2O = { Tt: 273.16, Pt: 0.00611657, Tc: 647.1, Pc: 220.64, dHvap: 40.65, dHsub: 51.06, meltSlope: -134.0 };
const CO2 = { Tt: 216.55, Pt: 5.18, Tc: 304.13, Pc: 73.77, dHvap: 16.7, dHsub: 25.2, meltSlope: +48.0 };

function pVapor(T, s) { return s.Pt * Math.exp(-(s.dHvap / R_KJ) * (1 / T - 1 / s.Tt)); }
function pSublim(T, s) { return s.Pt * Math.exp(-(s.dHsub / R_KJ) * (1 / T - 1 / s.Tt)); }
function tMelt(P, s) { return s.Tt + (P - s.Pt) / s.meltSlope; }

let pass = 0, total = 0;
function check(name, ok, detail) {
  total++;
  if (ok) pass++;
  console.log(`${ok ? 'PASS' : 'FAIL'} [${total}] ${name}: ${detail}`);
}

// 1. Triple-point continuity: pVapor(Tt) = pSublim(Tt) = Pt
check('Triple-point continuity P_vap(Tt)=P_sub(Tt)=Pt', Math.abs(pVapor(H2O.Tt, H2O) - H2O.Pt) < 1e-15 && Math.abs(pSublim(H2O.Tt, H2O) - H2O.Pt) < 1e-15, `Pt = ${H2O.Pt} bar`);

// 2. Differential Clausius-Clapeyron identity d(ln P)/dT = dH_vap / (R T^2)
const T0 = 373.15, h = 1e-4;
const dlnPdT_num = (Math.log(pVapor(T0 + h, H2O)) - Math.log(pVapor(T0 - h, H2O))) / (2 * h);
const dlnPdT_ana = H2O.dHvap / (R_KJ * T0 * T0);
check('Clausius–Clapeyron ODE d(lnP)/dT = ΔH/(RT²)', Math.abs(dlnPdT_num - dlnPdT_ana) / dlnPdT_ana < 1e-6, `num=${dlnPdT_num.toFixed(6)}, ana=${dlnPdT_ana.toFixed(6)}`);

// 3. Water normal boiling point (~1 bar near 373 K)
const pBoil = pVapor(373.15, H2O);
check('Water vapor pressure near 1 bar at 373.15 K', pBoil > 0.7 && pBoil < 1.3, `P_sat(373.15K) = ${pBoil.toFixed(3)} bar`);

// 4. Monotonic vapor pressure increase with T
check('Vapor pressure strictly increasing with T', pVapor(300, H2O) < pVapor(350, H2O) && pVapor(350, H2O) < pVapor(400, H2O), 'P(300)<P(350)<P(400)');

// 5. Sublimation enthalpy exceeds vaporization enthalpy (ΔH_sub = ΔH_fus + ΔH_vap > ΔH_vap)
check('Enthalpy cycle ΔH_sub > ΔH_vap', H2O.dHsub > H2O.dHvap && CO2.dHsub > CO2.dHvap, `H2O: ${H2O.dHsub} > ${H2O.dHvap} kJ/mol`);

// 6. Anomalous water melting slope vs normal CO2 melting slope
check('Water negative melting slope vs CO2 positive slope', tMelt(100, H2O) < H2O.Tt && tMelt(100, CO2) > CO2.Tt, `T_m(100bar): H2O=${tMelt(100, H2O).toFixed(2)}K, CO2=${tMelt(100, CO2).toFixed(2)}K`);

// 7. Linearized slope of ln(P) vs (1/T) equals exact -ΔH_vap / R
const T1 = 300, T2 = 420;
const slope = (Math.log(pVapor(T2, H2O)) - Math.log(pVapor(T1, H2O))) / (1 / T2 - 1 / T1);
const exactSlope = -H2O.dHvap / R_KJ;
check('Arrhenius–Clapeyron linearization slope = -ΔH/R', Math.abs(slope - exactSlope) < 1e-9, `slope=${slope.toFixed(2)} K`);

console.log(`\nSummary: ${pass}/${total} checks passed.`);
if (pass !== total) process.exit(1);
