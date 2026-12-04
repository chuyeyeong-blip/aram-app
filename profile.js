(() => {
  const key = 'aram-profile-v1';
  let data = { name: '순자', age: '', days: 3, notices: false, lastVisit: 0 };
  let overdue = false;
  let message = '';
  try { data = { ...data, ...JSON.parse(localStorage.getItem(key) || '{}') }; } catch {}
  function save() { try { localStorage.setItem(key, JSON.stringify(data)); } catch { message = '이 기기에서 설정을 저장하지 못했어요.'; } }
  function recordVisit() {
    const now = Date.now();
    if (data.lastVisit && now - data.lastVisit >= Number(data.days) * 86400000) {
      overdue = true;
      if (data.notices && window.Notification?.permission === 'granted') {
        try { new Notification('아람 안부 확인', { body: data.name + '님이 한동안 아람에 들어오지 않았어요. 안부를 확인해 주세요.' }); } catch {}
      }
    }
    data.lastVisit = now;
    save();
  }
  recordVisit();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) recordVisit(); });
  window.aramName = () => data.name || '사용자';
  window.profilePage = () => `<h1>마이페이지</h1><section class="panel profile-form"><h2>내 정보</h2><label for="profile-name">불러 드릴 이름</label><input id="profile-name" maxlength="20" value="${esc(data.name)}"><label for="profile-age">만 나이 (선택)</label><input id="profile-age" type="number" min="0" max="130" step="1" inputmode="numeric" value="${esc(data.age)}"><label for="profile-days">며칠 동안 방문하지 않으면 알려드릴까요?</label><input id="profile-days" type="number" min="1" max="365" step="1" inputmode="numeric" value="${esc(data.days)}"><p>1일에서 365일 사이로 정해 주세요.</p><button class="primary" data-profile="save">설정 저장</button>${message?'<p role="status">'+esc(message)+'</p>':''}</section><section class="panel"><h2>방문 안부 알림</h2><p>${overdue?'설정한 기간 동안 방문 기록이 없었어요. 안부를 확인해 주세요.':'마지막 방문 이후 설정한 기간이 지나면 다시 열었을 때 알려드려요.'}</p><p>알림은 이 기기에서 표시돼요. 가족의 기기로 자동 전송하려면 별도 연결이 필요해요.</p><div class="actions"><button class="secondary" data-profile="permission">${data.notices?'기기 알림 켜짐':'기기 알림 켜기'}</button><button class="secondary" data-profile="read">안내 음성 듣기</button></div><p class="rf-muted">앱이 완전히 닫혀 있는 동안 예약 알림을 보내는 기능은 아직 연결되지 않았어요.</p></section>`;
  document.addEventListener('click', async event => {
    const action = event.target.closest('[data-profile]')?.dataset.profile;
    if (!action) return;
    if (action === 'save') {
      const name = document.getElementById('profile-name');
      if (!name.value.trim()) { name.setCustomValidity('이름을 입력해 주세요.'); name.reportValidity(); name.oninput = () => name.setCustomValidity(''); return; }
      const age = document.getElementById('profile-age');
      if (!age.checkValidity()) { age.reportValidity(); return; }
      const days = document.getElementById('profile-days');
      if (!days.checkValidity() || !days.value || !Number.isInteger(Number(days.value))) { days.setCustomValidity('1일에서 365일 사이의 숫자를 입력해 주세요.'); days.reportValidity(); days.oninput = () => days.setCustomValidity(''); return; }
      data.name = name.value.trim(); data.age = age.value === '' ? '' : Number(age.value); data.days = Number(days.value); message = '설정을 저장했어요.'; save(); render();
    }
    if (action === 'read') speak(data.name + '님, 한동안 아람에 들어오지 않았다면 가까운 가족에게 안부를 알려주세요.');
    if (action === 'permission') {
      if (!('Notification' in window)) { message = '이 브라우저는 기기 알림을 지원하지 않아요.'; render(); return; }
      try { data.notices = (await Notification.requestPermission()) === 'granted'; message = data.notices ? '이 기기의 알림을 켰어요.' : '기기 알림 권한이 허용되지 않았어요.'; save(); render(); } catch { message = '기기 알림을 켜지 못했어요.'; render(); }
    }
  });
})();
