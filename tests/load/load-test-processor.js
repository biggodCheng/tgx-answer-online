/**
 * Load Test Processor Functions
 * Helper functions for Artillery load tests
 */

module.exports = {
  // Generate random string
  $randomString: function (context, events, done) {
    const str = Math.random().toString(36).substring(7);
    return done(str);
  },

  // Generate random number
  $randomNumber: function (context, events, done) {
    const num = Math.floor(Math.random() * 10000);
    return done(num);
  },

  // Generate random number in range
  $randomNumber: function (min, max, context, events, done) {
    const num = Math.floor(Math.random() * (max - min + 1)) + min;
    return done(num);
  },

  // Generate random user ID
  $generateUserId: function (context, events, done) {
    const userId = `user_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    return done(userId);
  },

  // Calculate answer time based on difficulty
  $calculateAnswerTime: function (difficulty, context, events, done) {
    const baseTime = difficulty === 'easy' ? 3000 : difficulty === 'medium' ? 5000 : 7000;
    const variation = Math.floor(Math.random() * 2000);
    return done(baseTime + variation);
  }
};
