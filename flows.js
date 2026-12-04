/* Resident journeys share the home shell, spoken guidance and navigation. */
(() => {
  const initial = { waiting:false, conversation:[], memory:false, topic:'', story:'', local:-1, meal:false, dose:false, schedule:'', scan:false, place:'', period:'오전', lesson:0, course:'', benefit:false };
  const state = {...initial};
  const icons = {talk:'◉',news:'▤',local:'⌂',med:'✚',weather:'☀',travel:'↔',benefit:'✿',learn:'▦'};
  const titles = {talk:'아람과 이야기',news:'AI 세상 알림장',local:'우리 동네 소식',med:'식사와 복약',weather:'날씨 알려주기',travel:'교통과 의료버스',benefit:'나의 복지 혜택',learn:'디지털 배움터'};
  const tag = s => '<span class="rf-tag">'+esc(s)+'</span>';
  const btn = (label, action, primary=false) => '<button type="button" class="'+(primary?'primary':'secondary')+'" data-r="'+action+'">'+label+'</button>';
  const read = s => '<button type="button" class="secondary" data-r="read" data-say="'+esc(s)+'">소리로 듣기</button>';
  const row = (label,value) => '<div class="rf-row"><span>'+label+'</span><strong>'+value+'</strong></div>';
  const block = (label,title,body,actions='') => '<section class="panel rf-card"><div class="eyebrow">'+label+'</div><h2>'+title+'</h2>'+body+(actions?'<div class="actions">'+actions+'</div>':'')+'</section>';
  const choices = (items,chosen,prefix) => '<div class="rf-choices">'+items.map((x,i)=>'<button type="button" data-r="'+prefix+i+'" aria-pressed="'+(chosen===x)+'">'+x+'</button>').join('')+'</div>';
  const stories=[
    ['사회 변화','복지 소식을 먼저 받는 방법','복지멤버십에 가입하면 내 상황에 맞을 수 있는 복지 서비스를 안내받을 수 있어요.','복지멤버십은 받을 가능성이 있는 제도를 찾아 알려주는 서비스예요. 실제 지원 여부는 신청 후 심사를 거쳐 정해져요.','복지로','https://www.bokjiro.go.kr/ssis-tbu/cms/pc/news/promotion/1304825_1118.html'],
    ['생활 지식','문자 속 링크, 누르기 전에','택배나 가족을 사칭한 문자가 오면 먼저 보낸 사람을 따로 확인해 보세요.','문자에 적힌 번호 대신 평소 저장해 둔 가족 번호나 직접 찾은 공식 연락처로 확인하는 방법이에요.','생활 안전 학습 예시','']
  ];
  const localItems=()=>[...(window.notices||[]), '마을회관에서 함께하는 점심','복지관 스마트폰 교실'];
  const localText=i=>{
    const added=(window.notices||[]).length;
    return i<added?'담당자가 등록한 새 동네 소식이에요.':i===added?'6월 12일 금요일 낮 12시, 송악면 마을회관에서 이웃과 함께 식사하는 일정이에요.':'6월 15일 월요일 오후 2시, 복지관에서 스마트폰 글씨를 키우는 방법을 연습해요.';
  };
  const courses={
    '스마트폰 글씨 키우기':['휴대전화에서 톱니바퀴 모양의 ‘설정’을 열어 보세요.','설정의 검색 칸에 ‘글자 크기’를 입력하고 결과를 누르세요. 기기마다 메뉴 이름은 조금씩 달라요.','글자 크기 막대를 큰 쪽으로 옮기고, 예시 문장이 편안하게 읽히는지 살펴보세요.'],
    '키오스크로 주문하기':['화면에서 ‘주문하기’를 찾아 누르세요.','원하는 메뉴와 수량을 고르고 ‘담기’를 누르세요.','주문 목록과 금액을 확인하고, 맞으면 결제 방법을 선택하세요.'],
    '의심스러운 문자 확인하기':['문자를 잠시 멈춰 읽어 보세요. 누가 어떤 이유로 연락했는지 살펴보세요.','문자에 있는 링크를 열기 전에 평소 저장한 번호로 보낸 사람에게 따로 확인하세요.','보낸 사람을 확인할 수 없다면 답장을 보내지 않고 주변에 도움을 요청하세요.']
  };
  const places=['보건소','온양온천역','의료버스','마중택시'];
  function talk(){
    if(window.voicePanel)return window.voicePanel();
    const last=state.conversation.map(([who,t])=>'<div class="rf-bubble '+(who==='순자님'?'mine':'')+'"><small>'+who+'</small><p>'+esc(t)+'</p></div>').join('');
    return block('말동무 · 음성 체험',state.waiting?'순자님 이야기를 기다려요':'오늘은 어떤 이야기를 나눌까요?', '<div class="rf-voice '+(state.waiting?'on':'')+'" aria-hidden="true">'+Array.from({length:19},(_,i)=>'<i style="--bar:'+([22,30,44,26,52,66,40,54,76,90,64,46,72,54,36,48,30,40,22][i])+'%"></i>').join('')+'</div><p>'+ (state.waiting?'대기 중이에요. 아래 문장을 선택해 아람을 불러 보세요.':'한 번 시작하면 대화가 끝난 뒤에도 아람이 다음 부름을 기다려요.')+'</p><p class="rf-muted">음성 대기와 목소리 확인은 예시 문장으로 체험합니다.</p>',btn(state.waiting?'음성 대기 끝내기':'음성 대기 시작', 'wait',!state.waiting))+
      (state.waiting?block('대화', '아람아, 이야기하자',last+'<div class="rf-choices">'+['옛날 장터 이야기하자','오늘 기분을 나누고 싶어','생활에 도움이 필요해'].map((x,i)=>btn(x,'chat'+i)).join('')+'</div>',state.conversation.length?read(state.conversation.at(-1)[1]):''):'')+
      block('나의 선택','관심사를 기억할까요?', '<p>동의하면 이 체험을 하는 동안 다음 대화에 관심사를 반영해요.</p>'+(state.topic?'<p>기억한 관심사 · '+esc(state.topic)+'</p>':''),btn(state.memory?'기억 동의 해제':'관심사 기억에 동의','memory'));
  }
  function news(){
    if(state.story==='')return block('6월 12일 · 추천 읽을거리','오늘의 알림장',stories.map((v,i)=>'<button class="rf-item" data-r="story'+i+'"><small>'+v[0]+'</small><strong>'+v[1]+'</strong><span>'+v[2]+'</span></button>').join(''));
    const v=stories[+state.story];
    return block(v[0],v[1],'<p class="rf-lead">'+v[2]+'</p>'+(state.more?'<aside class="rf-note">'+v[3]+'</aside>':'')+'<p class="rf-muted">'+(v[5]?'<a href="'+v[5]+'" target="_blank" rel="noopener">출처 · '+v[4]+'</a>':v[4])+'</p>',read(v[2]+(state.more?v[3]:''))+btn(state.more?'짧게 보기':'조금 더 쉽게 설명해 줘','more')+btn('다른 소식 보기','stories'));
  }
  function local(){
    const list=localItems(),i=state.local;
    if(i>=0&&list[i])return block('아산시 송악면 · 동네 알림',esc(list[i]),'<p>'+esc(localText(i))+'</p><p class="rf-muted">목업용 기관 공지</p>',read(list[i]+'. '+localText(i))+btn('소식 목록','localback'));
    return block('아산시 송악면','내가 사는 동네의 소식',list.map((s,i)=>'<button class="rf-item" data-r="local'+i+'"><small>'+ (i<(window.notices||[]).length?'기관 새 공지':'마을 일정 예시')+'</small><strong>'+esc(s)+'</strong></button>').join(''));
  }
  function med(){
    let summary=row('오늘 식사',state.meal?'기록 완료':'아직 확인 전')+row('복약 일정',state.schedule?esc(state.schedule):'등록 전')+row('오늘 복약',state.dose?'기록 완료':'아직 확인 전');
    let scan=state.scan?'<div class="rf-note"><strong>예시 약봉투에서 읽은 내용</strong><p>‘아침 식사 후’</p><label for="rf-time">내 약봉투와 대조한 복용 시간·방법</label><input id="rf-time" value="'+esc(state.schedule||'아침 식사 후')+'" maxlength="80"></div>':'<p>예시 사진에서 읽은 복용 시간과 방법을 직접 확인한 뒤 등록해요.</p>';
    return block('순자님의 생활 기록','오늘 식사하셨나요?',summary,btn(state.meal?'식사 기록 취소':'식사했어요','meal',!state.meal)+(state.schedule?btn(state.dose?'복약 기록 취소':'약 먹었어요','dose',!state.dose):''))+
      block('약봉투 확인','내 복약 일정',scan,state.scan?btn('내용 확인하고 등록','schedule',true)+btn('취소','unscan'):btn(state.schedule?'복약 일정 수정':'예시 약봉투 읽기','scan',true))+
      (state.schedule?block('음성 안내 예시','등록한 지침 다시 듣기','<p>순자님, 등록한 복용 방법은 ‘'+esc(state.schedule)+'’예요.</p>',read('순자님, 등록한 복용 방법은 '+state.schedule+'예요.')):'');
  }
  let weatherData = null, weatherLoading = false, weatherError = '';
  async function loadWeather() {
    if (weatherLoading) return;
    weatherLoading = true;
    weatherError = '';
    render();
    try {
      const response = await fetch('/api/weather', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || '날씨 정보를 불러오지 못했어요.');
      weatherData = data;
    } catch (error) {
      weatherError = error.message || '날씨 정보를 불러오지 못했어요.';
    } finally {
      weatherLoading = false;
      if (location.hash === '#weather') render();
    }
  }
  function weather(){
    const officialLink = '<p><a href="https://www.weather.go.kr/" target="_blank" rel="noopener">기상청 날씨누리</a></p>';
    if (!weatherData) {
      const status = weatherLoading ? '날씨를 불러오고 있어요.' : weatherError || '송악면 날씨와 챙길 물건을 알려드려요.';
      return block('아산시 송악면', '오늘 날씨', '<p role="status">' + esc(status) + '</p>' + officialLink, weatherLoading ? '' : btn('날씨 확인하기', 'refreshWeather', true));
    }
    const d = weatherData;
    const temperature = '<div class="rf-forecast"><strong>' + esc(d.temperature) + '°</strong><div>' + (d.observed ? '현재 기온' : '시간대 예보 기온') + '</div></div>';
    const rain = d.rainText ? '<p>' + esc(d.rainText) + '</p>' : '';
    const license = d.licenseUrl ? ' · <a href="' + esc(d.licenseUrl) + '" target="_blank" rel="noopener">CC BY 4.0</a> · 아람이 요약했어요.' : '';
    const attribution = '<p class="rf-muted">' + esc(d.observedAt) + ' 기준 · <a href="' + esc(d.sourceUrl) + '" target="_blank" rel="noopener">' + esc(d.source) + '</a>' + license + '</p>';
    const status = weatherError || (weatherLoading ? '날씨를 갱신하고 있어요.' : '');
    return block(esc(d.location), '오늘 날씨', temperature + rain + '<p><strong>' + esc(d.advice) + '</strong></p>' + attribution + (status ? '<p role="status">' + esc(status) + '</p>' : '') + officialLink, read(d.speech) + (weatherLoading ? '' : btn('다시 확인', 'refreshWeather')));
  }
  function taxi(){
    const destination = esc(state.taxiDestination || '');
    if (state.taxiStep === 'requested') return block('마중택시 · 호출 체험', '호출을 체험했어요', '<p>실제 택시는 배차되지 않았어요.</p>' + row('목적지', destination) + '<p>실제 이용 가능 여부와 배차는 담당 기관에 확인해 주세요.</p>', btn('다시 입력하기', 'taxiEdit') + btn('다른 교통수단 보기', 'taxiBack'));
    if (state.taxiStep === 'confirm') return block('마중택시 · 호출 체험', '목적지를 확인해 주세요', row('도착 장소', destination) + '<p>호출 화면을 체험할 수 있어요. 실제 호출은 진행되지 않습니다.</p>', btn('호출 체험하기', 'taxiRequest', true) + btn('목적지 수정', 'taxiEdit'));
    return block('마중택시 · 호출 체험', '어디까지 가시나요?', '<p>가고 싶은 장소나 주소를 입력해 주세요.</p><div class="rf-note"><label for="taxi-destination">도착 장소</label><input id="taxi-destination" maxlength="100" value="' + destination + '" placeholder="예: 아산시 보건소" autocomplete="off"></div><p class="rf-muted">목적지를 확인한 다음 호출을 체험합니다.</p>', btn('목적지 확인', 'taxiConfirm', true) + btn('다른 교통수단 보기', 'taxiBack'));
  }
  function travel(){
    if (state.travelPlan) return block('방문 준비표 · 체험', '어디서 출발하시나요?', '<p>가는 길과 돌아오는 길을 함께 확인해요.</p><div class="rf-note"><label for="plan-village">출발 마을</label><select id="plan-village"><option value="송악면 강당리" '+(state.planVillage==='송악면 강당리'?'selected':'')+'>송악면 강당리</option><option value="도고면 기곡1리" '+(state.planVillage==='도고면 기곡1리'?'selected':'')+'>도고면 기곡1리</option></select><label for="plan-destination">갈 곳</label><input id="plan-destination" value="'+esc(state.planDestination||'')+'" placeholder="예: 보건소"><label for="plan-time">방문 희망 시간</label><input id="plan-time" value="'+esc(state.planTime||'')+'" placeholder="예: 월요일 오전 10시"><label for="plan-return">돌아올 희망 시간</label><input id="plan-return" value="'+esc(state.planReturn||'')+'" placeholder="예: 오후 2시"><label for="plan-walk">걸을 수 있는 정도</label><select id="plan-walk"><option>가까운 거리만 걸을 수 있어요</option><option '+(state.planWalk==='도움 없이 걸을 수 있어요'?'selected':'')+'>도움 없이 걸을 수 있어요</option><option '+(state.planWalk==='이동할 때 도움이 필요해요'?'selected':'')+'>이동할 때 도움이 필요해요</option></select></div><p class="rf-muted">운행과 귀가편은 확인이 필요해요. 실제 예약은 되지 않아요.</p>',btn('준비표 만들기','planMake',true)+btn('교통 안내로','planBack'))+(state.planReady?block('문의 준비','이렇게 물어보세요','<p>'+esc(state.planVillage)+'에서 '+esc(state.planDestination)+'에 '+esc(state.planTime)+'에 가고, '+esc(state.planReturn)+'에 돌아오고 싶어요. '+esc(state.planWalk)+'. 이용 가능한 차편이 있나요?</p><p>송악면 041-537-3611 · 도고면 041-537-3691</p><a href="tel:'+(state.planVillage==='도고면 기곡1리'?'0415373691':'0415373611')+'">행정복지센터에 전화하기</a> · <a href="https://www.asan.go.kr/main/upload_data/m_ebook/o0xuk1yb.pdf" target="_blank" rel="noopener">2025년 마중택시 시범운행 공지</a>',btn('준비표 내려받기','planDownload')):'');
    if (state.place === '마중택시') return taxi();
    const trips=[
      ['보건소 가는 시내버스','마을회관 앞에서 타고 보건소 앞에서 내려요.','오전 9시 20분','마을회관 앞 → 보건소 앞'],
      ['온양온천역 가는 시내버스','마을회관 앞에서 타고 온양온천역 앞에서 내려요.','오전 10시 10분','마을회관 앞 → 온양온천역'],
      ['찾아오는 의료버스','방문 일정을 확인한 뒤 마을회관으로 오세요.','6월 18일 오전 10시','송악면 마을회관'],
      ['마중택시 이용 상담','이용 대상 마을과 배차 가능 여부를 먼저 확인해요.','담당자에게 확인','우리 마을 대상 여부 상담']
    ];
    const v=trips[places.indexOf(state.place)];
    return block('아산시 송악면 · 이동 안내','어디로 가고 싶으세요?', '<p>말할 목적지나 이용할 서비스를 골라 보세요.</p>'+choices(places,state.place,'place'))+
    (v?block('경로와 일정 · 예시',v[0],'<p>'+v[1]+'</p>'+row('시간',v[2])+row('장소',v[3])+'<p class="rf-muted">화면 체험용 정보입니다. 실제 운행은 기관에 확인하세요.</p>',read(v.join('. '))+btn('담당자에게 문의','care')):'')+block('출발과 귀가','방문 준비표 만들기','<p>출발 마을과 돌아올 시간을 적고 차편을 문의해요.</p>',btn('방문 준비표 열기','planOpen',true));
  }
  let welfareItems = null, welfareError = '', welfareLoading = false;
  async function loadWelfare() {
    if (welfareLoading) return;
    welfareLoading = true; welfareError = ''; render();
    try {
      const response = await fetch('/api/welfare', { cache: 'no-store' });
      if (!response.ok) throw new Error('공공 복지 정보를 불러오지 못했어요. 잠시 뒤 다시 확인해 주세요.');
      const doc = new DOMParser().parseFromString(await response.text(), 'application/xml');
      const code = doc.querySelector('resultCode')?.textContent?.trim();
      if (doc.querySelector('parsererror') || (code && !['00', '0', '000'].includes(code))) throw new Error('공공 복지 정보를 불러오지 못했어요.');
      welfareItems = Array.from(doc.querySelectorAll('servList')).map(item => ({ title: item.querySelector('servNm')?.textContent?.trim() || '', summary: item.querySelector('servDgst')?.textContent?.trim() || '' })).filter(item => item.title);
    } catch (error) { welfareError = error.message || '공공 복지 정보를 불러오지 못했어요.'; }
    finally { welfareLoading = false; if (location.hash === '#benefit') render(); }
  }
  function benefit(){
    return '<section class="welfare-hero"><span class="welfare-kicker">순자님을 위한 복지 안내</span><h2>필요한 도움,<br>함께 찾아봐요</h2><p>어려운 복지 정보도<br>하나씩 살펴볼 수 있어요.</p><div class="welfare-bloom" aria-hidden="true">✿</div></section>'+
      '<h2 class="welfare-section-title">어떤 도움이 필요하세요?</h2><div class="welfare-links">'+
      '<a class="welfare-link" href="https://www.bokjiro.go.kr/" target="_blank" rel="noopener"><span class="welfare-icon">✚</span><span><strong>복지로 둘러보기</strong><small>복지 혜택 찾기와 신청</small></span><span aria-hidden="true">›</span></a>'+
      '<a class="welfare-link" href="tel:129"><span class="welfare-icon green">☎</span><span><strong>129 복지 상담 전화</strong><small>보건복지상담센터 연결</small></span><span aria-hidden="true">›</span></a>'+
      '<a class="welfare-link" href="tel:0415373613"><span class="welfare-icon gold">⌂</span><span><strong>송악면 복지 담당자</strong><small>노인복지·보건복지 상담</small></span><span aria-hidden="true">›</span></a></div>'+
      block('공공데이터 · 아산시','우리 지역 복지 서비스', welfareLoading ? '<p>복지 정보를 불러오고 있어요.</p>' : welfareError ? '<p>'+esc(welfareError)+'</p>' : welfareItems ? (welfareItems.length ? welfareItems.map(item=>'<div class="rf-item"><strong>'+esc(item.title)+'</strong>'+(item.summary?'<span>'+esc(item.summary)+'</span>':'')+'</div>').join('') : '<p>조회된 복지 서비스가 없어요.</p>') : '<p>복지로에 등록된 아산시 복지 서비스를 확인해요.</p>', welfareLoading ? '' : btn(welfareItems?'다시 확인':'복지 정보 불러오기','loadWelfare',true))+
      block('복지로 공식 안내','맞춤형 급여 안내','<p>가입하면 받을 가능성이 있는 복지서비스를 안내받을 수 있어요. 실제 지원 여부는 신청 후 확인해요.</p>', '<a class="primary welfare-action" href="'+stories[0][5]+'" target="_blank" rel="noopener">신청 방법 알아보기</a>')+
      '<p class="rf-muted">전화 버튼은 기기의 전화 앱을 엽니다. 상담이 자동으로 접수되지는 않아요.</p>';
  }
  function learn(){
    const names=Object.keys(courses);
    if(!state.course)return block('한 단계씩 배우기','무엇을 연습해 볼까요?',names.map((v,i)=>'<button class="rf-item" data-r="course'+i+'"><strong>'+v+'</strong><span>3단계로 연습하기</span></button>').join(''));
    const steps=courses[state.course],i=state.lesson;
    if(i===steps.length)return block('학습 완료',state.course+' 연습을 마쳤어요.','<p>필요할 때 언제든 다시 볼 수 있어요.</p>',btn('다른 주제 고르기','courses',true)+btn('처음부터 연습','restart'));
    return block('디지털 배움터 · '+(i+1)+' / '+steps.length,state.course,'<div class="rf-progress" aria-hidden="true"><i style="width:'+((i+1)/3*100)+'%"></i></div><p class="rf-lead">'+steps[i]+'</p>',btn(i===2?'연습 마치기':'해봤어요, 다음 단계','next',true)+read(steps[i])+btn(i?'이전 단계':'다른 주제','prev')) ;
  }
  const pages={talk,news,local,med,weather,travel,benefit,learn};
  window.openAramTaxi = () => { state.place = '마중택시'; state.taxiStep = ''; go('travel'); };
  window.resident=id=> pages[id]?'<article class="rf-flow">'+(id==='talk'?'':'<div class="rf-heading"><span class="rf-icon" aria-hidden="true">'+icons[id]+'</span><h1>'+titles[id]+'</h1></div>')+pages[id]()+'</article>':'';
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-r]');if(!el)return;
    const key=el.dataset.r;
    if(key==='refreshWeather'){loadWeather();return}
    if(key==='loadWelfare'){loadWelfare();return}
    if(key==='read'){speak(el.dataset.say);return}
    if(key==='care'){go('care');return}
    if(key==='wait')state.waiting=!state.waiting;
    if(key==='memory'){state.memory=!state.memory;if(!state.memory)state.topic=''}
    if(key.startsWith('chat')){
      const n=Number(key.slice(4));if(n===2){go('care');return}
      const say=n?'오늘 기분을 나누고 싶어':'옛날 장터 이야기하자';
      const answer=n?(state.topic?'지난번에 좋아하신 장터 이야기가 생각나요. 오늘 마음은 어떠세요?':'오늘 마음에 남은 일이 있으세요? 천천히 들려주세요.'):'장터에 가면 가장 먼저 어떤 소리가 들렸나요? 순자님의 추억을 듣고 싶어요.';
      if(!n&&state.memory)state.topic='옛날 장터 이야기';
      state.conversation.push(['순자님',say],['아람',answer]);speak(answer);
    }
    if(/^story\d+$/.test(key)){state.story=key.slice(5);state.more=false}
    if(key==='stories')state.story='';
    if(key==='more')state.more=!state.more;
    if(/^local\d+$/.test(key))state.local=Number(key.slice(5));
    if(key==='localback')state.local=-1;
    if(key==='meal')state.meal=!state.meal;
    if(key==='dose')state.dose=!state.dose;
    if(key==='scan')state.scan=true;
    if(key==='unscan')state.scan=false;
    if(key==='schedule'){const input=document.getElementById('rf-time');if(!input.value.trim()){input.setCustomValidity('복용 시간과 방법을 입력하세요.');input.reportValidity();input.oninput=()=>input.setCustomValidity('');return}state.schedule=input.value.trim();state.scan=false}
    if(key.startsWith('period'))state.period=['오전','낮','오후'][Number(key.slice(6))];
    if(key.startsWith('place')){state.place=places[Number(key.slice(5))];state.taxiStep='';}
    if(key==='taxiConfirm'){
      const input=document.getElementById('taxi-destination');
      if(!input.value.trim()){input.setCustomValidity('도착 장소를 입력해 주세요.');input.reportValidity();input.oninput=()=>input.setCustomValidity('');return}
      state.taxiDestination=input.value.trim();state.taxiStep='confirm';
    }
    if(key==='taxiRequest')state.taxiStep='requested';
    if(key==='taxiEdit')state.taxiStep='';
    if(key==='taxiBack'){state.place='';state.taxiStep='';}
    if(key==='planOpen')state.travelPlan=true;
    if(key==='planBack')state.travelPlan=false;
    if(key==='planMake'){
      const get=id=>document.getElementById(id).value.trim();
      state.planVillage=get('plan-village');state.planDestination=get('plan-destination');state.planTime=get('plan-time');state.planReturn=get('plan-return');state.planWalk=get('plan-walk');
      if(!state.planDestination||!state.planTime||!state.planReturn){const input=document.getElementById(!state.planDestination?'plan-destination':!state.planTime?'plan-time':'plan-return');input.setCustomValidity('이 항목을 입력해 주세요.');input.reportValidity();input.oninput=()=>input.setCustomValidity('');return}
      state.planReady=true;
    }
    if(key==='planDownload'){
      const text='아람 방문 준비표\n출발: '+state.planVillage+'\n목적지: '+state.planDestination+'\n방문: '+state.planTime+'\n귀가: '+state.planReturn+'\n이동: '+state.planWalk+'\n차편과 귀가편은 담당 기관에 확인해 주세요.';
      const url=URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/plain;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download='아람-방문준비표.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
    }
    if(key==='benefit')state.benefit=!state.benefit;
    if(/^course\d+$/.test(key)){state.course=Object.keys(courses)[Number(key.slice(6))];state.lesson=0}
    if(key==='next')state.lesson++;
    if(key==='prev'){if(state.lesson)state.lesson--;else state.course=''}
    if(key==='restart')state.lesson=0;
    if(key==='courses')state.course='';
    render();
  });
  const style=document.createElement('style');style.textContent=`
.rf-flow{max-width:56rem;margin:auto}.rf-heading{display:flex;align-items:center;gap:1rem;margin:1rem 0 1.5rem}.rf-heading h1{margin:0;line-height:1.25;font-size:clamp(2rem,4vw,3rem)}.rf-icon{background:#ffd6b9;color:#522d26;width:3.25rem;height:3.25rem;display:grid;place-items:center;border-radius:1rem;font-size:1.65rem}.rf-card{margin-bottom:1.25rem;padding:clamp(1.25rem,3vw,2.25rem);background:#fffdfa;border:1px solid #d6c9ba;border-radius:1.4rem;color:#302825}.rf-card h2{font-size:clamp(1.55rem,3vw,2.1rem);margin:.4em 0;line-height:1.4}.rf-card p,.rf-item span,.rf-row,.rf-card input{font-size:1.25rem;line-height:1.65}.rf-card .actions,.rf-choices{display:flex;gap:.65rem;flex-wrap:wrap;margin-top:1rem}.rf-card button{min-height:3.5rem}.rf-choices button,.rf-card .secondary{background:#fffaf3;color:#302825;border:1px solid #867568;border-radius:.85rem;padding:.65rem 1rem;font:inherit;font-weight:650;cursor:pointer}.rf-choices button[aria-pressed=true]{background:#4b5940;color:white}.rf-item{appearance:none;text-align:left;width:100%;display:grid;gap:.3rem;background:transparent;color:inherit;border:0;border-top:1px solid #d6c9ba;padding:1rem 0;cursor:pointer}.rf-item strong{font-size:1.45rem}.rf-item small,.rf-bubble small,.rf-muted{color:#5b5149}.rf-item small,.rf-bubble small,.rf-card .rf-muted{font-size:1.05rem}.rf-item:hover strong{text-decoration:underline}.rf-note,.rf-bubble,.rf-forecast{background:#fae6d5;border-radius:1rem;padding:1.2rem;margin:1rem 0}.rf-note label,.rf-note input{display:block;width:100%}.rf-note input{margin-top:.5rem;padding:.7rem;border:2px solid #715a50;border-radius:.6rem;box-sizing:border-box}.rf-row{display:flex;gap:1rem;justify-content:space-between;border-bottom:1px solid #dbd0c3;padding:.75rem 0;align-items:baseline}.rf-row strong{text-align:right}.rf-card .rf-lead{font-size:1.5rem}.rf-forecast{background:#f9e5af;display:flex;gap:1.25rem;align-items:center}.rf-forecast strong{font-size:4rem;line-height:1.2}.rf-voice{display:flex;gap:5px;justify-content:center;align-items:center;height:90px;background:#f8e5d7;border-radius:1rem}.rf-voice i{display:block;width:6px;border-radius:5px;height:var(--bar);background:#a4523c;transform:scaleY(.45)}.rf-voice.on i{transform:scaleY(.9)}.rf-bubble p{margin:.25rem 0}.rf-bubble.mine{background:#eef0e6;margin-left:10%}.rf-progress{height:.7rem;background:#ebe6d9;border-radius:1rem;margin:1.2rem 0;overflow:hidden}.rf-progress i{display:block;height:100%;background:#60774a}.rf-card a{color:#473c31;text-decoration:underline}.rf-flow :focus-visible{outline:3px solid #304b40;outline-offset:3px}@media(max-width:480px){.rf-row{flex-wrap:wrap}.rf-row strong{text-align:left}.rf-card .actions button{flex:1 1 100%}}
`;document.head.append(style);
})();

