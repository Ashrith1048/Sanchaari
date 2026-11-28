import type { Traveller } from '@/data/sample';

export type MyTravelProfile = Pick<Traveller, 'styles' | 'pace' | 'budget' | 'languages' | 'interests' | 'pastPlaces'>;

// Compatibility % from five parts (spec section 3, Q51): travel style & pace, budget, interests, languages, past destinations.
// Transparent rules, not a black box: every point can be explained back to the traveller.
const WEIGHTS = { style: 30, budget: 25, interests: 20, languages: 15, places: 10 };

const overlap = (a: string[], b: string[]) => a.filter((x) => b.includes(x));

export function compatibility(me: MyTravelProfile, them: MyTravelProfile) {
  const parts: { key: keyof typeof WEIGHTS; score: number; reason: string }[] = [];

  const styleShared = overlap(me.styles, them.styles);
  const paceSame = me.pace === them.pace;
  const styleScore = Math.min(1, styleShared.length / 3) * 0.7 + (paceSame ? 0.3 : 0);
  parts.push({ key: 'style', score: styleScore, reason: paceSame ? `Both like a ${me.pace.toLowerCase()} pace` : styleShared.length ? `Both into ${styleShared[0].toLowerCase()}` : 'Different travel styles' });

  const lo = Math.max(me.budget[0], them.budget[0]), hi = Math.min(me.budget[1], them.budget[1]);
  const span = Math.max(me.budget[1], them.budget[1]) - Math.min(me.budget[0], them.budget[0]);
  const budgetScore = hi >= lo ? Math.min(1, 0.5 + (hi - lo) / Math.max(1, span)) : 0;
  parts.push({ key: 'budget', score: budgetScore, reason: hi >= lo ? 'Similar budget' : 'Different budgets' });

  const ints = overlap(me.interests, them.interests);
  parts.push({ key: 'interests', score: Math.min(1, ints.length / 3), reason: ints.length ? `Both love ${ints.slice(0, 2).join(' & ').toLowerCase()}` : 'Few shared interests' });

  const langs = overlap(me.languages, them.languages).filter((l) => l !== 'English');
  const anyLang = overlap(me.languages, them.languages).length > 0;
  parts.push({ key: 'languages', score: langs.length ? 1 : anyLang ? 0.6 : 0, reason: langs.length ? `Both speak ${langs[0]}` : anyLang ? 'Both speak English' : 'No shared language' });

  const places = overlap(me.pastPlaces, them.pastPlaces);
  parts.push({ key: 'places', score: Math.min(1, places.length / 2), reason: places.length ? `Both been to ${places[0]}` : 'Different past trips' });

  const pct = Math.round(parts.reduce((s, p) => s + p.score * WEIGHTS[p.key], 0));
  const top3 = parts.filter((p) => p.score > 0).sort((a, b) => b.score * WEIGHTS[b.key] - a.score * WEIGHTS[a.key]).slice(0, 3).map((p) => p.reason);
  return { pct: Math.max(10, Math.min(99, pct)), top3 };
}
