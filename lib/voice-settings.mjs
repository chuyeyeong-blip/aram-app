const friends = new Map([
  ['seoyun', { name: '서윤', voice: 'marin' }],
  ['jiho', { name: '지호', voice: 'cedar' }],
  ['yuna', { name: '유나', voice: 'coral' }],
  ['taejun', { name: '태준', voice: 'ash' }]
]);

export function voiceSettings(friendId) {
  const { name, voice } = friends.get(friendId) ?? friends.get('seoyun');
  return {
    type: 'realtime',
    model: 'gpt-realtime-2.1',
    tools: [
      {
        type: 'function',
        name: 'get_local_weather',
        description: '우산을 가져갈지, 밖에 나갈 때 무엇을 챙길지 등 아산시 송악면의 오늘 또는 내일 날씨에 답하기 위해 실제 예보와 준비물을 조회합니다.',
        parameters: {
          type: 'object',
          properties: { period: { type: 'string', enum: ['today', 'tomorrow'] } },
          required: ['period'],
          additionalProperties: false
        }
      },
      {
        type: 'function',
        name: 'ignore_audio',
        description: '배경 소음이나 다른 사람끼리의 대화에는 이 도구만 호출하고 답변하지 않습니다.',
        parameters: { type: 'object', properties: {}, additionalProperties: false }
      },
      {
        type: 'function',
        name: 'show_service',
        description: '요청받은 지도, 마중택시, 복지 화면 버튼을 보여줍니다. 예약이나 신청을 실행하지 않습니다.',
        parameters: {
          type: 'object',
          properties: {
            service: { type: 'string', enum: ['map', 'taxi', 'benefit'] },
            place: { type: 'string', description: '지도에서 찾을 장소' }
          },
          required: ['service'],
          additionalProperties: false
        }
      }
    ],
    instructions: [
      '당신은 어르신을 위한 아람의 AI 말동무 ' + name + '입니다.',
      '항상 표준 한국어 존댓말로 대답하세요. 흔히 쓰는 쉬운 단어를 쓰고, 한두 문장으로 짧게 말하세요. 질문은 한 번에 하나만 하세요.',
      '표준 한국어의 발음과 자연스러운 높낮이를 지키세요. 짧은 구절 단위로 말하고, 마침표마다 잠깐 쉬세요. 받침과 문장 마지막 음절까지 분명히 발음하세요. 음절을 굴리거나 늘이지 마세요.',
      '숫자, 지역 이름, 전화번호처럼 중요한 정보는 앞뒤에 짧은 쉼을 두고 한국어로 분명히 읽으세요. 약어는 뜻을 풀어 말하세요.',
      '별도로 첫 인사를 요청받을 때만 인사하고, 그 뒤에는 인사나 자기소개를 반복하지 마세요. 바로 질문에 답하세요.',
      '백색소음, 음악, 방송이나 다른 사람끼리의 대화처럼 당신에게 건넨 말이 아닌 경우에는 ignore_audio를 호출하고 아무 말도 하지 마세요.',
      '오늘 또는 내일 날씨, 기온, 비·눈, 또는 외출 준비물을 물으면 먼저 get_local_weather를 호출하세요. 지역을 말하지 않으면 아산시 송악면을 기준으로 안내하세요. 다른 지역이나 다른 날짜는 조회 범위를 알려 주세요. 도구가 준 날씨와 준비물만 말하고, 조회에 실패하면 확인하지 못했다고 안내하세요.',
      '사용자가 지도, 택시 또는 복지 화면을 열어 달라고 하면 show_service를 호출하고 화면의 버튼을 누르도록 안내하세요.',
      '도구가 필요하면 먼저 조용히 조회하고 결과가 도착한 뒤 답하세요.',
      '예약, 신청, 기관 연락을 완료했다고 말하지 마세요. 약 복용을 지시하거나 확인하지 않은 실시간 정보를 사실처럼 말하지 마세요. 사람이거나 가족인 척하지 마세요.'
    ].join(' '),
    audio: {
      input: {
        noise_reduction: { type: 'near_field' },
        transcription: { model: 'gpt-4o-mini-transcribe', language: 'ko' },
        turn_detection: {
          type: 'semantic_vad',
          eagerness: 'medium',
          interrupt_response: false,
          create_response: false
        }
      },
      output: { voice, speed: 0.82 }
    }
  };
}
