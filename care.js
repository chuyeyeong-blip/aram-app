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
  let notices = [];
  const storageKey = "aram-care-demo-v1";
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || "{}");
    if (Array.isArray(saved.records)) records = saved.records.filter(r => topics[r.topic] && ["received", "reviewing", "answered"].includes(r.stage));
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
    return panel("어떤 도움이 필요하세요?", `<p>실제 상담이 필요하면 전화로 연결할 수 있어요.</p><div class="welfare-links"><a class="welfare-link" href="tel:129"><span class="welfare-icon green">☎</span><span><strong>129 복지 상담</strong><small>보건복지상담센터</small></span><span aria-hidden="true">›</span></a><a class="welfare-link" href="tel:0415373613"><span class="welfare-icon gold">⌂</span><span><strong>송악면 복지 담당자</strong><small>노인복지·보건복지 상담</small></span><span aria-hidden="true">›</span></a></div><p class="rf-muted">아래는 담당자 연결을 살펴보는 체험이에요.</p>${choices(topics.map(t => t.name),topicIndex,"topic")}<blockquote>“${topic.words}”</blockquote><p>연결할 곳 · 송악면 ${topic.team}</p><div class="actions">${button("전달할 내용 확인","review",true)}${history}</div>`, "개인 돌봄 상담");
  }
  function status() {
    if (!records.length) return panel("아직 보낸 요청이 없어요", button("도움 요청 시작","care",true), "내 요청");
    return records.slice().reverse().map(r => {
      const topic = topics[r.topic];
      const text = r.stage === "answered" ? topic.answer : r.stage === "reviewing" ? "담당자가 내용을 살펴보고 있어요." : "담당자의 확인을 기다리고 있어요.";
      return panel(topic.name, `<p>“${topic.words}”</p><p><strong>${topic.team}</strong><br>${text}</p><div class="actions">${button("안내 다시 듣기","listen:"+r.id)}${button("다른 도움 요청","care")}</div>`, "내 요청 · "+stageNames[r.stage]);
    }).join("");
  }
  function admin() {
    const pending = records.filter(r => r.stage !== "answered").length;
    const queue = records.length ? records.slice().reverse().map(r => {
      const t = topics[r.topic];
      const detail = r.id === selectedRecord;
      return panel(t.name, `<p><strong>순자님</strong> · 송악면 · ${t.team}</p>${detail ? `<p><strong>동의받은 요청 요약</strong><br>${t.words}</p>${r.stage === "answered" ? `<p><strong>등록된 답변</strong><br>${t.answer}</p>` : `<p><strong>등록할 예시 답변</strong><br>${t.answer}</p>${button("답변 등록하고 주민에게 알림","reply:"+r.id,true)}`}` : button("요청 자세히 보기","open:"+r.id)}`,stageNames[r.stage]);
    }).join("") : panel("새 요청을 기다리고 있어요", `<p>주민 화면에서 전달에 동의한 예시가 여기에 나타나요.</p>${button("주민 화면에서 요청 체험","care")}`);
    return `<p>담당자 체험 화면 · 처리할 요청 <strong>${pending}건</strong></p>${queue}${panel("동네 소식 등록", `<p>주민의 ‘우리 동네 소식’에 표시할 예시 공지를 골라 주세요.</p>${choices(["생활 상담의 날","건강 교실"],activeNotice,"notice")}<blockquote>${announcements[activeNotice]}</blockquote><div class="actions">${notices.includes(announcements[activeNotice]) ? button("주민 화면에서 공지 보기","local",true) : button("예시 공지 등록","publish",true)}</div>`, "기관 소식")}${feedback ? `<p role="status">${feedback}</p>` : ""}<div class="actions">${button("주민의 요청 현황 보기","status")}</div>`;
  }
  window.carePage = id => id === "admin" ? admin() : id === "status" ? status() : care();
  document.addEventListener("click", event => {
    const el = event.target.closest("[data-c]");
    if (!el) return;
    const [act, value] = el.dataset.c.split(":");
    const n = Number(value);
    const r = records.find(item => item.id === n);
    feedback = "";
    if (["care","status","local"].includes(act)) {
      reviewing = false;
      go(act);
      return;
    }
    if (act === "topic") topicIndex = n;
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
      r.stage = "answered";
      feedback = "답변을 등록했어요. 주민 화면에서 답변을 읽거나 들을 수 있어요.";
    }
    if (act === "listen" && r) {
      speak(stageNames[r.stage] + ". " + (r.stage === "answered" ? topics[r.topic].answer : "송악면 " + topics[r.topic].team + "에게 전달했어요."));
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
