const SOURCE = 'https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getUltraSrtNcst';

function grid(latitude, longitude) {
  const rad = Math.PI / 180;
  const re = 6371.00877 / 5;
  const slat1 = 30 * rad, slat2 = 60 * rad, olon = 126 * rad, olat = 38 * rad;
  const sn = Math.log(Math.cos(slat1) / Math.cos(slat2)) / Math.log(Math.tan(Math.PI / 4 + slat2 / 2) / Math.tan(Math.PI / 4 + slat1 / 2));
  const sf = Math.pow(Math.tan(Math.PI / 4 + slat1 / 2), sn) * Math.cos(slat1) / sn;
  const ro = re * sf / Math.pow(Math.tan(Math.PI / 4 + olat / 2), sn);
  const ra = re * sf / Math.pow(Math.tan(Math.PI / 4 + latitude * rad / 2), sn);
  let theta = longitude * rad - olon;
  if (theta > Math.PI) theta -= 2 * Math.PI;
  if (theta < -Math.PI) theta += 2 * Math.PI;
  return { nx: Math.floor(ra * Math.sin(theta * sn) + 43), ny: Math.floor(ro - ra * Math.cos(theta * sn) + 136) };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300');
  if (req.method !== 'GET') return res.status(405).end();
  const key = process.env.DATA_GO_KR_API_KEY?.trim();
  if (!key) return res.status(503).json({ error: '날씨 연결을 준비하고 있어요.' });
  const date = new Date(Date.now() + 9 * 3600000 - 45 * 60000);
  const dateValue = date.toISOString().slice(0, 10).replaceAll('-', '');
  const hour = String(date.getUTCHours()).padStart(2, '0') + '00';
  const { nx, ny } = grid(36.73189919, 127.0089274);
  const params = new URLSearchParams({ serviceKey: key, pageNo: '1', numOfRows: '100', dataType: 'JSON', base_date: dateValue, base_time: hour, nx: String(nx), ny: String(ny) });
  try {
    const upstream = await fetch(SOURCE + '?' + params, { signal: AbortSignal.timeout(10000) });
    if (!upstream.ok) throw Error('upstream');
    const json = await upstream.json();
    const response = json.response;
    if (response?.header?.resultCode !== '00') throw Error('provider');
    const items = response.body?.items?.item;
    if (!Array.isArray(items) || !items.length) throw Error('empty');
    const values = Object.fromEntries(items.map(item => [item.category, item.obsrValue]));
    if (!Number.isFinite(Number(values.T1H)) || values.T1H == null) throw Error('missing');
    return res.status(200).json({
      location: '송악면 행정복지센터 인근',
      observedAt: dateValue.slice(0, 4) + '-' + dateValue.slice(4, 6) + '-' + dateValue.slice(6, 8) + ' ' + hour.slice(0, 2) + ':00',
      temperature: Number(values.T1H),
      humidity: values.REH == null ? null : Number(values.REH),
      wind: values.WSD == null ? null : Number(values.WSD),
      rain: values.RN1 ?? null
    });
  } catch {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({ error: '기상청 정보를 불러오지 못했어요. 잠시 뒤 다시 확인해 주세요.' });
  }
}
