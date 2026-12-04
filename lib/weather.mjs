const LOCATION = '아산시 송악면';
const LAT = 36.7319;
const LON = 127.0089;
const KMA_API = 'https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/';
const MET_API = 'https://api.met.no/weatherapi/locationforecast/2.0/compact';
const HOUR = 3600000;

function koreaTime(time) {
  return new Date(time + 9 * HOUR).toISOString();
}

function grid(latitude, longitude) {
  const rad = Math.PI / 180;
  const re = 6371.00877 / 5;
  const slat1 = 30 * rad, slat2 = 60 * rad, olon = 126 * rad, olat = 38 * rad;
  const sn = Math.log(Math.cos(slat1) / Math.cos(slat2)) / Math.log(Math.tan(Math.PI / 4 + slat2 / 2) / Math.tan(Math.PI / 4 + slat1 / 2));
  const sf = Math.pow(Math.tan(Math.PI / 4 + slat1 / 2), sn) * Math.cos(slat1) / sn;
  const ro = re * sf / Math.pow(Math.tan(Math.PI / 4 + olat / 2), sn);
  const ra = re * sf / Math.pow(Math.tan(Math.PI / 4 + latitude * rad / 2), sn);
  const theta = (longitude * rad - olon) * sn;
  return { nx: Math.floor(ra * Math.sin(theta) + 43.5), ny: Math.floor(ro - ra * Math.cos(theta) + 136.5) };
}

function number(value) {
  if (value == null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) && n > -99 ? n : null;
}

async function kmaItems(path, key, time, rows) {
  const { nx, ny } = grid(LAT, LON);
  const params = new URLSearchParams({
    serviceKey: key, pageNo: '1', numOfRows: String(rows), dataType: 'JSON',
    base_date: time.slice(0, 10).replaceAll('-', ''),
    base_time: time.slice(11, 13) + '00', nx: String(nx), ny: String(ny)
  });
  const response = await fetch(KMA_API + path + '?' + params, { signal: AbortSignal.timeout(4000) });
  if (!response.ok) throw new Error('KMA request failed');
  const { response: body } = await response.json();
  const items = body?.body?.items?.item;
  if (String(body?.header?.resultCode).padStart(2, '0') !== '00' || !Array.isArray(items) || !items.length) throw new Error('KMA data unavailable');
  return items;
}

async function kmaForecast(key, now, period) {
  const publishedHour = new Date(now + 9 * HOUR - 15 * 60000).getUTCHours();
  const hoursSinceRelease = ((publishedHour - 2) % 3 + 3) % 3;
  const issued = koreaTime(now - 15 * 60000 - hoursSinceRelease * HOUR);
  const [forecast, observation] = await Promise.all([
    kmaItems('getVilageFcst', key, issued, 1000),
    period === 'today' ? kmaItems('getUltraSrtNcst', key, koreaTime(now - 45 * 60000), 50).catch(() => null) : null
  ]);
  const hours = new Map();
  for (const { fcstDate: date, fcstTime: time, category, fcstValue: value } of forecast) {
    if (!date || !time) continue;
    const timeMs = Date.parse(date.slice(0, 4) + '-' + date.slice(4, 6) + '-' + date.slice(6) + 'T' + time.slice(0, 2) + ':00:00+09:00');
    if (!hours.has(timeMs)) hours.set(timeMs, {});
    hours.get(timeMs)[category] = value;
  }
  const points = [...hours].map(([time, item]) => ({
    time, temperature: number(item.TMP), humidity: number(item.REH), wind: number(item.WSD),
    rain: ['1', '2', '4'].includes(item.PTY), snow: ['2', '3'].includes(item.PTY),
    dry: item.PTY === '0', chance: number(item.POP)
  }));
  let current = null;
  if (observation) {
    const data = Object.fromEntries(observation.map(item => [item.category, item.obsrValue]));
    if (number(data.T1H) != null) current = { temperature: number(data.T1H), humidity: number(data.REH), wind: number(data.WSD), time: now - 45 * 60000, rain: ['1','2','5','6'].includes(data.PTY), snow: ['2','3','6','7'].includes(data.PTY) };
  }
  return { points, current, source: '기상청', sourceUrl: 'https://www.weather.go.kr/' };
}

