'use strict';

// Optional enhancement. The game and its two save keys do not depend on SW access.
window.teaApp = (() => {
  const version = '1.2.0';
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/.test(navigator.userAgent);
  const desktopSafari = /Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg/.test(navigator.userAgent);
  const standalone = matchMedia('(display-mode: standalone)');
  const supported = window.isSecureContext && 'serviceWorker' in navigator;
  let installRequest, registration, installed = false, checking = 0;
  let state = supported ? 'loading' : 'unsupported';
  const launched = () => installed || standalone.matches || navigator.standalone === true;
  const status = {
    ready:'可離線遊玩',
    loading:'正在準備離線內容…',
    failed:'離線內容尚未備妥',
    unsupported:'此環境僅支援連線遊玩'
  };

  function entry() {
    return '<button type="button" class="teaAppEntry" data-do="pwa">' +
      '<img src="icons/tea-192.png" width="35" height="35" alt="">' +
      '<span id="appAction"></span><small id="appStatus" role="status"></small></button>';
  }
  function panel() {
    return '<div class="teaAppPanel"><div class="teaAppHero"><img src="icons/tea-192.png" width="70" height="70" alt="">' +
      '<div><strong>日和茶舖</strong><small>巷口的手搖時光　v'+version+'</small></div></div>' +
      '<div class="teaOffline"><b role="status" id="appStatus"></b><span id="offlineExplain"></span></div>' +
      '<button class="creamBtn" type="button" data-do="retryApp" hidden>重新準備</button>' +
      '<p id="appGuide"></p><div class="pairBtn">' +
      '<button class="creamBtn" type="button" data-do="pause">返回</button>' +
      '<button class="mainBtn" type="button" data-do="installApp" hidden>安裝遊戲</button>' +
      '</div></div>';
  }
  function render() {
    const line = document.getElementById('appStatus');
    if (!line) return;
    line.textContent = status[state];
    line.dataset.state = state;
    const action = document.getElementById('appAction');
    if (action) {
      action.textContent = launched() ? '離線遊玩' : '安裝遊戲';
      return;
    }
    const panelEl = line.closest('.teaAppPanel');
    const help = document.getElementById('appGuide');
    const offline = document.getElementById('offlineExplain');
    panelEl.querySelector('[data-do="retryApp"]').hidden = state !== 'failed';
    panelEl.querySelector('[data-do="installApp"]').hidden = launched() || !installRequest;
    offline.textContent = {
      ready:'療癒經營、四關挑戰、插畫和聲音都已儲存在這台裝置。',
      loading:'首次下載約 10 MB，請保持連線，直到顯示「可離線遊玩」。',
      failed:'請確認網路、可用空間及瀏覽器的網站資料權限，再試一次。',
      unsupported:'請直接用 Safari、Chrome 或 Edge 開啟遊戲網址。'
    }[state];
    if (registration?.waiting) offline.textContent += ' 新版已備妥，關閉所有遊戲視窗後再開啟即可更新。';
    if (launched()) help.textContent = '遊戲進度保存在本機。清除網站資料可能會刪除進度及離線內容。';
    else if (installRequest) help.textContent = '按下「安裝遊戲」，依照瀏覽器提示完成安裝。';
    else if (ios) help.textContent = '用 Safari 開啟遊戲，點「分享」並選「加入主畫面」。如有「打開為網頁 App」，請開啟後點「加入」。';
    else if (android) help.textContent = '用 Chrome 開啟遊戲，打開選單，選「安裝」或「加到主畫面」，再依提示操作。';
    else if (desktopSafari) help.textContent = '在 Safari 的「檔案」選單選擇「加入 Dock」，然後按「加入」。';
    else help.textContent = '使用 Chrome 或 Edge，點網址列的安裝圖示，或開啟瀏覽器選單尋找「安裝」。若未顯示，可繼續使用網頁版。';
  }
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    installRequest = e;
    render();
  });
  window.addEventListener('appinstalled', () => {
    installRequest = null;
    installed = true;
    render();
  });
  standalone.addEventListener?.('change', render);
  async function install() {
    if (!installRequest) return;
    const request = installRequest;
    installRequest = null;
    try {
      await request.prompt();
      await request.userChoice;
    } catch { /* The browser menu remains available if the prompt expires. */ }
    render();
  }

  function inspect(worker, repair) {
    return new Promise((resolve, reject) => {
      const channel = new MessageChannel();
      const timeout = setTimeout(() => {channel.port1.close();reject(new Error('timeout'))}, repair ? 90000 : 8000);
      channel.port1.onmessage = e => {
        clearTimeout(timeout);
        channel.port1.close();
        resolve(e.data.ready);
      };
      worker.postMessage(repair ? 'repair' : 'status', [channel.port2]);
    });
  }
  async function check(repair = false) {
    if (!registration?.active || registration.active.state !== 'activated') return;
    const current = ++checking;
    if (repair) {state='loading';render()}
    let ok = false;
    try {ok = await inspect(registration.active, repair)} catch {}
    if (current !== checking) return;
    state = ok ? 'ready' : 'failed';
    render();
  }
  const watched = new WeakSet();
  function watch(worker) {
    if (!worker || watched.has(worker)) return;
    watched.add(worker);
    worker.addEventListener('statechange', () => {
      if (worker.state === 'activated') check();
      else if (worker.state === 'redundant' && !registration?.active) {state='failed';render()}
      else if (worker.state === 'installed') setTimeout(render, 0);
    });
  }
  async function register() {
    if (!supported) return;
    state = 'loading';
    render();
    try {
      const reg = await navigator.serviceWorker.register('./sw.js', {scope:'./',updateViaCache:'none'});
      if (registration !== reg) {
        registration = reg;
        reg.addEventListener('updatefound', () => watch(reg.installing));
      }
      watch(reg.installing);
      watch(reg.waiting);
      watch(reg.active);
      if (reg.active) check();
      else if (!reg.installing && !reg.waiting) {state='failed';render()}
    } catch {state='failed';render()}
  }
  function retry() {
    if (registration?.active) check(true);
    else register();
  }
  window.addEventListener('online', () => {if (state === 'failed') retry()});
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state === 'ready') check();
  });
  register();
  return {entry, panel, render, install, retry, check};
})();
