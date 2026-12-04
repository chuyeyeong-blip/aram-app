import { voiceSettings } from '../lib/voice-settings.mjs';

export const config = { api: { bodyParser: false } };
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  const origin = req.headers.origin;
  if (!origin || origin !== `https://${req.headers.host}`) return res.status(403).send('Forbidden');
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return res.status(503).send('음성 서비스 설정을 확인해 주세요.');
  try {
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 65536) return res.status(413).send('연결 요청이 너무 큽니다.');
      chunks.push(chunk);
    }
    const offer = Buffer.concat(chunks).toString('utf8');
    if (!/^v=0\r?\n/.test(offer)) return res.status(400).send('연결 형식을 확인해 주세요.');
    const session = voiceSettings(req.headers['x-aram-friend']);
    const form = new FormData();
    form.set('sdp', offer);
    form.set('session', JSON.stringify(session));
    const response = await fetch('https://api.openai.com/v1/realtime/calls', {
      method: 'POST', headers: { Authorization: 'Bearer ' + key }, body: form,
      signal: AbortSignal.timeout(25000)
    });
    if (!response.ok) return res.status(response.status).send('음성 연결에 실패했어요. 잠시 뒤 다시 시도해 주세요.');
    res.setHeader('Content-Type', 'application/sdp');
    return res.status(200).send(await response.text());
  } catch {
    return res.status(502).send('음성 연결에 실패했어요. 잠시 뒤 다시 시도해 주세요.');
  }
}
