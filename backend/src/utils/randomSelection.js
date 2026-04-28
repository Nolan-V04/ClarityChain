/**
 * Random selection utility for choosing N donors from a list
 * Ensures fairness and avoids duplicates
 */

/**
 * Fisher-Yates shuffle algorithm
 */
const shuffle = (array) => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

/**
 * Select N random items from array without replacement
 * @param {Array} items - Items to select from
 * @param {number} n - Number of items to select
 * @returns {Array} Selected items
 */
const selectRandom = (items, n) => {
  if (n > items.length) {
    throw new Error(`Cannot select ${n} items from array of length ${items.length}`);
  }
  const shuffled = shuffle(items);
  return shuffled.slice(0, n);
};

/**
 * Select N random donor IDs from a list of donors for a fund
 * @param {Array} donorIds - Array of donor UUIDs
 * @param {number} numVoters - Number of voters to select
 * @returns {Array} Selected donor IDs
 */
const selectRandomDonors = (donorIds, numVoters) => {
  return selectRandom(donorIds, Math.min(numVoters, donorIds.length));
};

module.exports = {
  shuffle,
  selectRandom,
  selectRandomDonors,
};
