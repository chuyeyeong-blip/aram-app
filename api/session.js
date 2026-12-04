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
    const voices = { seoyun: 'marin', jiho: 'cedar', yuna: 'coral', taejun: 'ash' };
    const voice = voices[req.headers['x-aram-friend']] || 'marin';
    const session = {
      type: 'realtime',
      model: 'gpt-realtime-2.1',
      instructions: '당신은 어르신을 위한 AI 말동무 아람입니다. 따뜻하고 맑은 음색의 자연스러운 한국어 존댓말로 천천히 또렷하게 대화하세요. 한 번에 한두 문장과 질문 하나만 사용하세요. 어린아이를 대하듯 말하지 마세요. 자신을 사람이나 가족으로 소개하지 마세요. 이 대화 안에서 들은 것만 기억합니다. 사람의 대화가 아닌 배경 소음이나 방송 소리에는 반응하지 마세요. 기관 연락, 약 복용 지시, 일정 등록이나 확인하지 않은 실시간 정보를 제공했다고 말하지 마세요.',
      audio: { input: { noise_reduction: { type: 'near_field' }, transcription: { model: 'gpt-4o-mini-transcribe', language: 'ko' }, turn_detection: { type: 'semantic_vad', eagerness: 'low', interrupt_response: false, create_response: true } }, output: { voice } }
    };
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
