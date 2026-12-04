export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).end();
  const key = process.env.DATA_GO_KR_API_KEY?.trim();
  if (!key) return res.status(503).send('복지 정보 연결을 준비하고 있어요.');
  const params = new URLSearchParams({ serviceKey: key, pageNo: '1', numOfRows: '20', ctpvNm: '충청남도', sggNm: '아산시' });
  try {
    const result = await fetch('https://apis.data.go.kr/B554287/LocalGovernmentWelfareInformations/LcgvWelfarelist?' + params, { signal: AbortSignal.timeout(10000) });
    if (!result.ok) throw new Error('request failed');
    const xml = await result.text();
    if (xml.length > 1000000 || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('invalid response');
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    return res.status(200).send(xml);
  } catch {
    return res.status(502).send('복지 정보를 불러오지 못했어요.');
  }
}
