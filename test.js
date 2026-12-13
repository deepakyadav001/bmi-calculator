// Simple unit tests: run with `npm test`
const assert = require('assert');
const { calculateBmi } = require('./bmi');

assert.strictEqual(calculateBmi(80, 1.8).bmi, 24.7);
assert.strictEqual(calculateBmi(80, 1.8).category, 'Normal weight');
assert.strictEqual(calculateBmi(50, 1.8).category, 'Underweight');
assert.strictEqual(calculateBmi(90, 1.8).category, 'Overweight');
assert.strictEqual(calculateBmi(110, 1.7).category, 'Obese');
assert.throws(() => calculateBmi(-5, 1.8));
assert.throws(() => calculateBmi('abc', 1.8));
assert.throws(() => calculateBmi(70, 0));
assert.throws(() => calculateBmi(70, 175)); // cm entered instead of m
console.log('All tests passed');
