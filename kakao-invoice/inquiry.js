/* 마음한올 송장변환 — 1:1 맞춤 자동화 문의 모달
 *
 * 상단 안내 바·내비게이션·변환 결과 아래 배너의 [data-inquiry] 버튼이 모두 이 모달을
 * 엽니다. 문의 내용은 FormSubmit(AJAX)으로 운영자 메일에 전달되며, 페이지에는
 * 개인 메일 주소를 적지 않습니다.
 *
 * GA4: 열릴 때 custom_automation_inquiry_click 한 건만 보냅니다(위치 값 nav|result).
 *       문의서에 적힌 이름·연락 이메일은 분석 도구로 보내지 않습니다.
 */
(function (root, factory) {
  var api = factory();
  if (api) { root.TonInquiry = api; }
  if (typeof module === 'object' && module.exports) { module.exports = api; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var FORM_ENDPOINT = 'https://formsubmit.co/ajax/0e95d93c687b1b0b2346af06319b0a58';
  var PLACEMENTS = ['nav', 'result'];
  var TIMEOUT_MS = 15000;
  var CLOSE_DELAY_MS = 4000;

  function analytics() {
    var win = typeof window !== 'undefined' ? window : null;
    return (win && win.TonAnalytics) || null;
  }

  function placementOf(node) {
    var value = node && node.getAttribute ? node.getAttribute('data-inquiry-placement') : '';
    return PLACEMENTS.indexOf(value) === -1 ? 'result' : value;
  }

  /* formsubmit 전송 본문. 허니팟(_honey)은 보내지 않고, 캡차·출처·시각만 덧붙입니다. */
  function buildBody(form, href) {
    var data = new URLSearchParams();
    new FormData(form).forEach(function (value, key) {
      if (key === '_honey') { return; }
      data.append(key, value);
    });
    data.append('_captcha', 'false');
    data.append('page', href || '');
    data.append('접수 시각', new Date().toISOString());
    return data;
  }

  /* 필수 항목 검사 — {ok, field, message}. field 는 포커스를 옮길 요소. */
  function validate(form) {
    var name = form.elements['이름·상호'];
    var email = form.elements['email'];
    var consent = form.elements['개인정보 동의'];

    if (!name || !name.value.trim()) {
      return { ok: false, field: name, message: '이름이나 상호를 적어 주세요.' };
    }
    if (!email || !email.value.trim() || (email.checkValidity && !email.checkValidity())) {
      return { ok: false, field: email, message: '답장받을 이메일 주소를 확인해 주세요.' };
    }
    if (!consent || !consent.checked) {
      return { ok: false, field: consent, message: '문의 회신을 위한 이메일 수집에 동의해 주세요.' };
    }
    return { ok: true, field: null, message: '' };
  }

  function markField(node, bad) {
    if (!node) { return; }
    var wrap = node.closest ? (node.closest('.field') || node.closest('.check')) : null;
    if (wrap) { wrap.classList.toggle('has-error', !!bad); }
  }

  function clearMarks(form) {
    Array.prototype.forEach.call(form.querySelectorAll('.field, .check'), function (node) {
      node.classList.remove('has-error');
    });
  }

  function say(node, text, isError) {
    if (!node) { return; }
    node.textContent = text || '';
    if (node.classList) { node.classList.toggle('is-err', !!isError); }
  }

  function attach(options) {
    var doc = (options && options.document) || (typeof document !== 'undefined' ? document : null);
    if (!doc) { return null; }

    var dialog = doc.getElementById('autoDialog');
    var form = doc.getElementById('autoForm');
    var status = doc.getElementById('autoStatus');
    var closeBtn = doc.getElementById('autoDialogClose');
    var cancelBtn = doc.getElementById('autoDialogCancel');
    var openers = doc.querySelectorAll('[data-inquiry]');
    if (!dialog || !form) { return null; }

    var lastFocus = null;
    var closeTimer = null;
    var busy = false;

    function isOpen() {
      return dialog.hasAttribute('open');
    }

    function open(node) {
      var placement = placementOf(node);
      var A = analytics();
      if (A && A.inquiryClick) { A.inquiryClick(placement); }

      say(status, '');
      clearMarks(form);
      lastFocus = node || doc.activeElement;

      if (typeof dialog.showModal === 'function' && !dialog.open) {
        try { dialog.showModal(); } catch (err) { dialog.setAttribute('open', ''); }
      } else if (!dialog.open) {
        dialog.setAttribute('open', '');
        dialog.classList.add('is-fallback');
      }

      var first = form.querySelector('input[type="text"], input:not([type]), select');
      if (first) { window.setTimeout(function () { try { first.focus(); } catch (err) { /* 무시 */ } }, 30); }
    }

    function close() {
      window.clearTimeout(closeTimer);
      if (typeof dialog.close === 'function' && dialog.open) {
        try { dialog.close(); } catch (err) { dialog.removeAttribute('open'); }
      } else {
        dialog.removeAttribute('open');
      }
      dialog.classList.remove('is-fallback');
      if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (err) { /* 무시 */ } }
    }

    Array.prototype.forEach.call(openers, function (node) {
      node.addEventListener('click', function (event) {
        if (event) { event.preventDefault(); }
        open(node);
      });
    });

    if (closeBtn) { closeBtn.addEventListener('click', close); }
    if (cancelBtn) { cancelBtn.addEventListener('click', close); }

    /* 바깥(백드롭)을 누르면 닫습니다. */
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) { close(); }
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (busy) { return; }

      var check = validate(form);
      clearMarks(form);
      if (!check.ok) {
        markField(check.field, true);
        say(status, check.message, true);
        if (check.field && check.field.focus) { check.field.focus(); }
        return;
      }

      var honey = form.elements['_honey'];
      if (honey && honey.value) {
        say(status, '문의를 접수했습니다. 감사합니다.');
        form.reset();
        return;
      }

      var button = form.querySelector('button[type="submit"]');
      var label = button ? button.textContent : '';
      var timer;
      busy = true;
      if (button) { button.disabled = true; button.textContent = '보내는 중…'; }
      say(status, '');

      var guard = new Promise(function (_, reject) {
        timer = window.setTimeout(function () { reject(new Error('timeout')); }, TIMEOUT_MS);
      });

      Promise.race([
        fetch(form.getAttribute('action') || FORM_ENDPOINT, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: buildBody(form, window.location.href)
        }).then(function (res) { return res.json().catch(function () { return {}; }); }),
        guard
      ]).then(function (result) {
        window.clearTimeout(timer);
        var ok = result && (result.success === 'true' || result.success === true);
        if (!ok) { throw new Error('not accepted'); }
        form.reset();
        busy = false;
        if (button) { button.disabled = false; button.textContent = label; }
        say(status, '문의를 접수했습니다. 남기신 이메일로 1영업일 안에 답장드립니다(메일이 안 보이면 스팸함도 확인해 주세요).');
        closeTimer = window.setTimeout(close, CLOSE_DELAY_MS);
      }).catch(function () {
        window.clearTimeout(timer);
        busy = false;
        if (button) { button.disabled = false; button.textContent = label; }
        say(status, '지금은 문의를 받지 못했습니다. 잠시 뒤 다시 시도해 주세요.', true);
      });
    });

    return { open: open, close: close, isOpen: isOpen, validate: validate };
  }

  /* defer 스크립트는 DOM 파싱 뒤에 실행되므로 바로 붙입니다. */
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { attach(); });
    } else {
      attach();
    }
  }

  return {
    FORM_ENDPOINT: FORM_ENDPOINT,
    EVENT_NAME: 'custom_automation_inquiry_click',
    PLACEMENTS: PLACEMENTS,
    TIMEOUT_MS: TIMEOUT_MS,
    buildBody: buildBody,
    validate: validate,
    attach: attach
  };
});
