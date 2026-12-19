// ==UserScript==
// @name         Ryuugames 下载链 · 广告与倒计时跳过助手（SERVER3 Mediafire）
// @namespace    https://www.ryuugames.com/
// @version      1.0.1
// @description  自动选择 SERVER3 · Mediafire，跳过 ryuugames / loanbixby 下载链中的倒计时与等待、隐藏 srnky / loanbixby 广告弹窗，直达 MediaFire 文件页。
// @author       Doubao
// @match        https://ryuugames.com/*
// @match        https://www.ryuugames.com/*
// @match        https://srnky.com/*
// @match        https://www.srnky.com/*
// @match        https://loanbixby.com/*
// @match        https://www.loanbixby.com/*
// @run-at       document-start
// @grant        none
// @noframes
// ==/UserScript==

(function () {
  'use strict';

  if (window.top !== window.self) return;

  const HOST = location.hostname.replace(/^www\./i, '').toLowerCase();
  const PATH = location.pathname;
  const OFF_KEY = 'ryuu_skip_off';
  const HOP_KEY = 'ryuu_skip_hops';
  const AD_LINK_RE = /tryedesign\.com|pinkyplayground\.org|joyfun\.ai|dreemy\.ai|theporndude\.com|aichattings\.com|erodalabs\.com/i;

  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  // ===================== 状态浮窗 =====================
  let hudEl = null;
  let hudMsgEl = null;
  let hudExtraEl = null;
  let hudActionEl = null;
  let pendingExtraUrl = '';

  function isOff() {
    try { return sessionStorage.getItem(OFF_KEY) === '1'; } catch (e) { return false; }
  }

  function ensureHud() {
    if (hudEl && hudEl.isConnected) return hudEl;
    if (!document.body) return null;

    hudEl = document.createElement('div');
    hudEl.id = 'ryuu-skip-hud';

    const head = document.createElement('div');
    head.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;';
    const title = document.createElement('div');
    title.textContent = '⚡ 跳过助手';
    title.style.cssText = 'font-weight:700;font-size:13px;color:#f8fafc;';
    const pauseBtn = document.createElement('button');
    pauseBtn.type = 'button';
    pauseBtn.style.cssText = 'border:1px solid rgba(148,163,184,.45);background:transparent;color:#cbd5e1;border-radius:6px;padding:2px 8px;font-size:11px;line-height:1.5;';
    const syncPauseBtn = function () { pauseBtn.textContent = isOff() ? '恢复' : '暂停'; };
    pauseBtn.addEventListener('click', function () {
      try {
        if (isOff()) {
          sessionStorage.removeItem(OFF_KEY);
          location.reload();
        } else {
          sessionStorage.setItem(OFF_KEY, '1');
          syncPauseBtn();
          setHud('已暂停自动跳转（点右上角「恢复」继续）。');
        }
      } catch (e) {}
    });
    syncPauseBtn();
    head.appendChild(title);
    head.appendChild(pauseBtn);

    hudMsgEl = document.createElement('div');
    hudMsgEl.style.cssText = 'margin-top:6px;font-size:13px;line-height:1.55;color:#e5e7eb;word-break:break-word;';
    hudExtraEl = document.createElement('div');
    hudExtraEl.style.cssText = 'margin-top:6px;font-size:12px;line-height:1.5;';
    hudActionEl = document.createElement('div');
    hudActionEl.style.cssText = 'margin-top:8px;';

    hudEl.appendChild(head);
    hudEl.appendChild(hudMsgEl);
    hudEl.appendChild(hudExtraEl);
    hudEl.appendChild(hudActionEl);
    document.body.appendChild(hudEl);

    if (pendingExtraUrl) showExtraLink(pendingExtraUrl);
    return hudEl;
  }

  function setHud(text) {
    ensureHud();
    if (hudMsgEl) hudMsgEl.textContent = text;
  }

  function setHudAction(label, onClick) {
    ensureHud();
    if (!hudActionEl) return;
    hudActionEl.innerHTML = '';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    btn.style.cssText = 'display:block;width:100%;border:0;border-radius:8px;padding:9px 12px;background:#2563eb;color:#ffffff;font-weight:700;font-size:13px;cursor:pointer;';
    btn.addEventListener('click', onClick);
    hudActionEl.appendChild(btn);
  }

  function clearHudAction() {
    if (hudActionEl) hudActionEl.innerHTML = '';
  }

  function showExtraLink(url) {
    pendingExtraUrl = url;
    if (!hudExtraEl) { ensureHud(); return; }
    let abs;
    try { abs = new URL(url, location.href).href; } catch (e) { abs = String(url); }
    hudExtraEl.innerHTML = '';
    const a = document.createElement('a');
    a.href = abs;
    a.textContent = '备用直达链接（按钮无反应时点这里）';
    a.style.cssText = 'color:#93c5fd;text-decoration:underline;word-break:break-all;';
    hudExtraEl.appendChild(a);
  }

  function noteHop() {
    try {
      const now = Date.now();
      let st = {};
      try { st = JSON.parse(sessionStorage.getItem(HOP_KEY) || '{}') || {}; } catch (e) {}
      if (!st.t || now - (Number(st.t) || 0) > 180000) st = { t: now, n: 0 };
      st.n = (Number(st.n) || 0) + 1;
      sessionStorage.setItem(HOP_KEY, JSON.stringify(st));
      return st.n;
    } catch (e) { return 0; }
  }

  function stripPopupAttrs(el) {
    if (!el) return;
    try {
      const oc = el.getAttribute('onclick') || '';
      if (/window\.open/i.test(oc)) {
        el.removeAttribute('onclick');
        el.onclick = null;
      }
    } catch (e) {}
  }

  function addStyle(css) {
    if (!css) return;
    try {
      const st = document.createElement('style');
      st.setAttribute('data-ryuu-skip', '1');
      st.textContent = css;
      (document.head || document.documentElement).appendChild(st);
    } catch (e) {}
  }

  // ===================== 样式 =====================
  const CSS_BASE = [
    '#ryuu-skip-hud{position:fixed!important;top:12px!important;right:12px!important;z-index:2147483647!important;width:320px!important;max-width:calc(100vw - 24px)!important;background:rgba(15,23,42,.95)!important;color:#f8fafc!important;border:1px solid rgba(148,163,184,.4)!important;border-radius:12px!important;padding:10px 12px!important;box-shadow:0 10px 30px rgba(0,0,0,.35)!important;font:13px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif!important;text-align:left!important;letter-spacing:0!important;box-sizing:border-box!important;}',
    '#ryuu-skip-hud *{box-sizing:border-box!important;}',
    '#ryuu-skip-hud button{font:inherit!important;cursor:pointer!important;}',
    '.ryuu-skip-glow{animation:ryuuSkipPulse 1.05s ease-in-out infinite!important;outline:3px solid #22c55e!important;outline-offset:3px!important;cursor:pointer!important;}',
    '@keyframes ryuuSkipPulse{0%,100%{box-shadow:0 0 0 0 rgba(34,197,94,.7);}50%{box-shadow:0 0 0 12px rgba(34,197,94,0);}}'
  ].join('\n');

  const CSS_ARTICLE = [
    'html.ryuu-skip-article .td-a-rec,',
    'html.ryuu-skip-article .wpfront-div,',
    'html.ryuu-skip-article #wpfront-notification-bar,',
    'html.ryuu-skip-article .wpfront-notification-bar,',
    'html.ryuu-skip-article .td-main-sidebar,',
    'html.ryuu-skip-article .td-footer-wrapper,',
    'html.ryuu-skip-article .td-sub-footer-container,',
    'html.ryuu-skip-article .td-post-sharing,',
    'html.ryuu-skip-article .td-related-row,',
    'html.ryuu-skip-article .td_block_related_posts,',
    'html.ryuu-skip-article iframe[src*="facebook.com"]{display:none!important;}',
    'html.ryuu-skip-article a[href*="pinkyplayground"],',
    'html.ryuu-skip-article a[href*="joyfun.ai"],',
    'html.ryuu-skip-article a[href*="dreemy.ai"],',
    'html.ryuu-skip-article a[href*="theporndude.com"],',
    'html.ryuu-skip-article a[href*="aichattings.com"],',
    'html.ryuu-skip-article a[href*="erodalabs.com"]{display:none!important;}'
  ].join('\n');

  const CSS_PROCESSING = [
    'html.ryuu-skip-proc header.header,',
    'html.ryuu-skip-proc .vip-section-header,',
    'html.ryuu-skip-proc .faq-section,',
    'html.ryuu-skip-proc .right-content,',
    'html.ryuu-skip-proc .social-media-container,',
    'html.ryuu-skip-proc footer,',
    'html.ryuu-skip-proc .footer{display:none!important;}'
  ].join('\n');

  const CSS_DOWNLOAD = [
    'html.ryuu-skip-dl header.header,',
    'html.ryuu-skip-dl .vip-section-header,',
    'html.ryuu-skip-dl #ryuu-sl-ad-banner,',
    'html.ryuu-skip-dl #ryuu-sl-ad-banner-2,',
    'html.ryuu-skip-dl .ryuu-sl-ad-banner,',
    'html.ryuu-skip-dl .ryuu-sl-ad-button,',
    'html.ryuu-skip-dl #ryuu-sl-ad-button-1,',
    'html.ryuu-skip-dl #ryuu-sl-ad-button-2,',
    'html.ryuu-skip-dl [id^="ryuu-sl-skyscraper"],',
    'html.ryuu-skip-dl footer,',
    'html.ryuu-skip-dl .footer{display:none!important;}'
  ].join('\n');

  const CSS_SRNKY = [
    'html.ryuu-skip-srnky nav,',
    'html.ryuu-skip-srnky .td-header-menu-wrap-full,',
    'html.ryuu-skip-srnky article,',
    'html.ryuu-skip-srnky .td-main-content-wrap,',
    'html.ryuu-skip-srnky .td-crumb-container,',
    'html.ryuu-skip-srnky .td-main-sidebar,',
    'html.ryuu-skip-srnky .widget,',
    'html.ryuu-skip-srnky .td-footer-wrapper,',
    'html.ryuu-skip-srnky .td-sub-footer-container,',
    'html.ryuu-skip-srnky footer,',
    'html.ryuu-skip-srnky .banner:not(.banner-captcha),',
    'html.ryuu-skip-srnky a[href*="tryedesign.com"],',
    'html.ryuu-skip-srnky a[href*="shrinkbixby.com"],',
    'html.ryuu-skip-srnky img[src*="dwndbnr"],',
    'html.ryuu-skip-srnky img[src*="contnuebtn"],',
    'html.ryuu-skip-srnky img[src*="plynow"],',
    'html.ryuu-skip-srnky img[src*="watchnow"],',
    'html.ryuu-skip-srnky img[src*="rvpaste"]{display:none!important;}',
    // 关键：srnky 的验证码页会用 .banner-captcha 的高度做反广告拦截检测（<25px 会替换掉整个验证码表单）
    'html.ryuu-skip-srnky .banner.banner-captcha{display:block!important;visibility:visible!important;min-height:90px!important;}',
    'html.ryuu-skip-srnky .banner.banner-captcha a,',
    'html.ryuu-skip-srnky .banner.banner-captcha img{visibility:hidden!important;pointer-events:none!important;}',
    'html.ryuu-skip-srnky body{background:#f1f5f9!important;}',
    'html.ryuu-skip-srnky .container{padding-top:36px!important;}',
    'html.ryuu-skip-srnky .box-main{max-width:720px!important;margin:0 auto!important;}'
  ].join('\n');

  const CSS_LOAN = [
    'html.ryuu-skip-gate body{background:#eef2f7!important;}',
    'html.ryuu-skip-gate header,',
    'html.ryuu-skip-gate .site-header,',
    'html.ryuu-skip-gate #masthead,',
    'html.ryuu-skip-gate footer,',
    'html.ryuu-skip-gate .site-footer,',
    'html.ryuu-skip-gate aside,',
    'html.ryuu-skip-gate #secondary,',
    'html.ryuu-skip-gate article,',
    'html.ryuu-skip-gate nav,',
    'html.ryuu-skip-gate .widget,',
    'html.ryuu-skip-gate .banner,',
    'html.ryuu-skip-gate .code-block,',
    'html.ryuu-skip-gate iframe,',
    'html.ryuu-skip-gate ins,',
    'html.ryuu-skip-gate .adsbygoogle{display:none!important;}',
    'html.ryuu-skip-gate .box-main{max-width:680px!important;margin:60px auto!important;padding:26px 24px!important;background:#ffffff!important;border-radius:14px!important;box-shadow:0 12px 32px rgba(15,23,42,.14)!important;text-align:center!important;}',
    'html.ryuu-skip-gate #getnewlink{cursor:pointer!important;}'
  ].join('\n');

  // ===================== 全局钩子（document-start） =====================

  // 1) 拦截这些页面上的广告弹窗（window.open 全部用于 tryedesign 等广告）
  (function blockPopups() {
    const shouldBlock =
      HOST === 'srnky.com' ||
      HOST === 'loanbixby.com' ||
      (HOST === 'ryuugames.com' && /^\/processing(\/|$)/i.test(PATH));
    if (!shouldBlock) return;

    window.open = function (url) {
      try { console.log('[跳过助手] 已拦截广告弹窗：', url); } catch (e) {}
      return null;
    };

    document.addEventListener('click', function (e) {
      const t = e.target;
      const a = t && t.closest ? t.closest('a[href]') : null;
      if (!a) return;
      if (AD_LINK_RE.test(a.href || '')) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true);
  })();

  // 2) 只对 loanbixby 中转页的 15 秒等待做加速（1s -> 40ms，15s -> 0.6s）
  //    注意：srnky 倒计时页的 /links/go 接口有服务器端时间校验，提交太快会返回
  //    {"status":"error","message":"Bad Request."} 并弹窗，因此绝不能在 srnky 上加速定时器
  (function accelerateTimers() {
    if (HOST !== 'loanbixby.com') return;
    const nativeSetInterval = window.setInterval;
    const nativeSetTimeout = window.setTimeout;
    const hasCountdownDom = function () {
      return !!(document.getElementById('newtimer') || document.getElementById('startButton'));
    };
    const scale = function (delay) {
      const n = Number(delay);
      if (!isFinite(n) || !hasCountdownDom()) return delay;
      if (n === 1000) return 40;
      if (n === 15000) return 600;
      return delay;
    };
    window.setInterval = function (fn, delay) {
      const args = Array.prototype.slice.call(arguments, 2);
      return nativeSetInterval.apply(window, [fn, scale(delay)].concat(args));
    };
    window.setTimeout = function (fn, delay) {
      const args = Array.prototype.slice.call(arguments, 2);
      return nativeSetTimeout.apply(window, [fn, scale(delay)].concat(args));
    };
  })();

  // 3) 捕获 srnky 的 /links/go 响应，把最终跳转地址显示为备用链接
  (function hookLinksGo() {
    if (HOST !== 'srnky.com') return;

    const record = function (payload) {
      try {
        const j = typeof payload === 'string' ? JSON.parse(payload) : payload;
        if (j && typeof j.url === 'string' && j.url) {
          window.__ryuuSkipLink = j.url;
          showExtraLink(j.url);
        }
      } catch (e) {}
    };

    const XO = XMLHttpRequest.prototype.open;
    const XS = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url) {
      try { this.__ryuuSkipUrl = String(url); } catch (e) {}
      return XO.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function () {
      const xhr = this;
      if (xhr.__ryuuSkipUrl && xhr.__ryuuSkipUrl.indexOf('/links/go') !== -1) {
        xhr.addEventListener('load', function () {
          if (xhr.status >= 200 && xhr.status < 300) record(xhr.responseText);
        });
      }
      return XS.apply(this, arguments);
    };

    const nativeFetch = window.fetch;
    if (typeof nativeFetch === 'function') {
      window.fetch = function (input) {
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        const p = nativeFetch.apply(window, arguments);
        if (String(url).indexOf('/links/go') !== -1) {
          p.then(function (res) {
            try { res.clone().text().then(record).catch(function () {}); } catch (e) {}
          }).catch(function () {});
        }
        return p;
      };
    }
  })();

  // 4) 清理 srnky / loanbixby 上被广告脚本动态注入的全屏浮层与广告 iframe
  //    （拦截 window.open 后，部分广告脚本会退化为在页面内插入全屏 <dialog>/iframe 来遮挡按钮）
  function startOverlayCleaner() {
    if (HOST !== 'srnky.com' && HOST !== 'loanbixby.com') return;

    const KEEP_HTML_CHILD = { HEAD: 1, BODY: 1, SCRIPT: 1, STYLE: 1, LINK: 1, META: 1, NOSCRIPT: 1, TEMPLATE: 1 };
    const isTurnstileFrame = function (frame) {
      const src = frame.getAttribute('src') || frame.src || '';
      if (/challenges\.cloudflare\.com/i.test(src)) return true;
      try { if (frame.closest && frame.closest('#captchaShortlink, form[action*="/b/"]')) return true; } catch (e) {}
      return false;
    };

    // 仅清掉「全屏固定 / 直接挂在 html 或 body 下的广告 iframe」，绝不碰 Cloudflare 验证框
    const isAdOverlayFrame = function (frame) {
      if (isTurnstileFrame(frame)) return false;
      try {
        const parent = frame.parentElement;
        const cs = getComputedStyle(frame);
        const r = frame.getBoundingClientRect();
        const big = r.width >= window.innerWidth * 0.5 && r.height >= window.innerHeight * 0.5;
        if (parent === document.documentElement) return true;
        if (cs.position === 'fixed' && big) return true;
        if (parent === document.body && big) return true;
      } catch (e) {}
      return false;
    };

    const clean = function () {
      try {
        // (a) 直接挂在 <html> 下的广告 iframe / 浮层
        Array.prototype.slice.call(document.documentElement.children).forEach(function (el) {
          if (KEEP_HTML_CHILD[el.tagName]) return;
          if (el.id === 'ryuu-skip-hud') return;
          if (el.tagName === 'IFRAME') {
            if (!isTurnstileFrame(el)) el.remove();
            return;
          }
          if (getComputedStyle(el).position === 'fixed') el.remove();
        });

        if (!document.body) return;

        // (b) body 下的全屏固定浮层
        Array.prototype.slice.call(document.body.children).forEach(function (el) {
          if (el.id === 'ryuu-skip-hud') return;
          if (el.tagName === 'IFRAME') {
            if (isAdOverlayFrame(el)) el.remove();
            return;
          }
          if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return;
          const cs = getComputedStyle(el);
          if (cs.position !== 'fixed' && cs.position !== 'sticky') return;
          const r = el.getBoundingClientRect();
          if (r.width >= window.innerWidth * 0.6 && r.height >= window.innerHeight * 0.5) {
            if (el.querySelector('#link-view, .box-main, #startButton, button.btn-success')) return;
            el.remove();
          }
        });

        // (c) 任意位置的全屏固定广告 iframe（保留 Cloudflare Turnstile）
        Array.prototype.slice.call(document.querySelectorAll('iframe')).forEach(function (f) {
          if (isAdOverlayFrame(f)) f.remove();
        });
      } catch (e) {}
    };

    clean();
    setInterval(clean, 300);
    try {
      const mo = new MutationObserver(clean);
      mo.observe(document.documentElement, { childList: true });
      if (document.body) mo.observe(document.body, { childList: true });
    } catch (e) {}
  }

  // ===================== ryuugames.com 页面 =====================
  function findServer3Mediafire() {
    const rows = $$('.ryuu-sl-split-row');
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const label = row.querySelector('.ryuu-sl-split-title, .ryuu-sl-split-label');
      const labelText = label ? label.textContent : row.textContent;
      if (!/SERVER\s*3/i.test(labelText || '')) continue;
      const b = $$('.ryuu-sl-link-btn, button, a', row).find(function (x) {
        return /mediafire/i.test(x.textContent || '');
      });
      if (b) return b;
    }
    // 兜底 1：本作 SERVER3 Mediafire 的 data-link-key 是 1c_1
    const byKey = $$('.ryuu-sl-link-btn').find(function (x) {
      return /^1c_/i.test(x.getAttribute('data-link-key') || '') && /mediafire/i.test(x.textContent || '');
    });
    if (byKey) return byKey;
    // 兜底 2：第 3 个分组的 Mediafire 按钮
    if (rows.length >= 3) {
      const b = $$('.ryuu-sl-link-btn, button, a', rows[2]).find(function (x) {
        return /mediafire/i.test(x.textContent || '');
      });
      if (b) return b;
    }
    return null;
  }

  function initArticle() {
    document.documentElement.classList.add('ryuu-skip-article');
    addStyle(CSS_BASE + '\n' + CSS_ARTICLE);

    // 自动通过 18+ 年龄确认
    const tryAgeGate = function () {
      try {
        const gate = $$('form').find(function (f) { return /over 18/i.test(f.textContent || ''); });
        if (!gate) return;
        const cb = gate.querySelector('input[type="checkbox"]');
        if (cb && !cb.checked) cb.click();
        const yes = $$('button, a, input[type="submit"], input[type="button"]', gate).find(function (b) {
          return /^\s*Yes\s*$/i.test((b.textContent || b.value || '').trim());
        });
        if (yes) yes.click();
      } catch (e) {}
    };
    tryAgeGate();
    setTimeout(tryAgeGate, 800);

    const hasFlow = $('.ryuu-sl-safelink-container') || $$('.ryuu-sl-link-btn').length > 0;
    if (!hasFlow) return;

    ensureHud();
    const startBtn = findServer3Mediafire();
    if (!startBtn) {
      setHud('已隐藏页面广告，但未检测到 SERVER3 · Mediafire 下载按钮，请确认页面已完整加载。');
      return;
    }

    setHud('已隐藏页面广告。点击下方按钮，按 SERVER3 · Mediafire 线路一键直达下载。');
    setHudAction('▶ 一键开始（SERVER3 · Mediafire）', function () {
      const b = findServer3Mediafire();
      if (!b) {
        setHud('未找到 SERVER3 · Mediafire 按钮，请刷新页面后重试。');
        return;
      }
      try { sessionStorage.removeItem(HOP_KEY); } catch (e) {}
      setHud('已点击 SERVER3 · Mediafire，正在前往中转页…');
      clearHudAction();
      try { b.click(); } catch (e) { setHud('点击失败：' + (e && e.message ? e.message : e)); }
    });
  }

  function initProcessing() {
    document.documentElement.classList.add('ryuu-skip-proc');
    addStyle(CSS_BASE + '\n' + CSS_PROCESSING);
    ensureHud();

    if (isOff()) {
      setHud('已暂停自动跳转（当前为 processing 页面，可手动点击 Continue to Download）。');
      return;
    }

    setHud('已隐藏广告，正在自动点击「Continue to Download」…');
    let done = false;
    const go = function () {
      if (done) return;
      const form = $('#continueForm') || $$('form').find(function (f) { return /\/processing\/download/i.test(f.getAttribute('action') || ''); });
      const btn = $('#continueDownloadBtn');
      if (!form && !btn) return;
      done = true;
      try {
        if (btn) btn.click();
        else if (form) form.submit();
      } catch (e) {}
    };
    setTimeout(go, 200);
    setTimeout(go, 900);
  }

  function initDownloadPage() {
    document.documentElement.classList.add('ryuu-skip-dl');
    addStyle(CSS_BASE + '\n' + CSS_DOWNLOAD);
    ensureHud();

    if (isOff()) {
      setHud('已暂停自动跳转（当前为倒计时页，可手动点击 Download）。');
      return;
    }

    setHud('已隐藏广告，正在跳过 9 秒倒计时并获取跳转链接…');

    let finished = false;
    const navigate = function (url) {
      if (finished || !url) return;
      finished = true;
      try { location.href = new URL(url, location.href).href; } catch (e) { location.href = url; }
    };

    // 兜底：直接使用页面自带的 Download 按钮（它的点击处理器会跳到页面脚本已经拿到的真实地址）
    const usePageButton = function () {
      if (finished) return;
      try {
        const cnt = $('.ryuu-sl-countdown-wrap');
        if (cnt) cnt.style.display = 'none';
        const btn = $('#ryuu-sl-download-btn');
        const txt = $('#ryuu-sl-btn-text');
        if (btn) {
          btn.disabled = false;
          btn.style.display = '';
          btn.classList.add('ryuu-sl-ready');
          if (txt) txt.textContent = 'Download';
          btn.click();
        }
      } catch (e) {}
    };

    const container = $('.ryuu-sl-container');
    const apiUrl = container && container.getAttribute('data-api-url');

    if (apiUrl) {
      fetch(apiUrl, { credentials: 'include', headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.success && j.url) {
            setHud('已跳过 9 秒倒计时，正在前往真人验证页…');
            setTimeout(function () { navigate(j.url); }, 100);
          } else {
            setHud('接口未返回链接，改用页面按钮跳转…');
            usePageButton();
          }
        })
        .catch(function () {
          setHud('接口请求失败，改用页面按钮跳转…');
          usePageButton();
        });
      setTimeout(function () { if (!finished) usePageButton(); }, 3500);
    } else {
      usePageButton();
    }
  }

  // ===================== srnky.com 页面 =====================
  function initSrnky() {
    const isCaptcha = !!($('#captchaShortlink') || $('form[action*="/b/"]') || $('input[name="cf-turnstile-response"]'));
    const isCountdown = !!($('#countdown') || $('#timer') || $('button.btn-success'));
    if (!isCaptcha && !isCountdown) return; // 不是短链中转页，不处理

    document.documentElement.classList.add('ryuu-skip-srnky');
    addStyle(CSS_BASE + '\n' + CSS_SRNKY);
    ensureHud();
    startOverlayCleaner();

    if (isCaptcha) initSrnkyCaptcha();
    else initSrnkyCountdown();
  }

  function initSrnkyCaptcha() {
    const btn0 = $('button[name="submit"], button.btn-captcha');
    stripPopupAttrs(btn0);
    setHud('已隐藏广告。① 请先完成 Cloudflare 真人验证；② 通过后点击页面上的「Continue」继续（广告弹窗已自动拦截）。');

    let lastState = '';
    setInterval(function () {
      const b = document.querySelector('button[name="submit"], button.btn-captcha');
      if (!b) return;
      stripPopupAttrs(b);
      const ok = !b.disabled;
      const st = ok ? 'ready' : 'wait';
      if (st === lastState) return;
      lastState = st;
      if (ok) {
        b.classList.add('ryuu-skip-glow');
        setHud('✅ 真人验证已通过！请点击高亮的「Continue」进入下一步（广告弹窗已自动拦截）。');
        try { b.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
      } else {
        setHud('已隐藏广告。① 请先完成 Cloudflare 真人验证；② 通过后点击「Continue」继续（广告弹窗已自动拦截）。');
      }
    }, 300);
  }

  function initSrnkyCountdown() {
    // 这一页的 /links/go 有服务器端时间校验：必须等站点自己的 15 秒倒计时走完，
    // 提前提交会被判定为 Bad Request. 并弹窗。这里只做广告隐藏 + 按钮高亮。
    setHud('已隐藏广告。等待 15 秒倒计时（此页有服务器校验，无法加速），结束后会高亮「Get Link」。');

    let ready = false;
    const tick = function () {
      const b = document.querySelector('button.btn-success');
      if (!b) return;
      stripPopupAttrs(b);
      const waiting = b.classList.contains('disabled') || /wait|等待/i.test(b.textContent || '');
      if (waiting || ready) return;
      ready = true;
      b.classList.add('ryuu-skip-glow');
      setHud('✅ 倒计时结束！请点击高亮的「Get Link」继续（广告弹窗已自动拦截）。');
      try { b.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    };
    setInterval(tick, 250);
    tick();
  }

  // ===================== loanbixby.com 中转页 =====================
  function initLoanbixby() {
    const start = $('#startButton');
    const getLink = $('#getnewlink');
    if (!start || !getLink) return; // 普通文章页，不处理

    document.documentElement.classList.add('ryuu-skip-gate');
    addStyle(CSS_BASE + '\n' + CSS_LOAN);
    ensureHud();
    startOverlayCleaner();
    stripPopupAttrs(start);
    stripPopupAttrs(getLink);

    if (isOff()) {
      setHud('已暂停自动跳转（当前为 loanbixby 中转页）。');
      return;
    }

    const hops = noteHop();
    if (hops > 40) {
      setHud('中转页次数异常（' + hops + ' 次），已暂停自动跳转，请手动检查。');
      return;
    }

    setHud('已进入 loanbixby 中转页，正在跳过 15 秒等待…');
    try { start.click(); } catch (e) {}

    let attempts = 0;
    let lastAttempt = 0;
    const t0 = Date.now();
    const timer = setInterval(function () {
      if (isOff()) return;
      const visible = getLink.offsetParent !== null && getLink.offsetWidth > 0 && getLink.style.display !== 'none';
      if (!visible) {
        // 兜底：2.6 秒后仍不可见，就手动把 Get link 显示出来
        if (Date.now() - t0 > 2600) {
          const tt = $('#newtimer'); if (tt) tt.style.display = 'none';
          const msg = $('#message'); if (msg) msg.style.display = 'block';
          getLink.style.display = 'block';
        }
        return;
      }
      if (attempts === 0 && document.readyState === 'loading') return;
      const now = Date.now();
      if (attempts === 0 || (now - lastAttempt > 1500 && attempts < 5)) {
        attempts += 1;
        lastAttempt = now;
        setHud(attempts === 1 ? '已跳过 15 秒等待，正在前往下一层…' : '正在重试进入下一层…');
        try { getLink.click(); } catch (e) {}
      }
    }, 250);
    window.addEventListener('pagehide', function () { clearInterval(timer); }, { once: true });
  }

  // ===================== 启动 =====================
  function boot() {
    if (!document.body) {
      document.addEventListener('DOMContentLoaded', boot, { once: true });
      return;
    }
    if (HOST === 'ryuugames.com') {
      if (/^\/processing\/?$/i.test(PATH)) { initProcessing(); return; }
      if (/^\/processing\/download\/?$/i.test(PATH)) { initDownloadPage(); return; }
      initArticle();
      return;
    }
    if (HOST === 'srnky.com') { initSrnky(); return; }
    if (HOST === 'loanbixby.com') { initLoanbixby(); return; }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();