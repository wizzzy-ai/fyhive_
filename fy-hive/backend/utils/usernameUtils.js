const User = require('../models/User');

const generateUsernameSuggestions = async (base) => {
  const suggestions = [];
  let counter = 1;
  while (suggestions.length < 3) {
    const suggestion = counter === 1 ? base : `${base}${counter}`;
    const exists = await User.findOne({ username: suggestion.toLowerCase() });
    if (!exists) {
      suggestions.push(suggestion);
    }
    counter++;
    if (counter > 100) break; // prevent infinite loop
  }
  return suggestions;
};

module.exports = { generateUsernameSuggestions };
