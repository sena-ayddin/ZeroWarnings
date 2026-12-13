/**
 * Validation helpers for customer feedback (CSAT).
 * The API contract requires satisfaction_rating to be a JSON integer,
 * not a numeric string or decimal, in the inclusive range 1..5.
 */
function validateFeedbackInput(body) {
  const input = body && typeof body === 'object' ? body : {};
  const rating = input.satisfaction_rating;
  const comments = input.comments;

  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return {
      valid: false,
      error: 'satisfaction_rating 1 ile 5 arasında tam sayı olmalı'
    };
  }

  if (comments !== undefined && comments !== null && typeof comments !== 'string') {
    return { valid: false, error: 'comments metin olmalı' };
  }

  if (typeof comments === 'string' && comments.length > 5000) {
    return { valid: false, error: 'comments en fazla 5000 karakter olabilir' };
  }

  return {
    valid: true,
    rating,
    comments: typeof comments === 'string' && comments.length > 0 ? comments.trim() : null
  };
}

module.exports = { validateFeedbackInput };
