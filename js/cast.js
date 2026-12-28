// Who sounds like whom. Each person has one neural voice with their own pitch and pace, recorded ahead of time.
// script 'deva': Hindi words are sent in Devanagari (Hindi/Marathi voices); 'roman': Hinglish as written (Indian English voices).
const V = (voice, pitch, rate, script = 'deva') => ({ voice, pitch, rate, script });
const MADHUR = 'hi-IN-MadhurNeural', MANOHAR = 'mr-IN-ManoharNeural', PRABHAT = 'en-IN-PrabhatNeural', ANDREW = 'en-US-AndrewMultilingualNeural', BRIAN = 'en-US-BrianMultilingualNeural';
const SWARA = 'hi-IN-SwaraNeural', AAROHI = 'mr-IN-AarohiNeural', NEERJA = 'en-IN-NeerjaNeural', NEERJAX = 'en-IN-NeerjaExpressiveNeural';

export const CAST = {
  you: V(MADHUR, 2, 4),
  rahul: V(MANOHAR, 0, 0), ankit: V(MADHUR, -8, -3), karan: V(MANOHAR, -12, -5), aman: V(MADHUR, 10, 8),
  rohan: V(PRABHAT, 2, 0, 'roman'), raj: V(MADHUR, -18, -8), arjun: V(MANOHAR, -6, -10), mohit: V(MANOHAR, 6, 4),
  vikram: V(PRABHAT, -10, 8, 'roman'), nikhil: V(ANDREW, 0, 6), saurabh: V(MANOHAR, 12, 12), ashish: V(PRABHAT, -16, -10, 'roman'),
  varun: V(PRABHAT, 10, -2, 'roman'), deepak: V(MANOHAR, -20, -6), manish: V(MADHUR, -2, -6),
  priya: V(NEERJAX, -2, 0, 'roman'), sneha: V(SWARA, 4, 6), riya: V(AAROHI, 10, 8), neha: V(NEERJA, 0, 2, 'roman'),
  meera: V(SWARA, -8, -6), kavita: V(NEERJA, -10, -6, 'roman'), nehahr: V(AAROHI, -2, -2), pooja: V(NEERJAX, 8, 4, 'roman'),
  simran: V(SWARA, 12, 10),
  canteen: V(MANOHAR, -10, 4), client: V(BRIAN, -4, -6), narrator: V(NEERJA, 0, -2, 'roman')
};
export const FEMALE = new Set(['priya', 'sneha', 'riya', 'neha', 'meera', 'kavita', 'nehahr', 'pooja', 'simran']);
export const NPC_IDS = Object.keys(CAST).filter(k => !['you', 'canteen', 'client', 'narrator'].includes(k));
// speaker labels that are not people in the roster
export function profileFor(speaker) {
  const s = String(speaker || '').toUpperCase();
  if (s.startsWith('CANTEEN')) return 'canteen';
  if (s.startsWith('CLIENT')) return 'client';
  return 'narrator';
}
