// Body fat % from several published formulas, combined. Every one of them is an estimate.
//
//   BMI     Gallagher et al. 2000 (Am J Clin Nutr), with its term for Asian adults
//   waist   Relative fat mass: Woolcott & Bergman 2018 (Sci Rep), against DXA
//   tape    US Navy: Hodgdon & Beckett 1984, neck and waist, plus hips for women
//   triceps Goel et al. 2008 (Obesity, corrected 2009), made with Asian Indian adults and DXA
//
// Checked on 248 of the 252 men in the public Penrose/Johnson data (underwater weighing).
// Neck and waist by tape were the most accurate (errors with SD 4.4 points, against 5.2 for
// waist alone and 5.5 for BMI), so formulas using more of the tape count more here.

export const BACKGROUNDS = ["South Asian", "East Asian", "Other"];

const bmiFormula = ({ weightKg, heightCm, age, background }, male) => {
  const bmi = weightKg / (heightCm / 100) ** 2;
  const asian = background === "Other" ? 0 : 129 / bmi - 0.091 * age;
  return 63.7 - 864 / bmi - (male ? 12.1 : 0) + 0.12 * age + asian;
};

const waistFormula = ({ heightCm }, male, waist) => (male ? 64 : 76) - (20 * heightCm) / waist;

// Men are measured at the belly button, women at the narrowest part of the waist.
const navyFormula = ({ heightCm, neckCm, hipCm, narrowCm }, male, waist) => {
  const log = Math.log10;
  return male
    ? 495 / (1.0324 - 0.19077 * log(waist - neckCm) + 0.15456 * log(heightCm)) - 450
    : 495 / (1.29579 - 0.35004 * log((narrowCm || waist) + hipCm - neckCm) + 0.221 * log(heightCm)) - 450;
};

const tricepsFormula = ({ age, weightKg, heightCm, tricepsMm }, male, waist) =>
  42.42 + 0.003 * age + 7.04 * (male ? 1 : 2) + 0.42 * tricepsMm + 0.29 * waist + 0.22 * weightKg - 0.42 * heightCm;

// What was typed that can't be right, as { field: message }.
export function checkMeasurements({ neckCm, waistCm, narrowCm, hipCm, tricepsMm, heightCm }) {
  const errors = {};
  const outside = (value, min, max) => value && !(value >= min && value <= max);
  if (outside(neckCm, 22, 65)) errors.neckCm = "Check your neck measurement";
  if (outside(waistCm, heightCm * 0.3, heightCm * 1.2)) errors.waistCm = "Check your waist measurement";
  else if (waistCm && neckCm && waistCm - neckCm < 10) errors.waistCm = "Your waist should be well above your neck size";
  if (outside(narrowCm, heightCm * 0.3, heightCm * 1.2)) errors.narrowCm = "Check this measurement";
  else if (narrowCm && waistCm && narrowCm > waistCm + 1) errors.narrowCm = "This should be your smallest waist measurement";
  if (outside(hipCm, heightCm * 0.35, heightCm * 1.2)) errors.hipCm = "Check your hip measurement";
  if (outside(tricepsMm, 2, 70)) errors.tricepsMm = "Check your skinfold, in millimetres";
  return errors;
}

// `person`: { gender, age, heightCm, weightKg, background }, and optionally neckCm, waistCm,
// narrowCm (narrowest waist), hipCm, tricepsMm and photoWaistCm.
// Returns { percent, low, high, leanKg, waistCm, parts, disagree, photoOff }.
export function estimateBodyFat(person) {
  const { gender, waistCm, photoWaistCm, neckCm, hipCm, tricepsMm, background, heightCm, weightKg } = person;
  // A tape is far more reliable than a photo, so the photo only nudges it.
  const waist = waistCm && photoWaistCm ? (waistCm * 6 + photoWaistCm) / 7 : waistCm || photoWaistCm || null;
  const sexes = gender === "Male" ? [true] : gender === "Female" ? [false] : [true, false];
  const average = (formula) => sexes.reduce((sum, male) => sum + formula(person, male, waist), 0) / sexes.length;

  const parts = [{ name: "Height, weight and age", value: average(bmiFormula), weight: 1 }];
  if (waist) parts.push({ name: waistCm ? "Waist" : "Waist from photos", value: average(waistFormula), weight: 1 });
  const detailed = waistCm ? 3 : 1; // worth less when the waist comes from a photo
  if (waist && neckCm && waist > neckCm && (hipCm || !sexes.includes(false))) {
    parts.push({ name: gender === "Male" ? "Neck and waist" : "Neck, waist and hips", value: average(navyFormula), weight: detailed });
  }
  if (waist && tricepsMm && background === "South Asian") {
    parts.push({ name: "Triceps skinfold", value: average(tricepsFormula), weight: detailed });
  }

  const total = parts.reduce((sum, p) => sum + p.weight, 0);
  const percent = Math.min(60, Math.max(3, parts.reduce((sum, p) => sum + p.value * p.weight, 0) / total));
  // About 8 in 10 men in the data were within this once the average offset was removed.
  const margin = (parts.some((p) => p.weight === 3) ? 6 : waist ? 7 : 8) + (sexes.length > 1 ? 2 : 0);
  const values = parts.map((p) => p.value);
  return {
    percent: Math.round(percent),
    low: Math.max(3, Math.round(percent - margin)),
    high: Math.min(65, Math.round(percent + margin)),
    leanKg: weightKg * (1 - percent / 100),
    waistCm: waist,
    waistToHeight: waist ? waist / heightCm : null,
    parts: parts.map((p) => ({ name: p.name, value: Math.round(p.value) })),
    disagree: Math.max(...values) - Math.min(...values) > 10,
    photoOff: !!(waistCm && photoWaistCm && Math.abs(waistCm - photoWaistCm) > 8),
  };
}
