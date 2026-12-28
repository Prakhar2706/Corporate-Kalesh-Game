// How a spoken line maps to its recorded clip. Shared by the game and tools/voices, so keys always match.

// Turn on-screen text into what is actually said out loud.
export function speakable(t) {
  return String(t).replace(/\{\{FirstName\}\}/g, 'First Name').replace(/\*[^*]*\*/g, '').replace(/\(Phir se\)/g, '')
    .replace(/\([^)]*(₹|energy|Needs|Network \d)[^)]*\)/gi, '')            // shop prices and requirement notes
    .replace(/₹\s?([\d,]+(?:\s?(?:lakh|crore|LAKH|CRORE))?)/g, '$1 rupaye')
    .replace(/[\p{Extended_Pictographic}✔✓◆●▲▼→_\uFE0F]/gu, ' ').replace(/[“”"]/g, '')
    .replace(/\s+/g, ' ').trim();
}
// A reply button is spoken by the player: quoted speech is what you say, "Expose:"-style prefixes are not.
export function spokenLabel(label) {
  const q = String(label).match(/“([^”]+)”/);
  if (q) return speakable(q[1]);
  return speakable(String(label).replace(/^[A-Z][a-z]+(?: [a-z]+){0,2}: (?=\S)/, ''));
}
// Sentences are recorded one by one; the player adds human pauses between them.
export function sentences(t) {
  return String(t).split(/\n+/).flatMap(l => speakable(l).split(/(?<=[.!?…]+)\s+/)).map(s => s.trim()).filter(s => /[\p{L}\p{N}]/u.test(s));
}
// FNV-1a over UTF-8, as 8 hex digits
export function clipKey(profile, text) {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(profile + '|' + text)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return profile + '/' + h.toString(16).padStart(8, '0');
}
