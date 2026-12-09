const crypto = require('crypto');

const ALPHABET = 'abcdefghijkmnopqrstuvwxyz23456789';

function randomSegment(length) {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
  }
  return out;
}

function generateMeetingId() {
  return `${randomSegment(3)}-${randomSegment(4)}-${randomSegment(3)}`;
}

function normalizeMeetingId(input) {
  if (!input || typeof input !== 'string') return '';
  const trimmed = input.trim().toLowerCase();
  // Support pasting full meeting link such as https://host/meeting/abc-defg-hij
  const match = trimmed.match(/([a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3})/);
  return match ? match[1] : trimmed;
}

function isValidMeetingId(meetingId) {
  return /^[a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3}$/.test(meetingId);
}

module.exports = {
  generateMeetingId,
  normalizeMeetingId,
  isValidMeetingId,
};
