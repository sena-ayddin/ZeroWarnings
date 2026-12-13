const assert = require('assert');
const { validateFeedbackInput } = require('../src/utils/feedbackValidation');

const validRatings = [1, 2, 3, 4, 5];
for (const rating of validRatings) {
  assert.deepStrictEqual(validateFeedbackInput({ satisfaction_rating: rating }), {
    valid: true,
    rating,
    comments: null
  });
  console.log(`PASS CSAT rating ${rating}`);
}

const invalidRatings = [0, 6, 1.5, '5', '', null, undefined, NaN, Infinity];
for (const rating of invalidRatings) {
  assert.strictEqual(validateFeedbackInput({ satisfaction_rating: rating }).valid, false);
  console.log(`PASS invalid rating rejected: ${String(rating)}`);
}

assert.strictEqual(validateFeedbackInput({ satisfaction_rating: 5, comments: '  good  ' }).comments, 'good');
assert.strictEqual(validateFeedbackInput({ satisfaction_rating: 5, comments: null }).valid, true);
assert.strictEqual(validateFeedbackInput({ satisfaction_rating: 5, comments: 123 }).valid, false);
assert.strictEqual(validateFeedbackInput({ satisfaction_rating: 5, comments: 'x'.repeat(5001) }).valid, false);
console.log('PASS comments validation');
console.log('All CSAT validation unit checks passed.');
