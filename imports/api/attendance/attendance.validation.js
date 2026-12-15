// Argument rules for the attendance methods, as plain predicates so they are unit-tested
// in Node and used by Meteor's check() through Match.Where. Only strings pass, so a client
// can never send a MongoDB operator object.
const MAX_ID_LENGTH = 64;

const isId = (value) =>
  typeof value === 'string' &&
  value.trim().length > 0 &&
  value.length <= MAX_ID_LENGTH;

const isIdOrNull = (value) => value === null || isId(value);

module.exports = { isId, isIdOrNull };
