"""마음한올 송장변환 — 테스트 로컬 실행기

1) parser.js · license.js · analytics.js · share.js + tests/cases.js 를 QuickJS 로 그대로 돌립니다.
2) 화면 배선(GA4 태그·이벤트 호출·공유 버튼)을 index.html / app.js 원문에서 확인합니다.
    python3 tests/run-local.py
"""
import json
import pathlib
import re
import sys

import quickjs

ROOT = pathlib.Path(__file__).resolve().parent.parent

ctx = quickjs.Context()
ctx.eval("var window = this; var globalThis = this; var module = undefined;")

for name in ("parser.js", "license.js", "analytics.js", "share.js", "inquiry.js", "tests/cases.js"):
    source = (ROOT / name).read_text(encoding="utf-8")
    try:
        ctx.eval(source)
    except quickjs.JSException as exc:  # noqa: PERF203
        print(f"[로드 실패] {name}: {exc}")
        sys.exit(1)

harness = r"""
(function () {
  var out = [];
  function record(name, pass, detail) { out.push({ name: name, pass: !!pass, detail: detail || '' }); }
  var summary = window.__TonSongCases(window.TalkInvoice, record);
  return JSON.stringify({ summary: summary, results: out });
})()
"""

try:
    payload = json.loads(ctx.eval(harness))
except quickjs.JSException as exc:
    print(f"[실행 실패] {exc}")
    sys.exit(1)

results = payload["results"]

# ── 화면 배선 확인 (브라우저 없이 원문으로 검사) ─────────────────────
HTML = (ROOT / "index.html").read_text(encoding="utf-8")
APP = (ROOT / "app.js").read_text(encoding="utf-8")
INQUIRY = (ROOT / "inquiry.js").read_text(encoding="utf-8")
ANALYTICS = (ROOT / "analytics.js").read_text(encoding="utf-8")
ANALYTICS_CODE = re.sub(r"/\*.*?\*/", "", ANALYTICS, flags=re.S)
ANALYTICS_CODE = re.sub(r"//[^\n]*", "", ANALYTICS_CODE)

wiring = [
    (
        "배선: gtag.js 로드",
        "googletagmanager.com/gtag/js?id=G-37PP2BP7Z6" in HTML,
        "index.html 에 gtag.js 가 없습니다",
    ),
    (
        "배선: 측정 ID config + 광고 신호 끔",
        "gtag('config', 'G-37PP2BP7Z6'" in HTML
        and "allow_google_signals: false" in HTML
        and "allow_ad_personalization_signals: false" in HTML,
        "gtag config 또는 광고 신호 옵션이 없습니다",
    ),
    (
        "배선: analytics.js·share.js·inquiry.js 가 app.js 앞에 로드",
        HTML.find("analytics.js?") != -1
        and HTML.find("share.js?") != -1
        and HTML.find("inquiry.js?") != -1
        and HTML.find("analytics.js?") < HTML.find("app.js?")
        and HTML.find("share.js?") < HTML.find("app.js?")
        and HTML.find("inquiry.js?") < HTML.find("app.js?"),
        "스크립트 순서를 확인하세요",
    ),
    (
        "배선: 공유 버튼 마크업",
        'id="shareRow"' in HTML and 'id="btnShare"' in HTML and 'id="shareStatus"' in HTML,
        "공유 버튼 마크업이 없습니다",
    ),
    (
        "배선: 공유 버튼 문구",
        "같은 공구·산지직송 사장님께 공유하기(링크 복사)" in HTML,
        "버튼 문구가 다릅니다",
    ),
    (
        "배선: convert_run 호출",
        "A.convertRun(" in APP,
        "변환 실행 이벤트가 연결되지 않았습니다",
    ),
    (
        "배선: 외주 전환 배너 헤드라인",
        "우리 쇼핑몰(카페24·고도몰·스마트스토어·우체국쇼핑) 전용 합포장 양식 + 운송장 자동 알림톡까지 한 번에 끝내고 싶으신가요?" in HTML,
        "배너 헤드라인 원문이 없습니다",
    ),
    (
        "배선: 배너 CTA 문구·상단·결과 두 곳 이상",
        "1:1 맞춤 자동화 3일 세팅 문의 (25만 원~ / 무료 진단)" in HTML
        and HTML.count('data-inquiry-placement="nav"') >= 2
        and HTML.count('data-inquiry-placement="result"') >= 2,
        "문의 CTA 문구 또는 배치가 부족합니다",
    ),
    (
        "배선: 문의 모달 — formsubmit·동의·필수 필드",
        'formsubmit.co/ajax/' in HTML
        and 'id="autoForm"' in HTML
        and 'id="autoConsent"' in HTML
        and 'name="email"' in HTML
        and "required" in HTML,
        "문의 모달 폼 구성이 빠졌습니다",
    ),
    (
        "배선: 무료 전환 — 결제·페이월 흔적 없음",
        "29,000" not in HTML
        and "latpeed" not in HTML
        and "paywall" not in APP
        and "계좌이체" not in HTML
        and 'license.js' not in HTML,
        "유료 결제·페이월 흔적이 남아 있습니다",
    ),
    (
        "배선: GA4 문의 클릭 이벤트",
        "A.inquiryClick(" in INQUIRY and "custom_automation_inquiry_click" in ANALYTICS,
        "custom_automation_inquiry_click 이 연결되지 않았습니다",
    ),
    (
        "배선: 계측 모듈이 주문 필드를 다루지 않음",
        not any(
            word in ANALYTICS_CODE
            for word in ("수취인", "연락처", "주소", "phone", "address", "memo")
        ),
        "analytics.js 에 주문 필드 참조가 있습니다",
    ),
    (
        "배선: 개인정보 안내에 GA 문구",
        "Google Analytics" in HTML and "익명 이용 통계" in HTML,
        "화면 개인정보 안내에 계측 설명이 없습니다",
    ),
]

for name, ok, detail in wiring:
    results.append({"name": name, "pass": bool(ok), "detail": "" if ok else detail})

failed = [r for r in results if not r["pass"]]
for r in failed:
    print(f"FAIL  {r['name']}  —  {r['detail']}")

passed = len(results) - len(failed)
print(f"\n{passed}/{len(results)} 통과 · 실패 {len(failed)}건")
sys.exit(0 if not failed else 1)
