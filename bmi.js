// Pure BMI logic (no AWS, easy to unit test)
function classify(bmi) {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal weight';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}

function calculateBmi(weight, height) {
  const w = Number(weight);
  const h = Number(height);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
    throw new Error('weight (kg) and height (m) must be positive numbers');
  }
  if (h > 3 || w > 500) {
    throw new Error('values out of range: height must be in metres (e.g. 1.75)');
  }
  const bmi = Math.round((w / Math.pow(h, 2)) * 10) / 10;
  return { weight: w, height: h, bmi, category: classify(bmi) };
}

module.exports = { calculateBmi, classify };
