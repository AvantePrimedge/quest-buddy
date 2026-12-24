// Today's forecast from Open-Meteo (free for non-commercial use, no account or key).
// The only thing sent is the rounded position of the area a parent picked. No name, no device details of ours, no page address.
// Without an area or the internet there is no forecast, and she looks outside instead.
import * as S from './store.js';
import { PLACES } from './places.js';

export const KINDS = { sunny: { name: 'Sunny', pic: 'sun' }, cloudy: { name: 'Cloudy', pic: 'cloud' }, rainy: { name: 'Rainy', pic: 'rain' }, stormy: { name: 'Stormy', pic: 'storm' }, windy: { name: 'Windy', pic: 'wind' }, snowy: { name: 'Snowy', pic: 'snow' } };
// WMO weather codes, simplified to one word she can use.
export function kindOf({ code, wind = 0 }) {
  if (code >= 95) return 'stormy'; if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snowy'; if (code >= 51) return 'rainy';
  if (wind >= 40) return 'windy'; return code <= 1 ? 'sunny' : 'cloudy';
}
export const feel = max => (max >= 30 ? 'hot' : max >= 23 ? 'warm' : max >= 15 ? 'mild' : 'cold');

let asking = null;
export function forecast() {
  const d = S.day(), at = PLACES[S.get().settings.place]; if (!at) return Promise.resolve(null);
  if (d.forecast && d.forecast.place === S.get().settings.place) return Promise.resolve(d.forecast); if (asking) return asking;
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 5000);
  asking = fetch(`https://api.open-meteo.com/v1/forecast?latitude=${at[0]}&longitude=${at[1]}&daily=weather_code,temperature_2m_max,temperature_2m_min,wind_speed_10m_max&timezone=auto&forecast_days=1`, { signal: stop.signal, referrerPolicy: 'no-referrer', credentials: 'omit' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(({ daily: x }) => { if (x.time[0] !== S.today() || !Number.isFinite(x.temperature_2m_max[0])) return null; const f = { place: S.get().settings.place, code: x.weather_code[0], max: Math.round(x.temperature_2m_max[0]), min: Math.round(x.temperature_2m_min[0]), wind: x.wind_speed_10m_max[0] }; f.kind = kindOf(f); S.update(() => { S.day().forecast = f; }); return f; })
    .catch(() => null).finally(() => { clearTimeout(t); asking = null; });
  return asking;
}
