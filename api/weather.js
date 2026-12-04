import { getWeather } from '../lib/weather.mjs';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).end();
  const period = new URL(req.url, 'http://localhost').searchParams.get('period') ?? 'today';
  if (!['today', 'tomorrow'].includes(period)) return res.status(400).json({ error: '오늘과 내일 날씨를 확인할 수 있어요.' });
  try {
    const data = await getWeather(process.env.DATA_GO_KR_API_KEY?.trim(), period);
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300');
    return res.status(200).json(data);
  } catch {
    return res.status(502).json({ error: '지금 날씨를 확인하기 어려워요. 잠시 뒤 다시 요청해 주세요.' });
  }
}
