# 완도애 2027 설 선물세트 주문서 — 정적 배포본

완도애협동조합의 법인·단체 고객용 1페이지 주문서입니다. 정적 파일만으로 동작하며 서버·DB·로그인·외부 API를 쓰지 않습니다.

- 이 폴더 전체가 GitHub Pages 공개 루트입니다. (`index.html`, `assets/`, `favicon.svg`, `og-image.png`, `licenses/`)
- 데이터 저장: 방문자 브라우저의 `localStorage` (`wandoae.seollal.2027.draft.v1`)에만 저장. 서버 전송 없음.
- 내보내기: 주문 문구 복사, 주문서 인쇄(A4), JSON(사무용 콘솔 Workspace v1), CSV(택배 송장 9열).
- 가격: 실속 답례형(B2B-29) 29,000원, 프리미엄형(B2B-49) 49,000원(부가세 포함). 배송지 2곳 이상이면 3,500원 × 전체 세트 수 배송비.

## 로컬 미리보기

`file://`로 열면 ES 모듈 CORS 때문에 동작하지 않습니다. 반드시 HTTP로 여세요.

```sh
python3 -m http.server 8000 --directory .
# http://localhost:8000/
```

## GitHub Pages 배포 (승인 후 실행)

```sh
cd work/aitestbed-qa-20270101/fixed/wandoae-seol-order
git init -b main
git add -A
git commit -m "완도애 2027 설 선물세트 주문서 정적 배포"
gh repo create doggonug-cpu/wandoae-seol-order --public --source=. --push
gh api repos/doggonug-cpu/wandoae-seol-order/pages -X POST \
  -f 'source[branch]=main' -f 'source[path]=/'
# 예상 주소: https://doggonug-cpu.github.io/wandoae-seol-order/
```

이미 저장소가 있으면 `git remote add origin https://github.com/doggonug-cpu/wandoae-seol-order.git && git push -u origin main`.

## 원본 ZIP과 다른 점 (2027-01-01 QA 보완)

1. 모바일(≤639px)·태블릿(≤1023px)에서 바다 일러스트가 제목·안내문 뒤를 지나 흰 글씨 대비가 1.1~2.7:1로 떨어지던 문제를 고침. 좁은 화면에서는 일러스트를 본문 아래 가로 띠로 내려 텍스트가 짙은 남색 위에 놓이게 함(대비 6.9:1 이상). `assets/index-U4oFRX8c.css` 끝에 규칙 추가.
2. `index.html`에 Open Graph·Twitter 카드 메타와 `og-image.png`(1200×630) 추가.
3. 그 밖의 코드·기능은 원본 ZIP과 동일.

## 검증

- 데스크톱 1280 / 태블릿 768 / 모바일 390·360에서 콘솔 에러 0, 외부 요청 0, 가로 오버플로 0.
- 배송지 1곳(2+1세트 107,000원), 2곳(배송비 3,500원×6세트=21,000원, 총 275,000원), 일괄 적용, 삭제·확인, 문구 복사, JSON/CSV 내려받기, A4 인쇄 PDF, 새로고침 복구, 전체 지우기 모두 통과.
- CSV 수식 주입 방지(`= + - @` 앞에 작은따옴표), UTF-8 BOM·CRLF 확인.
- 자세한 기록: `work/aitestbed-qa-20270101/QA_REPORT.md`
