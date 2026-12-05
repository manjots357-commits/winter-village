/**
 * Seal the Lucky Window draw before it starts.
 *   npm run seal -- 7 "snowy owls sing at midnight"
 * Paste the printed fingerprint into DRAW.sealedFingerprint now.
 * On reveal day, publish the same number and phrase in DRAW.winningNumber
 * and DRAW.secretPhrase — the page checks they match the fingerprint.
 */
import { createHash } from 'node:crypto';

const [num, ...words] = process.argv.slice(2);
const n = Number(num);
const phrase = words.join(' ').trim();
if (!Number.isInteger(n) || n < 1 || n > 24 || phrase.length < 6) {
  console.error('Usage: npm run seal -- <number 1-24> "<secret phrase, 6+ characters>"');
  process.exit(1);
}
const fingerprint = createHash('sha256').update(`${n}:${phrase}`).digest('hex');
console.log(`\nsealedFingerprint: '${fingerprint}',\n`);
console.log('Keep the number and phrase private until reveal day.');
