const icons={home:'M3 10l9-7 9 7v10h-6v-6H9v6H3z',talk:'M5 3h14a2 2 0 012 2v10a2 2 0 01-2 2h-7l-6 4v-4H5a2 2 0 01-2-2V5a2 2 0 012-2z M8 10h.01 M12 10h.01 M16 10h.01',mic:'M9 6a3 3 0 016 0v6a3 3 0 01-6 0z M5 11a7 7 0 0014 0 M12 18v4 M8 22h8',news:'M3 5h18v15H3z M6 9h5v4H6z M14 9h4 M14 13h4 M6 16h12',local:'M3 20V9l5-4 5 4v11 M13 10l4-3 4 3v10 M1 20h22 M7 20v-5h3v5',care:'M12 20S2 14 3 8a5 5 0 019-2 5 5 0 019 2c1 6-9 12-9 12z',med:'M4 7v5a8 8 0 0016 0V7z M2 7h20 M8 3v1 M13 2v2 M6 21h12',weather:'M8 16a6 6 0 1110-2 M2 12h2 M18 5l2-2 M11 1v3 M3 4l2 2 M6 21h12a3 3 0 000-6 5 5 0 00-9 1 3 3 0 00-3 5z',travel:'M5 5q0-3 3-3h8q3 0 3 3v13H5z M5 11h14 M7 18v3 M17 18v3 M8 15h1 M15 15h1',benefit:'M3 9h18v4H3z M5 13v8h14v-8 M12 9v12 M12 9C2 9 6-2 12 9c6-11 10 0 0 0z',learn:'M2 4q5-2 10 2 5-4 10-2v15q-5-2-10 2-5-4-10-2z M12 6v15',admin:'M3 21h18 M5 19V8h14v11 M2 8l10-6 10 6z M9 11v5 M15 11v5',status:'M5 4h14v17H5z M8 9h8 M8 13h8 M8 17h5',pin:'M12 22S4 14 4 9a8 8 0 1116 0c0 5-8 13-8 13z M10 9a2 2 0 104 0 2 2 0 10-4 0',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'};
icons.profile='M12 12a4 4 0 100-8 4 4 0 000 8z M4 21a8 8 0 0116 0';
function icon(k){return '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'}
const features={talk:['AI 말동무','안부와 추억 이야기'],news:['세상 알림장','어려운 소식도 쉽게'],local:['우리 동네 소식','마을 행사와 일정'],care:['돌봄 연결','담당자에게 도움 요청'],med:['식사와 복약','식사 확인과 약 알림'],weather:['날씨 알려주기','우리 동네 날씨 확인'],travel:['교통·의료버스','갈 곳과 이동 방법'],benefit:['맞춤 복지','내게 맞는 지원 찾기'],learn:['생활 배움터','휴대전화와 생활 지식'],profile:['마이페이지','내 정보와 알림 설정'],admin:['공공 담당자','요청 관리와 소식 등록'],status:['요청 진행 상황','담당자 답변 확인']};
function esc(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function speak(text){const s=document.querySelector('#speech-status');if(!window.speechSynthesis){s.textContent='이 브라우저에서는 화면 글로 확인해 주세요.';return}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='ko-KR';u.rate=.87;u.onerror=e=>{if(!['interrupted','canceled'].includes(e.error)){s.textContent='음성을 재생할 수 없어요. 화면 글로 확인해 주세요.'}};speechSynthesis.speak(u)}
function go(id){if(location.hash.slice(1)===id)render();else location.hash=id}
let enlarged=false;
function ico(k){let green=['weather','travel','benefit','local'].includes(k);return '<span class="ico" '+(green?'style="--t:#e5ebdf;--c:#395c49"':'')+'>'+icon(k)+'</span>'}
function svc(k){return '<button class="svc" data-page="'+k+'">'+ico(k)+'<span><strong>'+features[k][0]+'</strong><small>'+features[k][1]+'</small></span></button>'}
function entry(k,time,name){return '<button class="entry" data-page="'+k+'">'+ico(k)+'<span><small>'+time+'</small><strong>'+name+'</strong></span></button>'}
function home(){
  return '<div class="heading"><div class="eyebrow">송악면 · 체험 화면</div><h1>'+esc(window.aramName())+'님, 반가워요.</h1></div><section class="hero"><div class="scene" aria-hidden="true"><div class="ring"></div><div class="fruit"><i class="eyes"></i><i class="smile"></i></div></div><div class="eyebrow">AI 말동무</div><h2>아람이랑<br>이야기해요</h2><button class="primary" data-page="talk">'+icon('mic')+'말동무 열기</button></section><div class="headerline sectiontitle"><h2>오늘 챙길 일</h2></div><div class="schedule">'+entry('med','낮 12시','점심 식사 확인')+entry('weather','나가기 전','날씨 살펴보기')+'</div><button class="all-services" data-page="menu">'+icon('grid')+'생활 도우미 전체 보기</button>'
}
function render(){
  const route=location.hash.slice(1)||'talk';
  const id=route==='menu'||Object.hasOwn(features,route)?route:'home';
  const tab=['home','talk','care'].includes(id)?id:'menu';
  const tabs=[['home','home','홈'],['talk','talk','말동무'],['care','care','돌봄'],['menu','grid','전체']];
  document.querySelector('#rail').innerHTML=tabs.map(([key,symbol,label])=>'<button data-page="'+key+'" '+(tab===key?'class="sel" aria-current="true"':'')+'>'+icon(symbol)+'<span>'+label+'</span></button>').join('');
  const font=document.querySelector('#fontsize');
  font.textContent=enlarged?'가− 기본 글씨':'가+ 큰 글씨';
  font.setAttribute('aria-pressed',String(enlarged));
  const title=id==='menu'?'전체 서비스':id==='home'?'오늘의 아람':features[id][0];
  let content;
  if(id==='home')content=home();
  else if(id==='menu')content='<div class="heading"><h1>전체 서비스</h1></div><div class="services">'+Object.keys(features).map(svc).join('')+'</div>';
  else content='<div class="detail">'+(id==='profile'?window.profilePage():['care','status','admin'].includes(id)?(id==='care'?'<h1>'+title+'</h1>':'')+carePage(id):resident(id))+'</div>';
  document.querySelector('#main').innerHTML='<div class="page">'+content+'</div>';
  document.title=title+' · 아람'
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(b)go(b.dataset.page);if(e.target.closest('#fontsize')){enlarged=!enlarged;document.documentElement.style.fontSize=enlarged?'125%':'100%';render();document.querySelector('#fontsize').focus()}});
window.addEventListener('hashchange',()=>{window.speechSynthesis?.cancel();document.querySelector('#speech-status').textContent='';render();document.querySelector('#main').scrollTop=0;document.querySelector('#main').focus({preventScroll:true})});render();


