(() => {
  "use strict";
  const topics = [
    { name: "생활 도움", words: "장을 보러 갈 때 짐을 들기가 힘들어요.", team: "생활지원사", answer: "생활지원사가 전화로 불편한 점을 듣고 이용 가능한 장보기 도움을 함께 살펴볼 예정이에요." },
    { name: "건강 상담", words: "보건소에 건강 상담을 받고 싶어요.", team: "보건소 담당자", answer: "보건소 담당자가 전화로 상담 가능한 날짜를 함께 정할 예정이에요." },
    { name: "복지 상담", words: "내가 받을 수 있는 지원을 알아보고 싶어요.", team: "행정복지센터 담당자", answer: "행정복지센터 담당자가 전화로 신청 조건과 필요한 서류를 안내할 예정이에요." }
  ];
  const announcements = [
    "송악면 생활 상담의 날 · 행정복지센터에서 지원 제도와 신청 방법을 안내해요.",
    "우리 동네 건강 교실 · 보건소에서 가벼운 스트레칭을 함께 배워요."
  ];
  let topicIndex = 0;
  let reviewing = false;
  let activeNotice = 0;
  let feedback = "";
  let records = [];
  let selectedRecord = null;
  let statusTab = 'daily';
  let adminTab = 'requests';
  let notices = [];
  const storageKey = "aram-care-demo-v1";
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || "{}");
    if (Array.isArray(saved.records)) records = saved.records.filter(r => topics[r.topic] && ["received", "reviewing", "answered", "confirmFollowup"].includes(r.stage));
    if (Array.isArray(saved.notices)) notices = saved.notices.filter(n => announcements.includes(n));
  } catch { /* A restricted preview still works in memory. */ }
  window.notices = notices;
  function store() {
    try { sessionStorage.setItem(storageKey, JSON.stringify({records, notices})); } catch { /* In-memory fallback. */ }
  }
  function button(label, action, primary = false) {
    return `<button type="button" class="${primary ? "primary" : "secondary"}" data-c="${action}">${label}</button>`;
  }
  function choices(items, active, action) {
    return `<div class="actions">${items.map((item, i) => `<button type="button" aria-pressed="${i === active}" data-c="${action}:${i}" class="${i === active ? "primary" : "secondary"}">${i === active ? "✓ " : ""}${item}</button>`).join("")}</div>`;
  }
  function panel(title, body, label) {
    return `<section class="panel">${label ? `<p class="eyebrow">${label}</p>` : ""}<h2>${title}</h2>${body}</section>`;
  }
  const stageNames = {received:"접수됨", reviewing:"담당자 확인 중", answered:"답변 도착"};
  function care() {
    const topic = topics[topicIndex];
    const history = records.length ? button("내 요청과 답변 보기", "status") : "";
    if (reviewing) {
      return panel("이 내용으로 도움을 요청할까요?", `<p><strong>받는 사람</strong><br>송악면 ${topic.team}</p><p><strong>전달할 내용</strong><br>“${topic.words}”</p><p>아래 버튼을 누르면 이 예시 요청이 체험용 담당자 화면에 표시돼요. 실제 기관에는 전송되지 않아요.</p><div class="actions">${button("동의하고 예시 요청 보내기","send",true)}${button("내용 다시 선택","edit")}</div>`, "보내기 전 확인");
    }
    return panel("어떤 도움이 필요하세요?", `<p>공공기관의 공식 인터넷 상담과 안내를 열 수 있어요.</p><div class="welfare-links"><a class="welfare-link" href="https://www.129.go.kr/counsel/counsel03.do" target="_blank" rel="noopener"><span class="welfare-icon green">☎</span><span><strong>129 복지 상담</strong><small>보건복지상담센터 채팅 상담</small></span><span aria-hidden="true">›</span></a><a class="welfare-link" href="https://www.asan.go.kr/town/songak/node/?menu=020100" target="_blank" rel="noopener"><span class="welfare-icon gold">⌂</span><span><strong>송악면 복지 담당자</strong><small>송악면 공식 담당 업무 안내</small></span><span aria-hidden="true">›</span></a></div><p>전화 상담은 <a href="tel:129">129 전화하기</a> 또는 <a href="tel:0415373613">송악면 복지 담당자 전화하기</a>를 선택해 주세요.</p><p class="rf-muted">아래는 담당자 연결을 살펴보는 체험이에요.</p>${choices(topics.map(t => t.name),topicIndex,"topic")}<blockquote>“${topic.words}”</blockquote><p>연결할 곳 · 송악면 ${topic.team}</p><div class="actions">${button("전달할 내용 확인","review",true)}${history}</div>`, "개인 돌봄 상담");
  }
  function status() {
    const tabs = `<div class="care-tabs"><button data-c="statusTab:daily" aria-pressed="${statusTab === 'daily'}">일상 상담</button><button data-c="statusTab:urgent" aria-pressed="${statusTab === 'urgent'}">긴급 연락</button></div>`;
    if (statusTab === 'urgent') return `<p class="eyebrow">나의 돌봄 요청</p><h2>어디에 도움을 청할까요?</h2>${tabs}${panel('긴급 연락', '<p>긴급 상황에서는 119에 전화해 주세요.</p><a class="primary care-link" href="tel:119">119 전화하기</a>')}`;
    const intro = `<p class="eyebrow">나의 돌봄 요청</p><h2>어디에 도움을 청할까요?</h2>${tabs}`;
    if (!records.length) return intro + panel("아직 보낸 요청이 없어요", `<p>도움이 필요한 내용을 선택해 보세요.</p>${button("도움 요청 시작","care",true)}`, "내 요청") + '<button class="care-text-link" data-c="admin">담당자 화면으로 보기 →</button>';
    return intro + records.slice().reverse().map(r => {
      const topic = topics[r.topic];
      if (r.stage === 'confirmFollowup') return panel('추가 요청을 확인해 주세요', `<p>${esc(r.followupDraft)}</p><p>이 내용은 체험용 담당자 화면에만 표시돼요.</p><div class="actions">${button('동의하고 추가 요청','confirmFollowup:'+r.id,true)}${button('취소','cancelFollowup:'+r.id)}</div>`, '보내기 전 확인');
      const text = r.stage === "answered" ? (r.answer || topic.answer) : r.stage === "reviewing" ? "담당자가 내용을 확인하고 답변을 준비하고 있어요." : "담당자의 확인을 기다리고 있어요.";
      const followup = r.followup ? `<p><strong>추가 질문</strong><br>${esc(r.followup)}</p>` : '';
      return panel(r.stage === 'answered' ? '담당자 답변' : '담당자 접수', `<p class="rf-muted">송악면 ${topic.team} · 체험</p><p>${esc(text)}</p>${followup}${r.stage === 'answered' ? `<label class="care-label" for="followup-${r.id}">추가 질문이나 일정 변경 요청</label><textarea id="followup-${r.id}" rows="3" maxlength="500"></textarea>${button('내용 확인하고 추가 요청','followup:'+r.id)}` : ''}<div class="actions">${button("안내 다시 듣기","listen:"+r.id)}${button("다른 도움 요청","care")}</div>`, stageNames[r.stage]);
    }).join("") + '<button class="care-text-link" data-c="admin">담당자 화면으로 보기 →</button>';
  }
  function admin() {
    const pending = records.filter(r => r.stage !== "answered").length;
    const queue = records.length ? records.slice().reverse().map(r => {
      const t = topics[r.topic];
      const detail = r.id === selectedRecord;
      return panel('담당자 접수', `<p class="rf-muted">송악면 주민 · 전화 회신 희망 · 체험</p>${detail ? `<hr><p><strong>어르신이 전달에 동의한 내용</strong><br>“${esc(t.words)}”</p>${r.followup ? `<p><strong>추가 요청</strong><br>${esc(r.followup)}</p>` : ''}${r.answer ? `<p><strong>이전 답변</strong><br>${esc(r.answer)}</p>` : ''}<hr><p><strong>분류 · ${esc(t.name)}</strong><br>${esc(t.words)}</p>${r.stage === "answered" ? `<p><strong>답변을 등록했어요.</strong></p>` : `<label class="care-label" for="care-answer-${r.id}">주민에게 보낼 답변</label><textarea id="care-answer-${r.id}" rows="4" maxlength="500">${esc(r.draft || t.answer)}</textarea>${button("답변 확인하고 등록","reply:"+r.id,true)}`}` : button("요청 자세히 보기","open:"+r.id)}`,stageNames[r.stage]);
    }).join("") : panel("새 요청을 기다리고 있어요", `<p>주민 화면에서 전달에 동의한 예시가 여기에 나타나요.</p>${button("주민 화면에서 요청 체험","care")}`);
    const noticesPanel = panel("동네 소식 등록", `<p>주민의 ‘우리 동네 소식’에 표시할 예시 공지를 골라 주세요.</p>${choices(["생활 상담의 날","건강 교실"],activeNotice,"notice")}<blockquote>${announcements[activeNotice]}</blockquote><div class="actions">${notices.includes(announcements[activeNotice]) ? button("주민 화면에서 공지 보기","local",true) : button("예시 공지 등록","publish",true)}</div>`, "기관 소식");
    return `<p class="eyebrow">공공 담당자 · 체험용</p><h2>마을의 요청을 확인해요</h2><div class="care-tabs"><button data-c="adminTab:requests" aria-pressed="${adminTab === 'requests'}">돌봄 요청</button><button data-c="adminTab:notices" aria-pressed="${adminTab === 'notices'}">마을 공지</button></div>${adminTab === 'requests' ? `<p>처리할 요청 <strong>${pending}건</strong></p>${queue}` : noticesPanel}${feedback ? `<p role="status">${feedback}</p>` : ""}<button class="care-text-link" data-c="status">주민의 돌봄 화면 보기 →</button>`;
  }
  window.carePage = id => id === "admin" ? admin() : id === "status" ? status() : care();
  document.addEventListener("click", event => {
    const el = event.target.closest("[data-c]");
    if (!el) return;
    const [act, value] = el.dataset.c.split(":");
    const n = Number(value);
    const r = records.find(item => item.id === n);
    feedback = "";
    if (["care","status","local","admin"].includes(act)) {
      reviewing = false;
      go(act);
      return;
    }
    if (act === "topic") topicIndex = n;
    if (act === "statusTab") statusTab = value;
    if (act === "adminTab") adminTab = value;
    if (act === "review") reviewing = true;
    if (act === "edit") reviewing = false;
    if (act === "send" && reviewing) {
      records.push({ id: Date.now(), topic: topicIndex, stage: "received" });
      reviewing = false;
      store();
      go("status");
      return;
    }
    if (act === "open" && r) {
      selectedRecord = r.id;
      if (r.stage === "received") r.stage = "reviewing";
    }
    if (act === "reply" && r && r.stage === "reviewing") {
      const input = document.getElementById('care-answer-' + r.id);
      if (!input.value.trim()) { input.setCustomValidity('답변을 입력해 주세요.'); input.reportValidity(); input.oninput = () => input.setCustomValidity(''); return; }
      r.answer = input.value.trim();
      r.stage = "answered";
      feedback = "답변을 등록했어요. 주민 화면에서 답변을 읽거나 들을 수 있어요.";
    }
    if (act === 'followup' && r && r.stage === 'answered') {
      const input = document.getElementById('followup-' + r.id);
      if (!input.value.trim()) { input.setCustomValidity('추가로 전할 내용을 입력해 주세요.'); input.reportValidity(); input.oninput = () => input.setCustomValidity(''); return; }
      r.followupDraft = input.value.trim();
      feedback = '추가 요청 내용을 확인해 주세요.';
      r.stage = 'confirmFollowup';
    }
    if (act === 'confirmFollowup' && r && r.stage === 'confirmFollowup') { r.followup = r.followupDraft; delete r.followupDraft; r.stage = 'received'; selectedRecord = null; }
    if (act === 'cancelFollowup' && r && r.stage === 'confirmFollowup') { delete r.followupDraft; r.stage = 'answered'; }
    if (act === "listen" && r) {
      speak(stageNames[r.stage] + ". " + (r.stage === "answered" ? (r.answer || topics[r.topic].answer) : "체험용 요청이에요."));
      return;
    }
    if (act === "notice") activeNotice = n;
    if (act === "publish" && !notices.includes(announcements[activeNotice])) {
      notices.unshift(announcements[activeNotice]);
      feedback = "우리 동네 소식에 예시 공지를 등록했어요.";
    }
    store();
    render();
  });
})();
