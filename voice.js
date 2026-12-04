(() => {
  const origin='http://127.0.0.1:4381';
  let active=null, status='버튼을 누르면 아람이 인사드려요.', caption='';
  window.voicePanel=()=>'<section class="panel rf-card"><div class="eyebrow">실시간 AI 음성 말동무</div><h2>아람과 이야기해요</h2><p>아람은 AI 목소리로 대답해요. 시작하면 마이크 음성이 대화를 위해 OpenAI에 전달돼요.</p><p role="status" id="voice-state">'+esc(status)+'</p>'+(location.protocol==='file:'?'<a class="primary" href="'+origin+'/#talk">음성 대화 화면 열기</a>':'<button class="primary" data-voice>'+ (active?'대화 끝내기':'음성 대화 시작')+'</button>')+'<p id="voice-caption">'+esc(caption)+'</p></section>';
  function message(text){status=text;const el=document.querySelector('#voice-state');if(el)el.textContent=text}
  function finish(text){
    const s=active;active=null;
    if(s){clearTimeout(s.timer);s.cancel.abort();s.stream?.getTracks().forEach(t=>t.stop());s.pc?.close();s.audio.pause();s.audio.srcObject=null;s.audio.remove()}
    message(text);const b=document.querySelector('[data-voice]');if(b)b.textContent='음성 대화 시작';
  }
  async function start(){
    const s={cancel:new AbortController(),audio:new Audio()};active=s;caption='';render();message('연결을 준비하고 있어요.');
    try{
      const ready=await fetch('/api/ready',{signal:s.cancel.signal});
      if(!(await ready.json()).ready)throw Error('음성 서비스 설정을 확인해 주세요.');
      if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection)throw Error('마이크를 지원하는 Chrome 또는 Edge에서 열어 주세요.');
      message('마이크 사용을 허용해 주세요.');
      const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
      if(active!==s){stream.getTracks().forEach(t=>t.stop());return}
      s.stream=stream;message('아람과 연결하고 있어요.');
      s.timer=setTimeout(()=>{if(active===s)finish('연결이 지연됐어요. 다시 시작해 주세요.')},35000);
      const pc=s.pc=new RTCPeerConnection();s.audio.autoplay=true;s.audio.setAttribute('playsinline','');document.body.append(s.audio);
      pc.ontrack=e=>{if(active===s){s.audio.srcObject=e.streams[0];s.audio.play().catch(()=>{message('소리를 들으려면 아래 버튼을 눌러 주세요.');const button=document.createElement('button');button.className='secondary';button.textContent='음성 재생';button.onclick=()=>s.audio.play().then(()=>button.remove()).catch(()=>message('휴대전화의 소리 설정을 확인해 주세요.'));document.querySelector('#voice-state')?.after(button);});}};
      pc.onconnectionstatechange=()=>{if(active===s&&['failed','disconnected','closed'].includes(pc.connectionState))finish('연결이 끝났어요. 다시 시작할 수 있어요.')};
      pc.addTrack(stream.getAudioTracks()[0],stream);
      const dc=pc.createDataChannel('oai-events');
      dc.onopen=()=>{if(active!==s)return;clearTimeout(s.timer);message('연결됐어요. 편하게 말씀하세요.');dc.send(JSON.stringify({type:'response.create',response:{instructions:'한국어로 AI 말동무 아람이라고 짧게 인사하고 오늘 하루가 어땠는지 물으세요.'}}))};
      dc.onclose=()=>{if(active===s)finish('음성 연결이 끝났어요.')};
      dc.onmessage=e=>{if(active!==s)return;const m=JSON.parse(e.data);
        if(m.type==='error'){finish('대화 연결에 문제가 생겼어요. 다시 시작해 주세요.');return}
        if(m.type==='input_audio_buffer.speech_started')message('말씀을 듣고 있어요.');
        if(m.type==='response.created')caption='';
        if(m.type==='response.output_audio_transcript.delta'){caption+=m.delta;const el=document.querySelector('#voice-caption');if(el)el.textContent=caption}
      };
      const offer=await pc.createOffer();await pc.setLocalDescription(offer);
      const r=await fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/sdp'},body:offer.sdp,signal:s.cancel.signal});
      if(!r.ok)throw Error(await r.text());await pc.setRemoteDescription({type:'answer',sdp:await r.text()});
    }catch(e){if(active===s)finish(e.name==='NotAllowedError'?'마이크 권한을 허용한 뒤 다시 시작해 주세요.':e.name==='NotFoundError'?'마이크를 연결한 뒤 다시 시작해 주세요.':e.message)}
  }
  document.addEventListener('click',e=>{if(e.target.closest('[data-page="talk"]') && location.hash!=='#talk'){go('talk');if(!active)start();}else if(e.target.closest('[data-voice]')){if(active)finish('대화를 끝냈어요. 마이크가 꺼졌어요.');else start()}});
  function leave(){if(active)finish('대화가 끝났어요.');caption=''}
  window.addEventListener('hashchange',()=>{if(location.hash!=='#talk')leave()});window.addEventListener('pagehide',leave);
})();