let metCache;
async function publicForecast() {
  if (metCache && Date.now() < metCache.expires) return metCache.forecast;
  const response = await fetch(MET_API + '?lat=' + LAT + '&lon=' + LON, {
    headers: { 'User-Agent': 'ARAM/1.0 (+https://aram-asan.pages.dev/)' },
    signal: AbortSignal.timeout(5000)
  });
  if (!response.ok) throw new Error('MET Norway request failed');
  const body = await response.json();
  const points = body.properties.timeseries.map(({ time, data }) => {
    const { air_temperature, relative_humidity, wind_speed } = data.instant.details;
    const hour = data.next_1_hours;
    const symbol = hour?.summary?.symbol_code ?? '';
    return {
      time: Date.parse(time), temperature: number(air_temperature),
      humidity: number(relative_humidity), wind: number(wind_speed),
      rain: /rain|sleet/.test(symbol), snow: /snow|sleet/.test(symbol),
      dry: hour?.details?.precipitation_amount === 0
    };
  });
  const forecast = {
    points, current: null, source: '노르웨이 기상청(MET Norway)',
    sourceUrl: 'https://api.met.no/weatherapi/locationforecast/2.0/documentation',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/'
  };
  metCache = { forecast, expires: Date.parse(response.headers.get('expires')) || Date.now() + 5 * 60000 };
  return forecast;
}

function spokenDegrees(value) {
  const digits = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
  const rounded = Math.round(value);
  const magnitude = Math.abs(rounded);
  if (!magnitude) return '영 도';
  if (magnitude >= 100) return rounded + '도';
  const tens = Math.floor(magnitude / 10);
  const units = magnitude % 10;
  const spoken = (tens > 1 ? digits[tens] : '') + (tens ? '십' : '') + (units ? digits[units] : '');
  return (rounded < 0 ? '영하 ' : '') + spoken + ' 도';
}

function summarize({ points, current, source, sourceUrl, licenseUrl }, now, period) {
  const isTomorrow = period === 'tomorrow';
  const day = koreaTime(now + (isTomorrow ? 24 * HOUR : 0)).slice(0, 10);
  const start = isTomorrow ? Date.parse(day + 'T00:00:00+09:00') : Math.floor(now / HOUR) * HOUR;
  const end = Date.parse(day + 'T00:00:00+09:00') + 24 * HOUR;
  const hours = points.filter(point => point.time >= start && point.time < end && point.temperature != null).sort((a, b) => a.time - b.time);
  if (!hours.length) throw new Error('No forecast for requested date');
  const first = (!isTomorrow && current) || hours[0];
  const dayName = isTomorrow ? '내일' : '오늘';
  const coldest = Math.min(first.temperature, ...hours.map(hour => hour.temperature));
  const warmest = Math.max(first.temperature, ...hours.map(hour => hour.temperature));
  const rain = first.rain || hours.some(hour => hour.rain || (!hour.snow && hour.chance >= 50));
  const snow = first.snow || hours.some(hour => hour.snow);
  const rainText = rain && snow ? '비나 눈이 올 수 있어요.' : rain ? '비가 올 수 있어요.' : snow ? '눈이 올 수 있어요.' : hours.every(hour => hour.dry === true) ? '비나 눈 예보는 없어요.' : '';
  const items = [];
  if (rain) items.push('우산');
  if (snow) items.push('미끄럽지 않은 신발');
  if (coldest <= 5) items.push('두꺼운 겉옷');
  else if (coldest <= 15 || hours.some(hour => hour.wind >= 8)) items.push('겉옷');
  else if (warmest >= 28) items.push('물병');
  const advice = items.length ? items.join(', ') + ' 챙기세요.' : '오래 걸으실 땐 물을 챙기세요.';
  const temperatures = isTomorrow
    ? '가장 낮은 기온은 ' + spokenDegrees(coldest) + '예요. 가장 높은 기온은 ' + spokenDegrees(warmest) + '예요.'
    : (current ? '지금 기온은 ' : '예보 기온은 ') + spokenDegrees(first.temperature) + '예요.';
  return {
    location: LOCATION, source, sourceUrl, licenseUrl, period, day, temperature: first.temperature,
    humidity: first.humidity, wind: first.wind, rainText, advice,
    observedAt: koreaTime(Math.floor(first.time / HOUR) * HOUR).slice(0, 16).replace('T', ' '),
    observed: Boolean(!isTomorrow && current),
    speech: [LOCATION + ' ' + dayName + ' 날씨예요. ' + temperatures, rainText, advice].filter(Boolean).join(' ')
  };
}

export async function getWeather(key, period = 'today', now = Date.now()) {
  if (!['today', 'tomorrow'].includes(period)) throw new RangeError('Unsupported period');
  if (key) {
    try { return summarize(await kmaForecast(key, now, period), now, period); }
    catch { /* Keep the public forecast available when the Korean API is unavailable. */ }
  }
  return summarize(await publicForecast(), now, period);
}
