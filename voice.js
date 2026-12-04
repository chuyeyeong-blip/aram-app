(() => {
  const localOrigin = 'http://127.0.0.1:4381';
  let active = null;
  let status = '버튼을 누르면 아람이 인사드려요.';
  let caption = '';
  const friends = ['서윤', '지호', '유나', '태준'];
  const expressions = [['반가움','😊'],['기쁨','😄'],['경청','🙂'],['걱정','😟'],['위로','😌'],['응원','😃'],['놀람','😮'],['궁금함','🤔'],['차분함','😌'],['고마움','🥰']];
  let friend = '서윤';
  let expression = 0;
  try { const saved = localStorage.getItem('aram-friend'); if (friends.includes(saved)) friend = saved; } catch {}

  window.voicePanel = () => '<section class="panel rf-card"><div class="eyebrow">내 AI 친구</div><h2>함께 이야기할 친구를 골라요</h2><div class="friend-grid">' + friends.map((name, i) => '<button data-friend="' + i + '" aria-pressed="' + (name === friend) + '" ' + (active ? 'disabled' : '') + '><span aria-hidden="true">' + ['😊','🙂','🌼','🌿'][i] + '</span>' + name + '</button>').join('') + '</div><p>친구의 이름을 선택하고 대화를 시작해요. 친구들은 같은 AI 음성을 사용해요.</p><div class="friend-expression"><span aria-hidden="true">'+expressions[expression][1]+'</span><strong>'+expressions[expression][0]+' 표정</strong><button data-expression>다른 표정 보기</button></div><p class="rf-muted">표정은 예시이며 대화 내용을 자동 분석하지 않아요.</p></section><section class="panel rf-card"><div class="eyebrow">실시간 AI 음성 말동무</div><h2>' + esc(friend) + '와 이야기해요</h2><p>인사한 뒤 말하기 버튼을 누르고 편하게 말씀해 주세요. 대화 음성은 OpenAI에 전달돼요.</p><p role="status" id="voice-state">' + esc(status) + '</p>' +
    (location.protocol === 'file:' ? '<a class="primary" href="' + localOrigin + '/#talk">음성 대화 화면 열기</a>' : '<div class="actions"><button class="primary" data-speak ' + (active?.phase === 'ready' ? '' : 'hidden') + '>말하기</button><button class="secondary" data-voice>' + (active ? '대화 끝내기' : '음성 대화 시작') + '</button></div>') +
    '<p id="voice-caption">' + esc(caption) + '</p></section>';

  function message(text) {
    status = text;
    const element = document.querySelector('#voice-state');
    if (element) element.textContent = text;
  }

  function showSpeak(show) {
    const button = document.querySelector('[data-speak]');
    if (button) button.hidden = !show;
  }

  function mute(session) {
    clearTimeout(session.listenTimer);
    if (session.track) session.track.enabled = false;
  }

  function ready(session) {
    if (active !== session || session.phase === 'ready') return;
    clearTimeout(session.responseTimer);
    mute(session);
    session.phase = 'ready';
    message('말씀하시려면 말하기를 눌러 주세요.');
    showSpeak(true);
  }

  function finish(text) {
    const session = active;
    active = null;
    if (session) {
      clearTimeout(session.timer);
      clearTimeout(session.responseTimer);
      clearTimeout(session.listenTimer);
      session.cancel.abort();
      session.stream?.getTracks().forEach(track => track.stop());
      session.pc?.close();
      session.audio.pause();
      session.audio.srcObject = null;
      session.audio.remove();
    }
    showSpeak(false);
    message(text);
    const button = document.querySelector('[data-voice]');
    if (button) button.textContent = '음성 대화 시작';
  }

  function listen(session) {
    if (active !== session || session.phase !== 'ready') return;
    session.phase = 'listening';
    showSpeak(false);
    session.track.enabled = true;
    message('듣고 있어요. 편하게 말씀하세요.');
    session.listenTimer = setTimeout(() => {
      if (active === session && session.phase === 'listening') {
        mute(session);
        session.channel.send(JSON.stringify({ type: 'input_audio_buffer.clear' }));
        ready(session);
      }
    }, 20000);
  }

  function handleEvent(session, event) {
    if (active !== session) return;
    if (event.type === 'error') {
      finish('대화 연결에 문제가 생겼어요. 다시 시작해 주세요.');
    } else if (event.type === 'input_audio_buffer.speech_started' && session.phase === 'listening') {
      clearTimeout(session.listenTimer);
      message('말씀을 듣고 있어요.');
    } else if (event.type === 'input_audio_buffer.speech_stopped' && session.phase === 'listening') {
      mute(session);
      session.phase = 'thinking';
      message('말씀을 생각하고 있어요.');
      session.responseTimer = setTimeout(() => ready(session), 30000);
    } else if (event.type === 'response.created') {
      mute(session);
      session.phase = 'thinking';
      session.audioStarted = false;
      session.playbackEnded = false;
      caption = '';
      const element = document.querySelector('#voice-caption');
      if (element) element.textContent = '';
    } else if (event.type === 'output_audio_buffer.started') {
      session.audioStarted = true;
      message('아람이 이야기하고 있어요.');
    } else if (event.type === 'output_audio_buffer.stopped') {
      session.playbackEnded = true;
      ready(session);
    } else if (event.type === 'response.done') {
      const output = event.response?.output || [];
      const hasAudio = output.some(item => item.content?.some(part => part.type === 'audio' || part.type === 'output_audio'));
      if (session.playbackEnded || (!hasAudio && !session.audioStarted)) ready(session);
      else {
        clearTimeout(session.responseTimer);
        session.responseTimer = setTimeout(() => ready(session), 60000);
      }
    } else if (event.type === 'response.output_audio_transcript.delta') {
      caption += event.delta;
      const element = document.querySelector('#voice-caption');
      if (element) element.textContent = caption;
    }
  }

  async function start() {
    const session = { cancel: new AbortController(), audio: new Audio(), phase: 'connecting' };
    active = session;
    caption = '';
    render();
    message('연결을 준비하고 있어요.');
    try {
      const response = await fetch('/api/ready', { signal: session.cancel.signal });
      if (!(await response.json()).ready) throw Error('음성 서비스 설정을 확인해 주세요.');
      if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) throw Error('마이크를 지원하는 브라우저에서 열어 주세요.');
      message('마이크 사용을 허용해 주세요.');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (active !== session) { stream.getTracks().forEach(track => track.stop()); return; }
      session.stream = stream;
      session.track = stream.getAudioTracks()[0];
      session.track.enabled = false;
      message('아람과 연결하고 있어요.');
      session.timer = setTimeout(() => { if (active === session) finish('연결이 지연됐어요. 다시 시작해 주세요.'); }, 35000);
      const pc = session.pc = new RTCPeerConnection();
      session.audio.autoplay = true;
      session.audio.setAttribute('playsinline', '');
      document.body.append(session.audio);
      pc.ontrack = event => {
        if (active !== session) return;
        session.audio.srcObject = event.streams[0];
        session.audio.play().catch(() => {
          message('소리를 들으려면 아래 버튼을 눌러 주세요.');
          const button = document.createElement('button');
          button.className = 'secondary';
          button.textContent = '음성 재생';
          button.onclick = () => session.audio.play().then(() => button.remove()).catch(() => message('휴대전화의 소리 설정을 확인해 주세요.'));
          document.querySelector('#voice-state')?.after(button);
        });
      };
      pc.onconnectionstatechange = () => {
        if (active === session && ['failed', 'closed'].includes(pc.connectionState)) finish('연결이 끝났어요. 다시 시작할 수 있어요.');
      };
      pc.addTrack(session.track, stream);
      const channel = session.channel = pc.createDataChannel('oai-events');
      channel.onopen = () => {
        if (active !== session) return;
        clearTimeout(session.timer);
        message('아람이 인사할 준비를 하고 있어요.');
        channel.send(JSON.stringify({ type: 'session.update', session: { type: 'realtime', instructions: '당신은 아람의 AI 말동무 ' + friend + '입니다. 따뜻하고 차분한 한국어 존댓말로 어르신의 이야기를 듣고 한 번에 한 가지 질문을 하세요. 사람이나 가족인 척하지 마세요. 대화가 끝난 뒤 기억한다고 말하지 마세요.' } }));
        channel.send(JSON.stringify({ type: 'response.create', response: { instructions: '한국어로 AI 말동무 ' + friend + '라고 짧게 인사하고 오늘 하루가 어땠는지 물으세요.' } }));
        session.responseTimer = setTimeout(() => ready(session), 30000);
      };
      channel.onclose = () => { if (active === session) finish('음성 연결이 끝났어요.'); };
      channel.onmessage = event => { try { handleEvent(session, JSON.parse(event.data)); } catch { finish('대화 연결에 문제가 생겼어요. 다시 시작해 주세요.'); } };
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const result = await fetch('/api/session', { method: 'POST', headers: { 'Content-Type': 'application/sdp' }, body: offer.sdp, signal: session.cancel.signal });
      if (!result.ok) throw Error(await result.text());
      await pc.setRemoteDescription({ type: 'answer', sdp: await result.text() });
    } catch (error) {
      if (active === session) finish(error.name === 'NotAllowedError' ? '마이크 권한을 허용한 뒤 다시 시작해 주세요.' : error.name === 'NotFoundError' ? '마이크를 연결한 뒤 다시 시작해 주세요.' : error.message);
    }
  }

  document.addEventListener('click', event => {
    const choice = event.target.closest('[data-friend]');
    if (event.target.closest('[data-expression]') && !active) { expression = (expression + 1) % expressions.length; render(); }
    else if (choice && !active) {
      friend = friends[Number(choice.dataset.friend)] || friends[0];
      try { localStorage.setItem('aram-friend', friend); } catch {}
      render();
    } else if (event.target.closest('[data-page="talk"]') && location.hash !== '#talk') {
      go('talk');
    } else if (event.target.closest('[data-speak]')) {
      if (active) listen(active);
    } else if (event.target.closest('[data-voice]')) {
      if (active) finish('대화를 끝냈어요. 마이크가 꺼졌어요.');
      else start();
    }
  });

  function leave() { if (active) finish('대화가 끝났어요.'); caption = ''; }
  window.addEventListener('hashchange', () => { if (location.hash !== '#talk') leave(); });
  window.addEventListener('pagehide', leave);
})();
