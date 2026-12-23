import { startMild } from './mild';
import { startSnow } from './snow';

export type Season = 'kis' | 'ilkbahar' | 'yaz' | 'sonbahar';

// By month, northern hemisphere.
const SEASONS: readonly Season[] = [
  'kis', 'kis', 'ilkbahar', 'ilkbahar', 'ilkbahar', 'yaz',
  'yaz', 'yaz', 'sonbahar', 'sonbahar', 'sonbahar', 'kis',
];

// `?mevsim=yaz` previews another season.
const asked = new URLSearchParams(location.search).get('mevsim');
const season = SEASONS.find((name) => name === asked) ?? SEASONS[new Date().getMonth()]!;

if (season === 'kis') startSnow();
else startMild(season);
