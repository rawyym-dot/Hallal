/* حلّال — الفيزياء والكيمياء: قوانين بالوحدات، وزن المعادلات، الكتلة المولية، الجدول الدوري */
(function (G) {
  'use strict';
  const math = G.math || require('mathjs');
  const C = G.Core || require('./core.js');
  const T = C.tex, N = C.numTex;
  try { math.createUnit('cal', { definition: '4.184 J', prefixes: 'short' }); } catch (e) { /* موجودة */ }

  /* ======================= الوحدات ======================= */
  const U = {
    length: ['m', 'cm', 'mm', 'km', 'um', 'nm'], time: ['s', 'min', 'h', 'ms'], mass: ['kg', 'g', 'mg', 'tonne'],
    speed: ['m/s', 'km/h', 'cm/s'], accel: ['m/s^2', 'cm/s^2'], force: ['N', 'kN', 'dyne'], energy: ['J', 'kJ', 'MJ', 'cal', 'kcal', 'eV', 'kWh'],
    power: ['W', 'kW', 'MW', 'hp'], pressure: ['Pa', 'kPa', 'atm', 'bar', 'mmHg', 'torr'], volume: ['m^3', 'L', 'mL', 'cm^3'],
    temp: ['K', 'degC'], charge: ['C', 'mC', 'uC', 'nC'], current: ['A', 'mA'], voltage: ['V', 'kV', 'mV'], resistance: ['ohm', 'kohm', 'Mohm'],
    capacitance: ['F', 'mF', 'uF', 'nF', 'pF'], freq: ['Hz', 'kHz', 'MHz', 'GHz'], density: ['kg/m^3', 'g/cm^3', 'g/mL'], area: ['m^2', 'cm^2', 'mm^2'],
    angle: ['deg', 'rad'], momentum: ['kg m/s'], molar: ['g/mol', 'kg/mol'], amount: ['mol', 'mmol'], conc: ['mol/L', 'mmol/L'],
    sheat: ['J/(kg K)', 'J/(g K)', 'cal/(g K)'], spring: ['N/m'], field: ['N/C', 'V/m'], magnetic: ['T', 'mT'], inductance: ['H', 'mH'], flux: ['Wb'],
    lheat: ['J/kg', 'kJ/kg'], torque: ['N m'], none: [''], gconst: ['J/(mol K)'], angvel: ['rad/s'], impulse: ['N s']
  };
  const SI = Object.fromEntries(Object.entries(U).map(([k, v]) => [k, v[0]]));
  const unitAr = { m: 'م', s: 'ث', kg: 'كجم', N: 'نيوتن', J: 'جول', W: 'وات', Pa: 'باسكال', K: 'كلفن', A: 'أمبير', V: 'فولت', ohm: 'أوم', C: 'كولوم', Hz: 'هرتز', mol: 'مول', F: 'فاراد', T: 'تسلا' };

  /* ======================= مكتبة القوانين ======================= */
  // vars: رمز → [الاسم، نوع الوحدة، {delta?, pos?}]
  const F = [];
  const add = (cat, id, name, eq, vars, tip) => F.push({ cat, id, name, eq, vars, tip });
  // الحركة
  add('الحركة', 'v_avg', 'السرعة المتوسطة', 'v = d / t', { v: ['السرعة', 'speed'], d: ['المسافة', 'length'], t: ['الزمن', 'time'] }, 'السرعة = المسافة ÷ الزمن. حوّل كل الوحدات لـ m و s الأول.');
  add('الحركة', 'kin1', 'المعادلة الأولى للحركة', 'v = u + a * t', { v: ['السرعة النهائية', 'speed'], u: ['السرعة الابتدائية', 'speed'], a: ['العجلة', 'accel'], t: ['الزمن', 'time'] }, 'لو الجسم بدأ من السكون يبقى u = 0. ولو بيبطّأ تبقى العجلة سالبة.');
  add('الحركة', 'kin2', 'المعادلة الثانية للحركة', 'd = u * t + 0.5 * a * t^2', { d: ['الإزاحة', 'length'], u: ['السرعة الابتدائية', 'speed'], t: ['الزمن', 'time', { pos: 1 }], a: ['العجلة', 'accel'] }, 'لو المجهول هو الزمن، هتطلع معادلة تربيعية. خد الحل الموجب.');
  add('الحركة', 'kin3', 'المعادلة الثالثة للحركة', 'v^2 = u^2 + 2 * a * d', { v: ['السرعة النهائية', 'speed', { pos: 1 }], u: ['السرعة الابتدائية', 'speed', { pos: 1 }], a: ['العجلة', 'accel'], d: ['الإزاحة', 'length'] }, 'استخدمها لما الزمن مش معروف ومش مطلوب.');
  add('الحركة', 'freefall', 'السقوط الحر (الارتفاع)', 'h = 0.5 * g * t^2', { h: ['الارتفاع', 'length'], g: ['عجلة الجاذبية (9.8)', 'accel', { def: 9.8 }], t: ['الزمن', 'time', { pos: 1 }] }, 'في السقوط الحر الجسم بيبدأ من السكون والعجلة = g ≈ 9.8 m/s².');
  add('الحركة', 'proj_range', 'مدى المقذوف', 'R = v^2 * sin(2 * th) / g', { R: ['المدى الأفقي', 'length'], v: ['السرعة الابتدائية', 'speed', { pos: 1 }], th: ['زاوية القذف', 'angle'], g: ['عجلة الجاذبية', 'accel', { def: 9.8 }] }, 'أقصى مدى بيحصل عند زاوية 45°.');
  add('الحركة', 'proj_h', 'أقصى ارتفاع للمقذوف', 'H = (v * sin(th))^2 / (2 * g)', { H: ['أقصى ارتفاع', 'length'], v: ['السرعة الابتدائية', 'speed', { pos: 1 }], th: ['زاوية القذف', 'angle'], g: ['عجلة الجاذبية', 'accel', { def: 9.8 }] }, 'المركبة الرأسية للسرعة = v·sin θ.');
  add('الحركة', 'circ_v', 'السرعة في الحركة الدائرية', 'v = 2 * pi * r / T', { v: ['السرعة الخطية', 'speed'], r: ['نصف القطر', 'length'], T: ['الزمن الدوري', 'time'] }, 'الزمن الدوري = زمن دورة كاملة.');
  add('الحركة', 'centri', 'العجلة المركزية', 'a = v^2 / r', { a: ['العجلة المركزية', 'accel'], v: ['السرعة', 'speed', { pos: 1 }], r: ['نصف القطر', 'length'] }, 'العجلة المركزية دايماً متجهة لمركز الدائرة.');
  // القوة
  add('القوى وقوانين نيوتن', 'newton2', 'قانون نيوتن التاني', 'F = m * a', { F: ['القوة المحصلة', 'force'], m: ['الكتلة', 'mass'], a: ['العجلة', 'accel'] }, 'القوة المحصلة = مجموع القوى بالاتجاه. لو ثابت السرعة يبقى المحصلة صفر.');
  add('القوى وقوانين نيوتن', 'weight', 'الوزن', 'W = m * g', { W: ['الوزن', 'force'], m: ['الكتلة', 'mass'], g: ['عجلة الجاذبية', 'accel', { def: 9.8 }] }, 'الوزن قوة بالنيوتن، والكتلة بالكيلوجرام. ما تخلطش بينهم.');
  add('القوى وقوانين نيوتن', 'friction', 'قوة الاحتكاك', 'f = mu * Fn', { f: ['قوة الاحتكاك', 'force'], mu: ['معامل الاحتكاك', 'none'], Fn: ['القوة العمودية', 'force'] }, 'على سطح أفقي القوة العمودية = الوزن (mg).');
  add('القوى وقوانين نيوتن', 'hooke', 'قانون هوك (الزنبرك)', 'F = k * x', { F: ['القوة', 'force'], k: ['ثابت الزنبرك', 'spring'], x: ['الاستطالة', 'length'] }, 'الاستطالة = الطول الجديد − الطول الأصلي.');
  add('القوى وقوانين نيوتن', 'centF', 'القوة المركزية', 'F = m * v^2 / r', { F: ['القوة المركزية', 'force'], m: ['الكتلة', 'mass'], v: ['السرعة', 'speed', { pos: 1 }], r: ['نصف القطر', 'length'] }, '');
  add('القوى وقوانين نيوتن', 'gravity', 'قانون الجذب العام', 'F = 6.674e-11 * m1 * m2 / r^2', { F: ['قوة الجذب', 'force'], m1: ['الكتلة الأولى', 'mass'], m2: ['الكتلة التانية', 'mass'], r: ['المسافة بين المركزين', 'length', { pos: 1 }] }, 'G = 6.674×10⁻¹¹ N·m²/kg². القوة بتقل مع مربع المسافة.');
  add('القوى وقوانين نيوتن', 'torque', 'العزم', 'tau = F * r * sin(th)', { tau: ['العزم', 'torque'], F: ['القوة', 'force'], r: ['ذراع القوة', 'length'], th: ['الزاوية', 'angle'] }, 'العزم أكبر ما يمكن لما القوة عمودية على الذراع (θ = 90°).');
  // الشغل والطاقة
  add('الشغل والطاقة', 'work', 'الشغل', 'W = F * d * cos(th)', { W: ['الشغل', 'energy'], F: ['القوة', 'force'], d: ['الإزاحة', 'length'], th: ['الزاوية بين القوة والإزاحة', 'angle', { def: 0 }] }, 'لو القوة في نفس اتجاه الحركة: θ = 0 و cos 0 = 1.');
  add('الشغل والطاقة', 'ke', 'طاقة الحركة', 'KE = 0.5 * m * v^2', { KE: ['طاقة الحركة', 'energy'], m: ['الكتلة', 'mass'], v: ['السرعة', 'speed', { pos: 1 }] }, 'لو السرعة اتضاعفت، طاقة الحركة بتتضرب في 4.');
  add('الشغل والطاقة', 'pe', 'طاقة الوضع', 'PE = m * g * h', { PE: ['طاقة الوضع', 'energy'], m: ['الكتلة', 'mass'], g: ['عجلة الجاذبية', 'accel', { def: 9.8 }], h: ['الارتفاع', 'length'] }, 'الارتفاع بيتقاس من المستوى المرجعي اللي تختاره.');
  add('الشغل والطاقة', 'spe', 'طاقة الزنبرك', 'E = 0.5 * k * x^2', { E: ['الطاقة المختزنة', 'energy'], k: ['ثابت الزنبرك', 'spring'], x: ['الاستطالة', 'length', { pos: 1 }] }, '');
  add('الشغل والطاقة', 'power', 'القدرة', 'P = W / t', { P: ['القدرة', 'power'], W: ['الشغل أو الطاقة', 'energy'], t: ['الزمن', 'time'] }, 'القدرة = معدل بذل الشغل. 1 حصان ≈ 746 وات.');
  add('الشغل والطاقة', 'powerv', 'القدرة والسرعة', 'P = F * v', { P: ['القدرة', 'power'], F: ['القوة', 'force'], v: ['السرعة', 'speed'] }, '');
  add('الشغل والطاقة', 'eff', 'الكفاءة', 'eta = Pout / Pin * 100', { eta: ['الكفاءة %', 'none'], Pout: ['القدرة الناتجة', 'power'], Pin: ['القدرة الداخلة', 'power'] }, 'الكفاءة عمرها ما تعدّي 100%.');
  // الزخم
  add('كمية الحركة', 'mom', 'كمية الحركة (الزخم)', 'p = m * v', { p: ['كمية الحركة', 'momentum'], m: ['الكتلة', 'mass'], v: ['السرعة', 'speed'] }, 'في التصادمات: مجموع كمية الحركة قبل = بعد.');
  add('كمية الحركة', 'impulse', 'الدفع', 'J = F * t', { J: ['الدفع', 'impulse'], F: ['القوة', 'force'], t: ['زمن التأثير', 'time'] }, 'الدفع = التغير في كمية الحركة.');
  add('كمية الحركة', 'collision', 'تصادم ملتحم', 'm1 * v1 + m2 * v2 = (m1 + m2) * vf', { m1: ['كتلة الجسم الأول', 'mass'], v1: ['سرعته', 'speed'], m2: ['كتلة الجسم التاني', 'mass'], v2: ['سرعته', 'speed'], vf: ['السرعة المشتركة بعد التصادم', 'speed'] }, 'الاتجاه مهم: خلي اتجاه سالب لو الجسم جاي من الناحية التانية.');
  // الموائع والضغط
  add('الضغط والموائع', 'pressure', 'الضغط', 'P = F / A', { P: ['الضغط', 'pressure'], F: ['القوة', 'force'], A: ['المساحة', 'area'] }, 'نفس القوة على مساحة أصغر = ضغط أكبر.');
  add('الضغط والموائع', 'density', 'الكثافة', 'rho = m / V', { rho: ['الكثافة', 'density'], m: ['الكتلة', 'mass'], V: ['الحجم', 'volume'] }, 'كثافة الماء = 1000 kg/m³ = 1 g/cm³.');
  add('الضغط والموائع', 'hydro', 'ضغط السائل', 'P = rho * g * h', { P: ['الضغط', 'pressure'], rho: ['كثافة السائل', 'density'], g: ['عجلة الجاذبية', 'accel', { def: 9.8 }], h: ['العمق', 'length'] }, 'الضغط الكلي = ضغط السائل + الضغط الجوي.');
  add('الضغط والموائع', 'buoy', 'قوة الطفو (أرشميدس)', 'Fb = rho * g * V', { Fb: ['قوة الطفو', 'force'], rho: ['كثافة السائل', 'density'], g: ['عجلة الجاذبية', 'accel', { def: 9.8 }], V: ['الحجم المغمور', 'volume'] }, 'قوة الطفو = وزن السائل المزاح.');
  add('الضغط والموائع', 'pascal', 'المكبس الهيدروليكي (باسكال)', 'F1 / A1 = F2 / A2', { F1: ['القوة الصغيرة', 'force'], A1: ['مساحة المكبس الصغير', 'area'], F2: ['القوة الكبيرة', 'force'], A2: ['مساحة المكبس الكبير', 'area'] }, '');
  add('الضغط والموائع', 'flow', 'معادلة الاستمرارية', 'A1 * v1 = A2 * v2', { A1: ['المساحة 1', 'area'], v1: ['السرعة 1', 'speed'], A2: ['المساحة 2', 'area'], v2: ['السرعة 2', 'speed'] }, 'الماسورة لما تضيق، السرعة بتزيد.');
  // الحرارة
  add('الحرارة', 'heat', 'كمية الحرارة', 'Q = m * c * dT', { Q: ['كمية الحرارة', 'energy'], m: ['الكتلة', 'mass'], c: ['الحرارة النوعية', 'sheat'], dT: ['التغير في درجة الحرارة', 'temp', { delta: 1 }] }, 'الحرارة النوعية للماء = 4186 J/(kg·K). ΔT بالسيليزيوس = ΔT بالكلفن.');
  add('الحرارة', 'latent', 'الحرارة الكامنة', 'Q = m * L', { Q: ['كمية الحرارة', 'energy'], m: ['الكتلة', 'mass'], L: ['الحرارة الكامنة', 'lheat'] }, 'أثناء الانصهار أو الغليان درجة الحرارة ثابتة.');
  add('الحرارة', 'expan', 'التمدد الطولي', 'dL = alpha * L0 * dT', { dL: ['الزيادة في الطول', 'length'], alpha: ['معامل التمدد (1/K)', 'none'], L0: ['الطول الأصلي', 'length'], dT: ['التغير في الحرارة', 'temp', { delta: 1 }] }, '');
  add('الحرارة', 'ctof', 'تحويل سيليزيوس ↔ فهرنهايت', 'Fh = 9 / 5 * Ce + 32', { Fh: ['فهرنهايت', 'none'], Ce: ['سيليزيوس', 'none'] }, 'K = °C + 273.15');
  // الغازات
  add('الغازات', 'ideal', 'قانون الغاز المثالي', 'P * V = n * R * T', { P: ['الضغط', 'pressure'], V: ['الحجم', 'volume'], n: ['عدد المولات', 'amount'], R: ['الثابت العام (8.314)', 'gconst', { def: 8.314 }], T: ['درجة الحرارة', 'temp'] }, 'درجة الحرارة لازم تبقى بالكلفن! الوحدات: Pa و m³ مع R = 8.314، أو atm و L مع R = 0.0821.');
  add('الغازات', 'boyle', 'قانون بويل (حرارة ثابتة)', 'P1 * V1 = P2 * V2', { P1: ['الضغط الأول', 'pressure'], V1: ['الحجم الأول', 'volume'], P2: ['الضغط التاني', 'pressure'], V2: ['الحجم التاني', 'volume'] }, 'الضغط والحجم علاقتهم عكسية.');
  add('الغازات', 'charles', 'قانون شارل (ضغط ثابت)', 'V1 / T1 = V2 / T2', { V1: ['الحجم الأول', 'volume'], T1: ['الحرارة الأولى', 'temp'], V2: ['الحجم التاني', 'volume'], T2: ['الحرارة التانية', 'temp'] }, 'لازم الحرارة بالكلفن.');
  add('الغازات', 'combined', 'القانون العام للغازات', 'P1 * V1 / T1 = P2 * V2 / T2', { P1: ['الضغط الأول', 'pressure'], V1: ['الحجم الأول', 'volume'], T1: ['الحرارة الأولى', 'temp'], P2: ['الضغط التاني', 'pressure'], V2: ['الحجم التاني', 'volume'], T2: ['الحرارة التانية', 'temp'] }, '');
  // الكهرباء
  add('الكهرباء', 'ohm', 'قانون أوم', 'V = I * R', { V: ['فرق الجهد', 'voltage'], I: ['شدة التيار', 'current'], R: ['المقاومة', 'resistance'] }, 'المثلث: V فوق، I و R تحت. غطّي المجهول وشوف الباقي.');
  add('الكهرباء', 'epower', 'القدرة الكهربية', 'P = V * I', { P: ['القدرة', 'power'], V: ['فرق الجهد', 'voltage'], I: ['التيار', 'current'] }, 'كمان P = I²R = V²/R.');
  add('الكهرباء', 'epower2', 'القدرة بدلالة المقاومة', 'P = I^2 * R', { P: ['القدرة', 'power'], I: ['التيار', 'current', { pos: 1 }], R: ['المقاومة', 'resistance'] }, '');
  add('الكهرباء', 'charge', 'الشحنة والتيار', 'Q = I * t', { Q: ['الشحنة', 'charge'], I: ['التيار', 'current'], t: ['الزمن', 'time'] }, 'التيار = كمية الشحنة المارة في الثانية.');
  add('الكهرباء', 'eenergy', 'الطاقة الكهربية', 'E = P * t', { E: ['الطاقة', 'energy'], P: ['القدرة', 'power'], t: ['الزمن', 'time'] }, 'فاتورة الكهربا بالـ kWh: القدرة بالكيلووات × الساعات.');
  add('الكهرباء', 'resist', 'المقاومة والمقاومية', 'R = rho * L / A', { R: ['المقاومة', 'resistance'], rho: ['المقاومة النوعية (Ω·m)', 'none'], L: ['طول السلك', 'length'], A: ['مساحة المقطع', 'area'] }, 'السلك الأطول مقاومته أكبر، والأتخن مقاومته أقل.');
  add('الكهرباء', 'coulomb', 'قانون كولوم', 'F = 8.988e9 * q1 * q2 / r^2', { F: ['القوة', 'force'], q1: ['الشحنة الأولى', 'charge'], q2: ['الشحنة التانية', 'charge'], r: ['المسافة', 'length', { pos: 1 }] }, 'k = 9×10⁹ N·m²/C². الشحنات المتشابهة بتتنافر.');
  add('الكهرباء', 'cap', 'المكثف', 'Q = Cap * V', { Q: ['الشحنة', 'charge'], Cap: ['السعة', 'capacitance'], V: ['فرق الجهد', 'voltage'] }, '');
  add('الكهرباء', 'series', 'مقاومتين على التوالي', 'Rt = R1 + R2', { Rt: ['المقاومة الكلية', 'resistance'], R1: ['المقاومة 1', 'resistance'], R2: ['المقاومة 2', 'resistance'] }, 'التوالي: نفس التيار، والجهود بتتجمع.');
  add('الكهرباء', 'parallel', 'مقاومتين على التوازي', '1 / Rt = 1 / R1 + 1 / R2', { Rt: ['المقاومة الكلية', 'resistance'], R1: ['المقاومة 1', 'resistance'], R2: ['المقاومة 2', 'resistance'] }, 'التوازي: نفس الجهد، والمقاومة الكلية أقل من أصغر واحدة.');
  add('الكهرباء', 'transformer', 'المحوّل', 'Vs / Vp = Ns / Np', { Vs: ['جهد الثانوي', 'voltage'], Vp: ['جهد الابتدائي', 'voltage'], Ns: ['لفات الثانوي', 'none'], Np: ['لفات الابتدائي', 'none'] }, 'محوّل رافع: Ns > Np.');
  add('الكهرباء', 'mforce', 'القوة على سلك في مجال مغناطيسي', 'F = B * I * L * sin(th)', { F: ['القوة', 'force'], B: ['كثافة الفيض', 'magnetic'], I: ['التيار', 'current'], L: ['طول السلك', 'length'], th: ['الزاوية', 'angle', { def: 90 }] }, 'قاعدة اليد اليسرى لفلمنج لتحديد الاتجاه.');
  // الموجات والضوء
  add('الموجات والضوء', 'wave', 'سرعة الموجة', 'v = f * lam', { v: ['سرعة الموجة', 'speed'], f: ['التردد', 'freq'], lam: ['الطول الموجي', 'length'] }, 'سرعة الضوء = 3×10⁸ m/s، وسرعة الصوت في الهوا ≈ 340 m/s.');
  add('الموجات والضوء', 'period', 'الزمن الدوري والتردد', 'T = 1 / f', { T: ['الزمن الدوري', 'time'], f: ['التردد', 'freq'] }, '');
  add('الموجات والضوء', 'pendulum', 'البندول البسيط', 'T = 2 * pi * sqrt(L / g)', { T: ['الزمن الدوري', 'time'], L: ['طول الخيط', 'length'], g: ['عجلة الجاذبية', 'accel', { def: 9.8 }] }, 'الزمن الدوري مش بيعتمد على الكتلة.');
  add('الموجات والضوء', 'snell', 'قانون سنل (الانكسار)', 'n1 * sin(th1) = n2 * sin(th2)', { n1: ['معامل انكسار الوسط 1', 'none'], th1: ['زاوية السقوط', 'angle'], n2: ['معامل انكسار الوسط 2', 'none'], th2: ['زاوية الانكسار', 'angle'] }, 'الضوء لما يدخل وسط أكثف بيقرب من العمود.');
  add('الموجات والضوء', 'lens', 'قانون العدسات', '1 / f = 1 / u + 1 / v', { f: ['البعد البؤري', 'length'], u: ['بعد الجسم', 'length'], v: ['بعد الصورة', 'length'] }, 'التكبير = v/u. لو v سالبة الصورة تقديرية.');
  add('الموجات والضوء', 'photon', 'طاقة الفوتون', 'E = 6.626e-34 * f', { E: ['الطاقة', 'energy'], f: ['التردد', 'freq'] }, 'h = 6.626×10⁻³⁴ J·s.');
  add('الموجات والضوء', 'massenergy', 'تكافؤ الكتلة والطاقة (أينشتاين)', 'E = m * (3e8)^2', { E: ['الطاقة', 'energy'], m: ['الكتلة', 'mass'] }, 'E = mc² حيث c = 3×10⁸ m/s.');
  // كيمياء (قوانين)
  add('كيمياء: المول والتركيز', 'moles', 'عدد المولات من الكتلة', 'n = m / M', { n: ['عدد المولات', 'amount'], m: ['الكتلة', 'mass'], M: ['الكتلة المولية', 'molar'] }, 'الكتلة المولية = مجموع الكتل الذرية (من الجدول الدوري).');
  add('كيمياء: المول والتركيز', 'avog', 'عدد الجسيمات (أفوجادرو)', 'Np = n * 6.022e23', { Np: ['عدد الجزيئات/الذرات', 'none'], n: ['عدد المولات', 'amount'] }, 'المول = 6.022×10²³ جسيم.');
  add('كيمياء: المول والتركيز', 'molar', 'التركيز المولاري', 'Cm = n / V', { Cm: ['التركيز (مولار)', 'conc'], n: ['عدد المولات', 'amount'], V: ['حجم المحلول', 'volume'] }, 'الحجم لازم باللتر: 250 mL = 0.25 L.');
  add('كيمياء: المول والتركيز', 'dilution', 'التخفيف', 'C1 * V1 = C2 * V2', { C1: ['التركيز الأول', 'conc'], V1: ['الحجم الأول', 'volume'], C2: ['التركيز التاني', 'conc'], V2: ['الحجم التاني', 'volume'] }, 'عدد المولات ثابت قبل وبعد التخفيف.');
  add('كيمياء: المول والتركيز', 'gasvol', 'حجم الغاز في الظروف القياسية', 'V = n * 22.4', { V: ['الحجم (لتر)', 'none'], n: ['عدد المولات', 'none'] }, 'المول من أي غاز في STP بيشغل 22.4 لتر.');
  add('كيمياء: الأحماض والقواعد', 'ph', 'الأس الهيدروجيني pH', 'pH = -log10(H)', { pH: ['pH', 'none'], H: ['تركيز أيون الهيدروجين [H⁺]', 'none'] }, 'pH < 7 حمضي، = 7 متعادل، > 7 قاعدي.');
  add('كيمياء: الأحماض والقواعد', 'poh', 'pH و pOH', 'pH + pOH = 14', { pH: ['pH', 'none'], pOH: ['pOH', 'none'] }, 'عند 25°C.');
  add('كيمياء: الأحماض والقواعد', 'kw', 'الحاصل الأيوني للماء', 'H * OH = 1e-14', { H: ['[H⁺]', 'none'], OH: ['[OH⁻]', 'none'] }, '');
  add('كيمياء: الأحماض والقواعد', 'yield', 'نسبة الناتج المئوية', 'Y = actual / theo * 100', { Y: ['نسبة الناتج %', 'none'], actual: ['الناتج الفعلي', 'mass'], theo: ['الناتج النظري', 'mass'] }, '');

  // الهندسة
  add('هندسة: الأشكال المستوية', 'g_circ_a', 'مساحة الدائرة', 'A = pi * r^2', { A: ['المساحة', 'area'], r: ['نصف القطر', 'length', { pos: 1 }] }, 'لو معاك القطر، نص القطر = القطر ÷ 2.');
  add('هندسة: الأشكال المستوية', 'g_circ_p', 'محيط الدائرة', 'P = 2 * pi * r', { P: ['المحيط', 'length'], r: ['نصف القطر', 'length'] }, '');
  add('هندسة: الأشكال المستوية', 'g_rect', 'مساحة المستطيل', 'A = L * W', { A: ['المساحة', 'area'], L: ['الطول', 'length'], W: ['العرض', 'length'] }, '');
  add('هندسة: الأشكال المستوية', 'g_rect_p', 'محيط المستطيل', 'P = 2 * (L + W)', { P: ['المحيط', 'length'], L: ['الطول', 'length'], W: ['العرض', 'length'] }, '');
  add('هندسة: الأشكال المستوية', 'g_tri', 'مساحة المثلث', 'A = 0.5 * b * h', { A: ['المساحة', 'area'], b: ['القاعدة', 'length'], h: ['الارتفاع', 'length'] }, 'الارتفاع لازم يكون عمودي على القاعدة.');
  add('هندسة: الأشكال المستوية', 'g_tri2', 'مساحة المثلث بضلعين وزاوية', 'A = 0.5 * a * b * sin(th)', { A: ['المساحة', 'area'], a: ['الضلع الأول', 'length'], b: ['الضلع التاني', 'length'], th: ['الزاوية المحصورة بينهم', 'angle'] }, '');
  add('هندسة: الأشكال المستوية', 'g_trap', 'مساحة شبه المنحرف', 'A = 0.5 * (a + b) * h', { A: ['المساحة', 'area'], a: ['القاعدة الكبيرة', 'length'], b: ['القاعدة الصغيرة', 'length'], h: ['الارتفاع', 'length'] }, '');
  add('هندسة: الأشكال المستوية', 'g_rhombus', 'مساحة المعين', 'A = 0.5 * d1 * d2', { A: ['المساحة', 'area'], d1: ['القطر الأول', 'length'], d2: ['القطر التاني', 'length'] }, '');
  add('هندسة: الأشكال المستوية', 'g_sector', 'مساحة القطاع الدائري', 'A = th / 360 * pi * r^2 * 180 / 180', { A: ['المساحة', 'area'], th: ['زاوية القطاع (بالدرجات)', 'none'], r: ['نصف القطر', 'length', { pos: 1 }] }, 'طول القوس = (θ/360) × 2πr.');
  add('هندسة: المثلثات', 'g_pyth', 'نظرية فيثاغورس', 'c^2 = a^2 + b^2', { c: ['الوتر', 'length', { pos: 1 }], a: ['الضلع الأول', 'length', { pos: 1 }], b: ['الضلع التاني', 'length', { pos: 1 }] }, 'الوتر هو أطول ضلع وبيقابل الزاوية القائمة. ثلاثيات مشهورة: 3،4،5 و 5،12،13.');
  add('هندسة: المثلثات', 'g_cos', 'قانون جيب التمام', 'c^2 = a^2 + b^2 - 2 * a * b * cos(th)', { c: ['الضلع المقابل للزاوية', 'length', { pos: 1 }], a: ['الضلع الأول', 'length', { pos: 1 }], b: ['الضلع التاني', 'length', { pos: 1 }], th: ['الزاوية المحصورة', 'angle'] }, 'استخدمه لما يكون معاك ضلعين والزاوية اللي بينهم، أو التلات أضلاع.');
  add('هندسة: المثلثات', 'g_sin', 'قانون الجيوب', 'a / sin(A1) = b / sin(B1)', { a: ['الضلع a', 'length'], A1: ['الزاوية المقابلة لـ a', 'angle'], b: ['الضلع b', 'length'], B1: ['الزاوية المقابلة لـ b', 'angle'] }, 'كل ضلع على جيب الزاوية المقابلة ليه = نفس النسبة.');
  add('هندسة: المجسمات', 'g_cube', 'حجم متوازي المستطيلات', 'V = L * W * h', { V: ['الحجم', 'volume'], L: ['الطول', 'length'], W: ['العرض', 'length'], h: ['الارتفاع', 'length'] }, 'المكعب: كل الأبعاد متساوية فالحجم = ل³.');
  add('هندسة: المجسمات', 'g_cyl', 'حجم الأسطوانة', 'V = pi * r^2 * h', { V: ['الحجم', 'volume'], r: ['نصف القطر', 'length', { pos: 1 }], h: ['الارتفاع', 'length'] }, '');
  add('هندسة: المجسمات', 'g_cyl_s', 'المساحة الكلية للأسطوانة', 'A = 2 * pi * r * (r + h)', { A: ['المساحة الكلية', 'area'], r: ['نصف القطر', 'length', { pos: 1 }], h: ['الارتفاع', 'length'] }, 'المساحة الجانبية = 2πrh.');
  add('هندسة: المجسمات', 'g_sph', 'حجم الكرة', 'V = 4 / 3 * pi * r^3', { V: ['الحجم', 'volume'], r: ['نصف القطر', 'length'] }, '');
  add('هندسة: المجسمات', 'g_sph_s', 'مساحة سطح الكرة', 'A = 4 * pi * r^2', { A: ['المساحة', 'area'], r: ['نصف القطر', 'length', { pos: 1 }] }, '');
  add('هندسة: المجسمات', 'g_cone', 'حجم المخروط', 'V = 1 / 3 * pi * r^2 * h', { V: ['الحجم', 'volume'], r: ['نصف القطر', 'length', { pos: 1 }], h: ['الارتفاع', 'length'] }, 'حجم المخروط = تلت حجم الأسطوانة اللي ليها نفس القاعدة والارتفاع.');
  add('هندسة: المجسمات', 'g_pyr', 'حجم الهرم', 'V = 1 / 3 * Ab * h', { V: ['الحجم', 'volume'], Ab: ['مساحة القاعدة', 'area'], h: ['الارتفاع', 'length'] }, '');

  const Phys = { formulas: F, units: U, SI, unitAr };
  Phys.cats = [...new Set(F.map(f => f.cat))];
  Phys.get = (id) => F.find(f => f.id === id);
  const VTEX = { A1: '\\hat{A}', B1: '\\hat{B}', Ab: 'A_b', lam: '\\lambda', rho: '\\rho', mu: '\\mu', th: '\\theta', th1: '\\theta_1', th2: '\\theta_2', tau: '\\tau', eta: '\\eta', alpha: '\\alpha', dT: '\\Delta T', dL: '\\Delta L', Cap: 'C', Ce: '°C', Fh: '°F', Np: 'N', Cm: 'C', KE: 'KE', PE: 'PE' };
  const vt = (s) => VTEX[s] || s.replace(/^([A-Za-z]+)(\d)$/, '$1_$2');
  Phys.vt = vt;
  const texEq = (s) => s.split('=').map(x => T(math.parse(x))).join(' = ').replace(/\\mathrm\{([A-Za-z]+\d?)\}|\b(lam|rho|mu|th1|th2|th|tau|eta|alpha|dT|dL|Cap|Ce|Fh|Np|Cm)\b/g, (m0, a, b) => vt(a || b));
  Phys.texEq = (s) => texEq(s).replace(/([A-Za-z])(\d)(?![\d}])/g, '$1_$2');

  const unitTex = (u) => u ? '\\text{' + u.replace(/\^2/g, '²').replace(/\^3/g, '³').replace(/ohm/g, 'Ω').replace(/deg/g, '°').replace(/^u/, 'µ') + '}' : '';
  Phys.unitTex = unitTex;

  /** عزل المجهول: يرجّع نص التعبير أو null */
  function isolate(eq, u) {
    const [l, r] = eq.split('=');
    const E = math.parse('(' + l + ')-(' + r + ')');
    const tries = [
      { sub: (n) => n, back: (s) => s, k: 1 },
      { sub: (n) => n.transform(q => q.isSymbolNode && q.name === u ? math.parse('(1/W)') : q), back: (s) => '1/(' + s + ')', k: -1, rawW: true },
      { pow: 2, back: (s) => 'sqrt(' + s + ')', k: 2 },
      { pow: 3, back: (s) => 'cbrt(' + s + ')', k: 3 }
    ];
    for (const t of tries) {
      let X;
      if (t.pow) {
        let bad = false;
        X = E.transform(q => {
          if (q.isOperatorNode && q.op === '^' && q.args[0].isSymbolNode && q.args[0].name === u && q.args[1].isConstantNode && q.args[1].value === t.pow) return new math.SymbolNode('W');
          return q;
        });
        X.traverse(q => { if (q.isSymbolNode && q.name === u) bad = true; });
        if (bad) continue;
      } else if (t.rawW) X = t.sub(E);
      else X = E.transform(q => q.isSymbolNode && q.name === u ? new math.SymbolNode('W') : q);
      let has = false; X.traverse(q => { if (q.isSymbolNode && q.name === 'W') has = true; });
      if (!has) continue;
      try {
        let Xs = t.rawW ? math.simplify(X) : X;
        // لو W في المقام: نضرب
        const d = math.simplify(math.derivative(Xs, 'W'));
        let dHas = false; d.traverse(q => { if (q.isSymbolNode && q.name === 'W') dHas = true; });
        if (dHas) {
          // نجرّب نضرب في W (حالة W في المقام)
          const X2 = math.simplify(math.parse('(' + Xs.toString() + ')*W'));
          const d2 = math.simplify(math.derivative(X2, 'W'));
          let h2 = false; d2.traverse(q => { if (q.isSymbolNode && q.name === 'W') h2 = true; });
          if (h2) continue;
          Xs = X2;
        }
        const dd = math.simplify(math.derivative(Xs, 'W'));
        const rest = math.simplify(Xs.transform(q => q.isSymbolNode && q.name === 'W' ? new math.ConstantNode(0) : q));
        const sol = C.simplify('-(' + rest.toString() + ')/(' + dd.toString() + ')');
        return { expr: t.back(sol.toString()), k: t.k, W: sol.toString() };
      } catch (e) { continue; }
    }
    return null;
  }
  Phys.isolate = isolate;

  /** حل قانون: values = {sym: {v: number, unit: string}} */
  Phys.solve = function (id, unknown, values) {
    const f = Phys.get(id);
    if (!f) return { ok: false, error: 'القانون مش موجود' };
    const steps = [];
    const scope = {};
    const given = [];
    for (const [s, spec] of Object.entries(f.vars)) {
      if (s === unknown) continue;
      const val = values[s];
      if (!val || val.v === '' || val.v == null || !isFinite(Number(val.v))) {
        if (spec[2] && spec[2].def != null) { scope[s] = spec[2].def; given.push([s, spec, spec[2].def, SI[spec[1]], spec[2].def]); continue; }
        return { ok: false, error: 'ناقص قيمة: ' + spec[0] };
      }
      const num = Number(val.v), unit = val.unit || SI[spec[1]];
      let si = num;
      if (spec[1] === 'angle') si = unit === 'rad' ? num : num * Math.PI / 180;
      else if (spec[1] !== 'none' && unit && unit !== SI[spec[1]]) {
        if (spec[1] === 'temp' && spec[2] && spec[2].delta) si = num; // فرق درجات: °C = K
        else si = math.unit(num, unit).toNumber(SI[spec[1]]);
      }
      scope[s] = si;
      given.push([s, spec, num, unit, si]);
    }
    const uspec = f.vars[unknown];
    // المعطيات
    steps.push({ t: 'المعطيات:', table: { head: ['الكمية', 'الرمز', 'القيمة', 'بوحدات SI'], rows: given.map(([s, spec, num, unit, si]) => [spec[0], s, C.numStr(num) + ' ' + (unit || ''), spec[1] === 'angle' ? C.numStr(num) + (unit === 'rad' ? ' rad' : '°') : fmtSci(si) + ' ' + (SI[spec[1]] || '')]) } });
    const conv = given.filter(([s, spec, num, unit, si]) => spec[1] !== 'angle' && unit && unit !== SI[spec[1]] && spec[1] !== 'none');
    if (conv.length) steps.push({ t: 'حوّلنا الوحدات لوحدات SI الأساسية قبل التعويض (' + conv.map(c => c[3] + ' → ' + SI[c[1][1]]).join('، ') + ').', m: '' });
    steps.push({ t: 'المطلوب: ' + uspec[0] + ' (' + unknown + ')', m: '' });
    steps.push({ t: 'القانون:', m: Phys.texEq(f.eq) });
    // عزل
    let value = null;
    const iso = isolate(f.eq, unknown);
    if (iso) {
      if (!new RegExp('^\\s*' + unknown + '\\s*=').test(f.eq)) steps.push({ t: 'نعيد ترتيب القانون عشان نطلّع ' + unknown + ' لوحده:', m: vt(unknown) + ' = ' + Phys.texEq(iso.expr) });
      const subTex = T(math.parse(iso.expr).transform(q => q.isSymbolNode && q.name in scope ? math.parse('(' + fmtNum(scope[q.name]) + ')') : q)).replace(/\\mathrm\{([^}]*)\}/g, '$1');
      steps.push({ t: 'نعوّض بالقيم:', m: vt(unknown) + ' = ' + subTex });
      try {
        const sc = Object.assign({}, scope);
        value = math.evaluate(iso.expr, sc);
        if (value && typeof value === 'object' && 're' in value) value = Math.abs(value.im) < 1e-12 ? value.re : NaN;
      } catch (e) { value = NaN; }
    }
    if (!iso || !isFinite(value)) {
      // حل عددي
      const [l, r] = f.eq.split('=');
      const E = math.parse('(' + l + ')-(' + r + ')').compile();
      const fx = (x) => { try { return E.evaluate(Object.assign({}, scope, { [unknown]: x })); } catch (e) { return NaN; } };
      const NR = G.HallalAlg.numericRoots;
      let roots;
      if (uspec[1] === 'angle') roots = NR(fx, 0, Math.PI / 2 + 1e-9).concat(NR(fx, Math.PI / 2 + 1e-6, Math.PI));
      else {
        roots = NR(fx, -50, 50);
        if (!roots.length) roots = NR(fx, -1e4, 1e4);
        if (!roots.length) roots = NR(t => fx(Math.pow(10, t)), -25, 25).map(t => Math.pow(10, t));
        if (!roots.length) roots = NR(t => fx(-Math.pow(10, t)), -25, 25).map(t => -Math.pow(10, t));
      }
      roots = roots.slice(0, 4);
      const pos = uspec[2] && uspec[2].pos ? roots.filter(x => x > 0) : roots;
      value = (pos.length ? pos : roots)[0];
      steps.push({ t: 'نعوّض بالقيم ونحل المعادلة الناتجة في ' + unknown + (uspec[2] && uspec[2].pos ? ' (وناخد القيمة الموجبة بس)' : '') + ':', m: roots.length ? roots.map(x => vt(unknown) + ' \\approx ' + fmtSci(x)).join(',\\ ') : '\\text{مالقيناش حل}' });
    }
    if (value == null || !isFinite(value)) return { ok: false, error: 'القيم دي مالهاش حل منطقي، راجعها (مثلاً جذر لعدد سالب).' };
    let shown = value, unit = SI[uspec[1]];
    if (uspec[1] === 'angle') { shown = value * 180 / Math.PI; unit = 'deg'; }
    steps.push({ t: 'الناتج:', m: vt(unknown) + ' = ' + fmtSciTex(shown) + '\\ ' + unitTex(unit) });
    const answer = [vt(unknown) + ' = ' + fmtSciTex(shown) + '\\ ' + unitTex(unit)];
    // نعرض الناتج كمان بنفس وحدات المعطيات (سم مثلاً)
    if (uspec[1] !== 'angle' && uspec[1] !== 'none') {
      let pref = (given.find(g => g[1][1] === uspec[1] && g[3] && g[3] !== SI[uspec[1]]) || [])[3];
      if (!pref) { const lu = (given.find(g => g[1][1] === 'length' && g[3] && g[3] !== 'm') || [])[3]; if (lu) pref = uspec[1] === 'length' ? lu : uspec[1] === 'area' ? lu + '^2' : uspec[1] === 'volume' ? lu + '^3' : null; }
      if (pref) { try { const pv = math.unit(value, SI[uspec[1]]).toNumber(pref); answer.unshift(vt(unknown) + ' = ' + fmtSciTex(pv) + '\\ ' + unitTex(pref)); steps.push({ t: 'وبنفس وحدات المعطيات:', m: vt(unknown) + ' = ' + fmtSciTex(pv) + '\\ ' + unitTex(pref) }); } catch (e) { /* */ } }
    }
    // تحويلات مفيدة
    const alts = (U[uspec[1]] || []).slice(1, 4).filter(Boolean);
    const altRows = [];
    if (uspec[1] !== 'angle' && uspec[1] !== 'none') for (const a of alts) { try { altRows.push([a, fmtSci(math.unit(value, SI[uspec[1]]).toNumber(a))]); } catch (e) { /* */ } }
    const methods = [{ name: 'بالقانون خطوة بخطوة', steps }];
    if (altRows.length) methods.push({ name: 'بوحدات تانية', steps: [{ t: 'نفس الناتج بوحدات مختلفة:', table: { head: ['الوحدة', 'القيمة'], rows: altRows } }] });
    // تحقق
    try {
      const [l, r] = f.eq.split('=');
      const sc = Object.assign({}, scope, { [unknown]: value });
      const lv = math.evaluate(l, sc), rv = math.evaluate(r, sc);
      methods.push({ name: 'التحقق', steps: [{ t: 'نعوّض بالناتج في القانون الأصلي ونتأكد إن الطرفين متساويين:', m: fmtSciTex(lv) + ' \\approx ' + fmtSciTex(rv) + '\\ \\checkmark' }] });
    } catch (e) { /* */ }
    const geo = f.cat.startsWith('هندسة');
    return { ok: true, kind: 'physics', kindAr: f.cat.startsWith('كيمياء') ? 'كيمياء' : geo ? f.cat.replace(':', ' —') : 'فيزياء — ' + f.cat, subject: f.cat.startsWith('كيمياء') ? 'chem' : geo ? 'math' : 'physics',
      title: f.name, inputTex: Phys.texEq(f.eq), answer, methods,
      tips: [f.tip, 'اكتب المعطيات والمطلوب الأول، وحوّل كل الوحدات لـ SI قبل ما تعوّض.', 'راجع الوحدة النهائية: لو طلعت غريبة يبقى في غلطة في التعويض.', 'قدّر الناتج بعقلك: هل منطقي إن سرعة عربية تطلع 5000 m/s؟'].filter(Boolean),
      similar: [], formulaId: id };
  };

  function fmtNum(x) { if (!isFinite(x)) return String(x); const a = Math.abs(x); if (a !== 0 && (a >= 1e6 || a < 1e-3)) return x.toExponential(3).replace('e', '*10^').replace('+', ''); return String(C.round(x, 6)); }
  function fmtSci(x) { if (!isFinite(x)) return String(x); const a = Math.abs(x); if (a !== 0 && (a >= 1e6 || a < 1e-3)) return x.toExponential(3).replace('e+', '×10^').replace('e-', '×10^-'); return String(C.round(x, Math.max(C.settings.decimals, 2))); }
  function fmtSciTex(x) { if (!isFinite(x)) return '\\text{?}'; const a = Math.abs(x); if (a !== 0 && (a >= 1e6 || a < 1e-3)) { const [m, e] = x.toExponential(3).split('e'); return C.round(Number(m), 3) + ' \\times 10^{' + Number(e) + '}'; } return String(C.round(x, Math.max(C.settings.decimals, 2))); }
  Phys.fmtSci = fmtSci; Phys.fmtSciTex = fmtSciTex;

  Phys.constants = [
    ['سرعة الضوء', 'c', '3.00 × 10⁸', 'm/s'], ['ثابت الجذب العام', 'G', '6.674 × 10⁻¹¹', 'N·m²/kg²'], ['عجلة الجاذبية الأرضية', 'g', '9.8', 'm/s²'],
    ['ثابت بلانك', 'h', '6.626 × 10⁻³⁴', 'J·s'], ['شحنة الإلكترون', 'e', '1.602 × 10⁻¹⁹', 'C'], ['كتلة الإلكترون', 'mₑ', '9.109 × 10⁻³¹', 'kg'],
    ['كتلة البروتون', 'mₚ', '1.673 × 10⁻²⁷', 'kg'], ['ثابت كولوم', 'k', '8.988 × 10⁹', 'N·m²/C²'], ['عدد أفوجادرو', 'Nₐ', '6.022 × 10²³', 'mol⁻¹'],
    ['الثابت العام للغازات', 'R', '8.314', 'J/(mol·K)'], ['ثابت بولتزمان', 'k_B', '1.381 × 10⁻²³', 'J/K'], ['الضغط الجوي المعياري', 'atm', '101325', 'Pa'],
    ['النفاذية المغناطيسية للفراغ', 'μ₀', '4π × 10⁻⁷', 'T·m/A'], ['سماحية الفراغ', 'ε₀', '8.854 × 10⁻¹²', 'F/m'], ['الحرارة النوعية للماء', 'c', '4186', 'J/(kg·K)'],
    ['كثافة الماء', 'ρ', '1000', 'kg/m³'], ['سرعة الصوت في الهواء', 'v', '343', 'm/s'], ['الحجم المولاري (STP)', 'Vₘ', '22.4', 'L/mol']
  ];

  /* ======================= الكيمياء ======================= */
  const RAW = 'H|هيدروجين|1.008|n,He|هيليوم|4.0026|g,Li|ليثيوم|6.94|a,Be|بيريليوم|9.0122|e,B|بورون|10.81|m,C|كربون|12.011|n,N|نيتروجين|14.007|n,O|أكسجين|15.999|n,F|فلور|18.998|h,Ne|نيون|20.180|g,' +
    'Na|صوديوم|22.990|a,Mg|ماغنسيوم|24.305|e,Al|ألومنيوم|26.982|p,Si|سيليكون|28.085|m,P|فوسفور|30.974|n,S|كبريت|32.06|n,Cl|كلور|35.45|h,Ar|أرجون|39.948|g,K|بوتاسيوم|39.098|a,Ca|كالسيوم|40.078|e,' +
    'Sc|سكانديوم|44.956|t,Ti|تيتانيوم|47.867|t,V|فاناديوم|50.942|t,Cr|كروم|51.996|t,Mn|منجنيز|54.938|t,Fe|حديد|55.845|t,Co|كوبلت|58.933|t,Ni|نيكل|58.693|t,Cu|نحاس|63.546|t,Zn|خارصين|65.38|t,' +
    'Ga|جاليوم|69.723|p,Ge|جرمانيوم|72.630|m,As|زرنيخ|74.922|m,Se|سيلينيوم|78.971|n,Br|بروم|79.904|h,Kr|كريبتون|83.798|g,Rb|روبيديوم|85.468|a,Sr|سترونشيوم|87.62|e,Y|إيتريوم|88.906|t,Zr|زركونيوم|91.224|t,' +
    'Nb|نيوبيوم|92.906|t,Mo|موليبدنوم|95.95|t,Tc|تكنيشيوم|98|t,Ru|روثينيوم|101.07|t,Rh|روديوم|102.91|t,Pd|بلاديوم|106.42|t,Ag|فضة|107.87|t,Cd|كادميوم|112.41|t,In|إنديوم|114.82|p,Sn|قصدير|118.71|p,' +
    'Sb|أنتيمون|121.76|m,Te|تيلوريوم|127.60|m,I|يود|126.90|h,Xe|زينون|131.29|g,Cs|سيزيوم|132.91|a,Ba|باريوم|137.33|e,La|لانثانوم|138.91|l,Ce|سيريوم|140.12|l,Pr|براسيوديميوم|140.91|l,Nd|نيوديميوم|144.24|l,' +
    'Pm|بروميثيوم|145|l,Sm|ساماريوم|150.36|l,Eu|يوروبيوم|151.96|l,Gd|جادولينيوم|157.25|l,Tb|تيربيوم|158.93|l,Dy|ديسبروسيوم|162.50|l,Ho|هولميوم|164.93|l,Er|إربيوم|167.26|l,Tm|ثوليوم|168.93|l,Yb|إيتربيوم|173.05|l,' +
    'Lu|لوتيشيوم|174.97|l,Hf|هافنيوم|178.49|t,Ta|تانتالوم|180.95|t,W|تنجستن|183.84|t,Re|رينيوم|186.21|t,Os|أوزميوم|190.23|t,Ir|إريديوم|192.22|t,Pt|بلاتين|195.08|t,Au|ذهب|196.97|t,Hg|زئبق|200.59|t,' +
    'Tl|ثاليوم|204.38|p,Pb|رصاص|207.2|p,Bi|بزموت|208.98|p,Po|بولونيوم|209|p,At|أستاتين|210|h,Rn|رادون|222|g,Fr|فرانسيوم|223|a,Ra|راديوم|226|e,Ac|أكتينيوم|227|c,Th|ثوريوم|232.04|c,' +
    'Pa|بروتكتينيوم|231.04|c,U|يورانيوم|238.03|c,Np|نبتونيوم|237|c,Pu|بلوتونيوم|244|c,Am|أمريسيوم|243|c,Cm|كوريوم|247|c,Bk|بركيليوم|247|c,Cf|كاليفورنيوم|251|c,Es|أينشتاينيوم|252|c,Fm|فيرميوم|257|c,' +
    'Md|مندليفيوم|258|c,No|نوبليوم|259|c,Lr|لورنسيوم|266|c,Rf|رذرفورديوم|267|t,Db|دوبنيوم|268|t,Sg|سيبورجيوم|269|t,Bh|بوريوم|270|t,Hs|هاسيوم|277|t,Mt|مايتنريوم|278|u,Ds|دارمشتاتيوم|281|u,' +
    'Rg|رونتجينيوم|282|u,Cn|كوبرنيسيوم|285|u,Nh|نيهونيوم|286|u,Fl|فليروفيوم|289|u,Mc|موسكوفيوم|290|u,Lv|ليفرموريوم|293|u,Ts|تينيسين|294|u,Og|أوغانيسون|294|u';
  const CAT = { n: 'لا فلز', g: 'غاز نبيل', a: 'فلز قلوي', e: 'فلز قلوي أرضي', m: 'شبه فلز', h: 'هالوجين', p: 'فلز بعد انتقالي', t: 'فلز انتقالي', l: 'لانثانيدات', c: 'أكتينيدات', u: 'غير معروف' };
  const EN = { H: 2.2, Li: 0.98, Be: 1.57, B: 2.04, C: 2.55, N: 3.04, O: 3.44, F: 3.98, Na: 0.93, Mg: 1.31, Al: 1.61, Si: 1.9, P: 2.19, S: 2.58, Cl: 3.16, K: 0.82, Ca: 1, Fe: 1.83, Cu: 1.9, Zn: 1.65, Br: 2.96, I: 2.66, Ag: 1.93, Au: 2.54, Pb: 2.33, Mn: 1.55, Cr: 1.66, Ni: 1.91, Co: 1.88, Ba: 0.89, Sn: 1.96, Hg: 2 };
  const ELEMENTS = RAW.split(',').map((r, i) => { const [sym, ar, mass, c] = r.split('|'); return { z: i + 1, sym, ar, mass: Number(mass), cat: c, catAr: CAT[c], en: EN[sym] }; });
  const BY = Object.fromEntries(ELEMENTS.map(e => [e.sym, e]));
  // المكان في الجدول
  ELEMENTS.forEach(e => {
    const z = e.z;
    const P = [[1, 2], [3, 10], [11, 18], [19, 36], [37, 54], [55, 86], [87, 118]];
    const pi = P.findIndex(([a, b]) => z >= a && z <= b); e.period = pi + 1;
    const start = P[pi][0];
    if (pi === 0) e.group = z === 1 ? 1 : 18;
    else if (pi <= 2) { const k = z - start; e.group = k < 2 ? k + 1 : k + 11; }
    else if (pi <= 4) e.group = z - start + 1;
    else {
      const k = z - start;
      if (k < 2) e.group = k + 1;
      else if (k <= 16) { e.group = null; e.f = k - 2; } // لانثانيدات/أكتينيدات (La..Lu أو Ac..Lr)
      else e.group = k - 14 + 1;
    }
  });
  // التوزيع الإلكتروني
  const ORDER = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p', '7s', '5f', '6d', '7p'];
  const CAPA = { s: 2, p: 6, d: 10, f: 14 };
  const EXC = { Cr: '[Ar] 3d⁵ 4s¹', Cu: '[Ar] 3d¹⁰ 4s¹', Mo: '[Kr] 4d⁵ 5s¹', Ag: '[Kr] 4d¹⁰ 5s¹', Au: '[Xe] 4f¹⁴ 5d¹⁰ 6s¹', Pd: '[Kr] 4d¹⁰', Pt: '[Xe] 4f¹⁴ 5d⁹ 6s¹', Nb: '[Kr] 4d⁴ 5s¹', La: '[Xe] 5d¹ 6s²', Ce: '[Xe] 4f¹ 5d¹ 6s²', Gd: '[Xe] 4f⁷ 5d¹ 6s²', Ac: '[Rn] 6d¹ 7s²', Th: '[Rn] 6d² 7s²', Ru: '[Kr] 4d⁷ 5s¹', Rh: '[Kr] 4d⁸ 5s¹' };
  const sup = (n) => String(n).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('');
  function config(z) {
    let left = z; const out = [];
    for (const o of ORDER) { if (!left) break; const k = Math.min(CAPA[o[1]], left); out.push(o + sup(k)); left -= k; }
    return out.join(' ');
  }
  ELEMENTS.forEach(e => {
    e.config = config(e.z);
    const noble = [[2, 'He'], [10, 'Ne'], [18, 'Ar'], [36, 'Kr'], [54, 'Xe'], [86, 'Rn']].filter(([n]) => n < e.z).pop();
    if (EXC[e.sym]) e.short = EXC[e.sym];
    else if (noble) { const full = config(noble[0]).split(' ').length; e.short = '[' + noble[1] + '] ' + e.config.split(' ').slice(full).join(' '); }
    else e.short = e.config;
    const last = e.config.split(' ');
    const outer = Math.max(...last.map(s => Number(s[0])));
    e.valence = last.filter(s => Number(s[0]) === outer && /[sp]/.test(s[1])).reduce((a, s) => a + Number(s.slice(2).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join('')), 0);
  });

  const Chem = { elements: ELEMENTS, by: BY };

  /** تحليل الصيغة: H2SO4, Ca(OH)2, CuSO4·5H2O, [Fe(CN)6]3- */
  function parseFormula(f) {
    f = String(f).replace(/[₀-₉]/g, c => String(c.charCodeAt(0) - 0x2080)).replace(/\s+/g, '');
    let charge = 0;
    const cm = /\^?\(?([0-9]*)([+-])\)?$/.exec(f);
    if (cm && /[A-Za-z\])]/.test(f.slice(0, cm.index).slice(-1) || '') && (f.includes('^') || /[+-]$/.test(f))) {
      charge = (cm[1] ? Number(cm[1]) : 1) * (cm[2] === '+' ? 1 : -1);
      f = f.slice(0, cm.index);
    }
    if (f === 'e' || f === 'e-') return { counts: {}, charge: -1 };
    const parts = f.split(/[·•*.]/);
    const total = {};
    for (let p of parts) {
      let mult = 1;
      const mm = /^(\d+)(.*)$/.exec(p);
      if (mm) { mult = Number(mm[1]); p = mm[2]; }
      const c = parseGroup(p);
      if (!c) return null;
      for (const [k, v] of Object.entries(c)) total[k] = (total[k] || 0) + v * mult;
    }
    if (!Object.keys(total).length) return null;
    return { counts: total, charge };
  }
  function parseGroup(s) {
    const stack = [{}]; let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (ch === '(' || ch === '[' || ch === '{') { stack.push({}); i++; continue; }
      if (ch === ')' || ch === ']' || ch === '}') {
        i++; let n = ''; while (i < s.length && /\d/.test(s[i])) n += s[i++];
        const top = stack.pop(); if (!stack.length) return null;
        const k = n ? Number(n) : 1;
        for (const [e, v] of Object.entries(top)) stack[stack.length - 1][e] = (stack[stack.length - 1][e] || 0) + v * k;
        continue;
      }
      const m = /^([A-Z][a-z]?)(\d*)/.exec(s.slice(i));
      if (!m || !BY[m[1]]) return null;
      const k = m[2] ? Number(m[2]) : 1;
      stack[stack.length - 1][m[1]] = (stack[stack.length - 1][m[1]] || 0) + k;
      i += m[0].length;
    }
    return stack.length === 1 ? stack[0] : null;
  }
  Chem.parseFormula = parseFormula;
  const fTex = (f) => '\\mathrm{' + String(f).replace(/(\d+)/g, (m0, d, off, all) => /[A-Za-z)\]]/.test(all[off - 1] || '') ? '_{' + d + '}' : d).replace(/[·*]/g, '\\cdot ').replace(/\^?(\d*)([+-])$/, '^{$1$2}') + '}';
  Chem.fTex = fTex;

  Chem.molarMass = function (formula) {
    const p = parseFormula(formula);
    if (!p) return null;
    const rows = []; let M = 0;
    for (const [e, k] of Object.entries(p.counts)) { const a = BY[e].mass; M += a * k; rows.push([e + ' (' + BY[e].ar + ')', String(k), String(a), C.round(a * k, 3)]); }
    const pct = Object.entries(p.counts).map(([e, k]) => [e, C.round(BY[e].mass * k / M * 100, 2) + '%']);
    return { M: C.round(M, 3), rows, pct, counts: p.counts };
  };

  Chem.massResult = function (formula) {
    const r = Chem.molarMass(formula);
    if (!r) return null;
    return { ok: true, kind: 'molar', kindAr: 'الكتلة المولية', subject: 'chem', inputTex: fTex(formula),
      answer: ['M(' + fTex(formula) + ') = ' + r.M + '\\ \\text{g/mol}'],
      methods: [
        { name: 'جمع الكتل الذرية', steps: [
          { t: 'نعدّ ذرات كل عنصر في الصيغة (الرقم الصغير بعد العنصر، والرقم بعد القوس بيتضرب في كل اللي جوّه):', m: Object.entries(r.counts).map(([e, k]) => '\\mathrm{' + e + '}: ' + k).join(',\\ ') },
          { t: 'نضرب عدد الذرات في الكتلة الذرية (من الجدول الدوري):', table: { head: ['العنصر', 'العدد', 'الكتلة الذرية', 'الناتج'], rows: r.rows } },
          { t: 'نجمع:', m: r.rows.map(x => x[3]).join(' + ') + ' = ' + r.M + '\\ \\text{g/mol}' }
        ] },
        { name: 'النسب المئوية للعناصر', steps: [{ t: 'نسبة كل عنصر = (كتلته في الصيغة ÷ الكتلة المولية) × 100:', table: { head: ['العنصر', 'النسبة'], rows: r.pct } }] },
        { name: 'تحويلات سريعة', steps: [
          { t: 'كتلة 1 مول = ' + r.M + ' جرام. يعني:', m: '\\text{عدد المولات} = \\frac{\\text{الكتلة بالجرام}}{' + r.M + '}' },
          { t: 'مثال: 10 جرام منه =', m: C.round(10 / r.M, 4) + '\\ \\text{mol} = ' + Phys.fmtSciTex(10 / r.M * 6.022e23) + '\\ \\text{جزيء}' }
        ] }
      ],
      tips: ['خلي بالك من الأقواس: Ca(OH)₂ فيها 2 أكسجين و 2 هيدروجين.', 'في الأملاح المائية (·5H₂O) الماء بيتحسب في الكتلة.', 'قرّب الكتل الذرية زي ما المدرسة بتطلب (مثلاً O = 16 و H = 1).'],
      similar: ['H2SO4', 'Ca(OH)2', 'CuSO4·5H2O', 'C6H12O6', 'Al2(SO4)3'] };
  };

  /* ---------- وزن المعادلات ---------- */
  // كسور بـ BigInt
  const bgcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { [a, b] = [b, a % b]; } return a; };
  const fr = (n, d = 1n) => { if (d < 0n) { n = -n; d = -d; } const g = bgcd(n, d) || 1n; return [n / g, d / g]; };
  const fsub = (a, b) => fr(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
  const fmul = (a, b) => fr(a[0] * b[0], a[1] * b[1]);
  const fdiv = (a, b) => fr(a[0] * b[1], a[1] * b[0]);

  function nullspace(M) {
    const rows = M.length, cols = M[0].length;
    const A = M.map(r => r.map(x => fr(BigInt(x))));
    const piv = []; let r = 0;
    for (let c = 0; c < cols && r < rows; c++) {
      let p = r; while (p < rows && A[p][c][0] === 0n) p++;
      if (p === rows) continue;
      [A[r], A[p]] = [A[p], A[r]];
      const pv = A[r][c];
      A[r] = A[r].map(x => fdiv(x, pv));
      for (let i = 0; i < rows; i++) if (i !== r && A[i][c][0] !== 0n) { const f = A[i][c]; A[i] = A[i].map((x, j) => fsub(x, fmul(f, A[r][j]))); }
      piv.push(c); r++;
    }
    const free = [...Array(cols).keys()].filter(c => !piv.includes(c));
    if (free.length !== 1) return { free: free.length };
    const fc = free[0];
    const sol = new Array(cols).fill(null).map(() => fr(0n));
    sol[fc] = fr(1n);
    piv.forEach((c, i) => { sol[c] = fr(-A[i][fc][0], A[i][fc][1]); });
    let L = 1n; sol.forEach(s => { L = L / bgcd(L, s[1]) * s[1]; });
    let ints = sol.map(s => s[0] * (L / s[1]));
    let g = 0n; ints.forEach(x => { g = bgcd(g, x); });
    ints = ints.map(x => x / (g || 1n));
    if (ints.some(x => x < 0n)) ints = ints.map(x => -x);
    return { coeffs: ints.map(Number), free: 1 };
  }

  function splitSide(s) { return s.split(/\s+\+\s+|\s*\+\s+(?=[A-Z(\[0-9])|(?<=[A-Za-z0-9)\]])\s*\+\s*(?=[A-Z(\[])/).map(x => x.trim()).filter(Boolean); }
  Chem.balance = function (raw) {
    let s = C.digitsToLatin(raw).replace(/[₀-₉]/g, c => String(c.charCodeAt(0) - 0x2080)).replace(/⟶|→|⇌|<=>|<->|==>|=>|->|=/g, '→');
    const sides = s.split('→');
    if (sides.length !== 2) return null;
    const strip = (x) => x.replace(/^\s*\d+\s*(?=[A-Z(\[])/, '').replace(/\((s|l|g|aq)\)$/i, '').trim();
    const L = splitSide(sides[0]).map(strip), R = splitSide(sides[1]).map(strip);
    if (!L.length || !R.length) return null;
    const species = [...L, ...R];
    const parsed = species.map(parseFormula);
    if (parsed.some(p => !p)) return null;
    const els = [...new Set(parsed.flatMap(p => Object.keys(p.counts)))];
    const hasCharge = parsed.some(p => p.charge);
    const rowsM = els.map(e => species.map((_, j) => (parsed[j].counts[e] || 0) * (j < L.length ? 1 : -1)));
    if (hasCharge) rowsM.push(species.map((_, j) => parsed[j].charge * (j < L.length ? 1 : -1)));
    const ns = nullspace(rowsM);
    const letters = 'abcdefghijklmnopqrstuvw';
    const steps = [];
    const unk = (j) => letters[j];
    steps.push({ t: 'نحط معامل مجهول قدام كل مادة:', m: L.map((f, j) => unk(j) + '\\,' + fTex(f)).join(' + ') + ' \\rightarrow ' + R.map((f, j) => unk(j + L.length) + '\\,' + fTex(f)).join(' + ') });
    steps.push({ t: 'نعدّ ذرات كل عنصر في كل مادة:', table: { head: ['العنصر'].concat(species), rows: els.map(e => [e].concat(species.map((_, j) => String(parsed[j].counts[e] || 0)))) } });
    steps.push({ t: 'عدد ذرات كل عنصر لازم يبقى متساوي في الطرفين، فنكتب معادلة لكل عنصر:', m: els.map(e => {
      const side = (from, to) => species.slice(from, to).map((_, k) => { const j = from + k; const c = parsed[j].counts[e] || 0; return c ? (c === 1 ? '' : c) + unk(j) : null; }).filter(Boolean).join(' + ') || '0';
      return '\\mathrm{' + e + '}:\\ ' + side(0, L.length) + ' = ' + side(L.length, species.length);
    }).join(' \\\\ ') });
    if (!ns.coeffs) {
      return { ok: false, kind: 'balance', error: ns.free === 0 ? 'المعادلة دي مايتوزنش (غالباً في مادة ناقصة أو غلط في صيغة).' : 'المعادلة ليها أكتر من طريقة وزن (ممكن تكون معادلتين مدموجين). جرّب تكتب كل تفاعل لوحده.' };
    }
    const co = ns.coeffs;
    steps.push({ t: 'نحل المعادلات مع بعض (نفترض قيمة لمجهول ونطلّع الباقي، وبعدين نضرب في المضاعف المشترك عشان كلها تبقى أعداد صحيحة):', m: species.map((_, j) => unk(j) + ' = ' + co[j]).join(',\\ ') });
    const eqTex = L.map((f, j) => (co[j] === 1 ? '' : co[j]) + fTex(f)).join(' + ') + ' \\rightarrow ' + R.map((f, j) => (co[j + L.length] === 1 ? '' : co[j + L.length]) + fTex(f)).join(' + ');
    steps.push({ t: 'المعادلة الموزونة:', m: eqTex });
    const check = els.map(e => [e, String(L.reduce((a, _, j) => a + co[j] * (parsed[j].counts[e] || 0), 0)), String(R.reduce((a, _, j) => a + co[j + L.length] * (parsed[j + L.length].counts[e] || 0), 0)), '✓']);
    // طريقة المحاولة
    const order = els.slice().sort((a, b) => rank(a) - rank(b));
    function rank(e) { const c = BY[e].cat; if (e === 'O') return 4; if (e === 'H') return 3; if ('aetpl'.includes(c)) return 0; return 1; }
    const insp = [{ t: 'الترتيب المعتاد: الفلزات الأول ← اللافلزات ← الهيدروجين ← الأكسجين آخر حاجة.', m: '' }];
    for (const e of order) {
      const lhs = L.map((f, j) => [f, co[j], parsed[j].counts[e] || 0]).filter(x => x[2]);
      const rhs = R.map((f, j) => [f, co[j + L.length], parsed[j + L.length].counts[e] || 0]).filter(x => x[2]);
      const tot = lhs.reduce((a, x) => a + x[1] * x[2], 0);
      insp.push({ t: 'نوزن ' + e + ' (' + BY[e].ar + '): ' + lhs.map(x => x[1] + '×' + x[2] + ' في ' + x[0]).join(' + ') + ' = ' + tot + ' ، وفي الناحية التانية ' + rhs.map(x => x[1] + '×' + x[2] + ' في ' + x[0]).join(' + ') + ' = ' + tot, m: '' });
    }
    insp.push({ t: 'النتيجة:', m: eqTex });
    // الكتل
    const masses = species.map((f, j) => { const r = Chem.molarMass(f); return r ? r.M * co[j] : 0; });
    const mL = masses.slice(0, L.length).reduce((a, b) => a + b, 0), mR = masses.slice(L.length).reduce((a, b) => a + b, 0);
    const methods = [
      { name: 'الطريقة الجبرية', steps },
      { name: 'طريقة المحاولة (العدّ)', steps: insp },
      { name: 'التحقق وحفظ الكتلة', steps: [
        { t: 'نعدّ الذرات في الطرفين بعد الوزن:', table: { head: ['العنصر', 'المتفاعلات', 'النواتج', ''], rows: check } },
        { t: 'قانون حفظ الكتلة: كتلة المتفاعلات = كتلة النواتج', m: C.round(mL, 2) + '\\ \\text{g} = ' + C.round(mR, 2) + '\\ \\text{g}\\ \\checkmark' }
      ] }
    ];
    const type = reactionType(L, R, parsed);
    return { ok: true, kind: 'balance', kindAr: 'وزن معادلة كيميائية' + (type ? ' — ' + type : ''), subject: 'chem',
      inputTex: L.map(fTex).join(' + ') + ' \\rightarrow ' + R.map(fTex).join(' + '), answer: [eqTex], methods,
      reaction: { L, R, co, masses: species.map(f => (Chem.molarMass(f) || {}).M) },
      tips: ['ما تغيّرش أبداً الأرقام الصغيرة (جوّه الصيغة)، غيّر المعاملات اللي قدام المواد بس.', 'ابدأ بالعنصر اللي موجود في مادة واحدة بس في كل طرف.', 'سيب الهيدروجين والأكسجين للآخر، خصوصاً في الاحتراق.', 'لو طلع معامل كسر، اضرب كل المعاملات في المقام.', 'في الأيونات، لازم الشحنة الكلية تبقى متساوية في الطرفين.'],
      similar: ['H2 + O2 -> H2O', 'Fe + O2 -> Fe2O3', 'C3H8 + O2 -> CO2 + H2O', 'Al + HCl -> AlCl3 + H2', 'KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O', 'Ca(OH)2 + H3PO4 -> Ca3(PO4)2 + H2O'] };
  };
  function reactionType(L, R, P) {
    const has = (arr, f) => arr.includes(f);
    if (has(L, 'O2') && has(R, 'CO2') && has(R, 'H2O')) return 'احتراق';
    if (L.length >= 2 && R.length === 1) return 'اتحاد';
    if (L.length === 1 && R.length >= 2) return 'تحلل';
    const single = (f) => { const p = parseFormula(f); return p && Object.keys(p.counts).length === 1; };
    if (L.length === 2 && R.length === 2 && L.some(single) && R.some(single)) return 'إحلال بسيط';
    if (L.length === 2 && R.length === 2) return 'إحلال مزدوج';
    return '';
  }

  /** حسابات الكميات من معادلة موزونة */
  Chem.stoich = function (rx, idx, grams) {
    const n0 = grams / rx.masses[idx];
    const all = [...rx.L, ...rx.R];
    const rows = all.map((f, j) => { const n = n0 * rx.co[j] / rx.co[idx]; return [f, rx.co[j] + ':' + rx.co[idx], C.round(n, 4), C.round(n * rx.masses[j], 3)]; });
    return { n0, rows };
  };

  /** الصيغة الأولية من النسب */
  Chem.empirical = function (pairs) {
    const mol = pairs.map(([e, p]) => [e, p, p / BY[e].mass]);
    const min = Math.min(...mol.map(x => x[2]));
    let ratio = mol.map(x => x[2] / min);
    let k = 1;
    for (const m of [1, 2, 3, 4, 5, 6]) { if (ratio.every(r => Math.abs(r * m - Math.round(r * m)) < 0.12)) { k = m; break; } }
    const ints = ratio.map(r => Math.round(r * k));
    const formula = mol.map((x, i) => x[0] + (ints[i] > 1 ? ints[i] : '')).join('');
    return { ok: true, kind: 'empirical', kindAr: 'الصيغة الأولية', subject: 'chem', inputTex: pairs.map(([e, p]) => '\\mathrm{' + e + '}\\ ' + p + '\\%').join(',\\ '),
      answer: ['\\text{الصيغة الأولية: } ' + fTex(formula)],
      methods: [{ name: 'من النسب المئوية', steps: [
        { t: 'نفترض إن عندنا 100 جرام، فالنسبة تبقى كتلة بالجرام. نقسم كل كتلة على الكتلة الذرية:', table: { head: ['العنصر', 'الكتلة (g)', 'الكتلة الذرية', 'المولات'], rows: mol.map(x => [x[0], String(x[1]), String(BY[x[0]].mass), C.round(x[2], 4)]) } },
        { t: 'نقسم على أصغر عدد مولات (' + C.round(min, 4) + '):', m: mol.map((x, i) => '\\mathrm{' + x[0] + '}: ' + C.round(ratio[i], 3)).join(',\\ ') },
        k > 1 ? { t: 'النسب مش أعداد صحيحة، فنضربها كلها في ' + k + ':', m: mol.map((x, i) => '\\mathrm{' + x[0] + '}: ' + ints[i]).join(',\\ ') } : { t: 'نقرّب لأقرب عدد صحيح:', m: mol.map((x, i) => '\\mathrm{' + x[0] + '}: ' + ints[i]).join(',\\ ') },
        { t: 'الصيغة الأولية:', m: fTex(formula) + ' \\quad (M = ' + Chem.molarMass(formula).M + '\\ \\text{g/mol})' },
        { t: 'لو معاك الكتلة المولية الحقيقية: الصيغة الجزيئية = الأولية × (M الحقيقية ÷ M الأولية).', m: '' }
      ] }],
      tips: ['افترض دايماً 100 جرام عشان النسب تتحول لجرامات على طول.', 'لو النسبة 1.5 اضرب في 2، لو 1.33 اضرب في 3، لو 1.25 اضرب في 4.'], similar: ['C 40%, H 6.7%, O 53.3%', 'Fe 69.9%, O 30.1%', 'Na 39.3%, Cl 60.7%'] };
  };

  Chem.elementInfo = function (sym) {
    const e = BY[sym]; if (!e) return null;
    return { ok: true, kind: 'element', kindAr: 'عنصر كيميائي', subject: 'chem', inputTex: '\\mathrm{' + e.sym + '}', element: e,
      answer: ['\\text{' + e.ar + '}\\ (\\mathrm{' + e.sym + '}),\\ Z = ' + e.z],
      methods: [{ name: 'معلومات العنصر', steps: [
        { t: '', table: { head: ['الخاصية', 'القيمة'], rows: [['الاسم', e.ar], ['الرمز', e.sym], ['العدد الذري', String(e.z)], ['الكتلة الذرية', e.mass + ' g/mol'], ['النوع', e.catAr], ['الدورة', String(e.period)], ['المجموعة', e.group ? String(e.group) : (e.cat === 'l' ? 'لانثانيدات' : 'أكتينيدات')], ['التوزيع الإلكتروني', e.short], ['إلكترونات التكافؤ', String(e.valence)]].concat(e.en ? [['السالبية الكهربية', String(e.en)]] : []) } },
        { t: 'التوزيع الإلكتروني الكامل:', m: '\\text{' + e.config + '}' },
        { t: 'عدد البروتونات = عدد الإلكترونات (في الذرة المتعادلة) = ' + e.z + '، وعدد النيوترونات ≈ ' + (Math.round(e.mass) - e.z) + '.', m: '' }
      ] }], tips: [], similar: [] };
  };

  /** هل المدخل كيميائي؟ */
  Chem.looksChemical = function (raw) {
    const s = C.digitsToLatin(raw).trim();
    if (/(?:->|→|⟶|⇌|<=>|=)/.test(s) && /[A-Z]/.test(s)) {
      const parts = s.split(/->|→|⟶|⇌|<=>|=/);
      if (parts.length !== 2) return false;
      const sp = parts.flatMap(p => splitSide(p)).map(x => x.replace(/^\s*\d+\s*(?=[A-Z(\[])/, '').replace(/\((s|l|g|aq)\)$/i, '').trim());
      return sp.length >= 2 && sp.every(x => parseFormula(x)) && sp.some(x => /[A-Z][a-z]?\d|[A-Z][a-z]?[A-Z]|\(/.test(x) || x.length > 1);
    }
    if (/^([A-Z][a-z]?\s*[\d.]+\s*%\s*[,،]?\s*){2,}$/.test(s)) return true;
    if (/^[A-Z][A-Za-z0-9()\[\]·•*.]*(\^?\d*[+-])?$/.test(s) && !/^[A-Z]$/.test(s)) return !!parseFormula(s) && (/\d|[A-Z].*[A-Z]|\(/.test(s) || !!BY[s]);
    if (/^[A-Z][a-z]?$/.test(s) && BY[s]) return true;
    return false;
  };
  Chem.auto = function (raw) {
    const s = C.digitsToLatin(raw).trim();
    if (/(?:->|→|⟶|⇌|<=>|=)/.test(s)) return Chem.balance(s);
    if (/%/.test(s)) { const pairs = [...s.matchAll(/([A-Z][a-z]?)\s*([\d.]+)\s*%/g)].map(m => [m[1], Number(m[2])]); if (pairs.length >= 2 && pairs.every(p => BY[p[0]])) return Chem.empirical(pairs); }
    if (BY[s]) return Chem.elementInfo(s);
    return Chem.massResult(s);
  };

  G.HallalPhys = Phys; G.HallalChem = Chem;
  if (typeof module !== 'undefined') module.exports = { Phys, Chem };
})(typeof globalThis !== 'undefined' ? globalThis : window);
