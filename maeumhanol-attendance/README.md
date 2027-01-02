# 마음한올 늘봄·방과후 출석·활동기록부 — 정적 배포본

초등 늘봄·방과후 강사가 회차별 출석·활동 기록·관찰 메모를 관리하고 학생별 기록부를 인쇄하는 업무용 웹앱입니다. 정적 파일만으로 동작하며 서버·DB·로그인·외부 API·외부 CDN을 쓰지 않습니다.

- 이 폴더 전체가 GitHub Pages 공개 루트입니다. (`index.html`, `assets/`, `favicon.svg`, `og-image.png`, `licenses/`)
- 데이터 저장: 방문자 브라우저의 IndexedDB(`maeumhanol-private-v1` → `classroom.sqlite`, sql.js Web Worker). 서버 전송 없음.
- 첫 실행 시 가상의 예시 수업(12회차, 지어낸 이름 12명)이 들어 있습니다. `설정 → 새 수업 시작`으로 실제 기록을 시작하세요.
- 내보내기: 전체 JSON 백업·복원, 회차별 CSV(7열), 학생별 기록부 인쇄(A4).
- HTTPS(또는 localhost)에서만 Worker·IndexedDB가 동작합니다. `file://`로는 열리지 않습니다.

## 로컬 미리보기

```sh
python3 -m http.server 8000 --directory .
# http://localhost:8000/
```

## GitHub Pages 배포 (승인 후 실행)

```sh
cd work/aitestbed-qa-20270101/fixed/maeumhanol-attendance
git init -b main
git add -A
git commit -m "마음한올 늘봄·방과후 출석·활동기록부 정적 배포"
gh repo create doggonug-cpu/maeumhanol-attendance --public --source=. --push
gh api repos/doggonug-cpu/maeumhanol-attendance/pages -X POST \
  -f 'source[branch]=main' -f 'source[path]=/'
# 예상 주소: https://doggonug-cpu.github.io/maeumhanol-attendance/
```

이미 저장소가 있으면 `git remote add origin https://github.com/doggonug-cpu/maeumhanol-attendance.git && git push -u origin main`.

## 원본 ZIP과 다른 점 (2027-01-01 QA 보완)

1. 배포본에 빠져 있던 글꼴 라이선스 문서를 `licenses/fonts.txt`로 추가(Pretendard·Geist Mono 등 SIL OFL 1.1 고지. 원본 소스의 `src/vibe-design/fonts/OFL.txt`와 동일 내용).
2. `index.html`에 Open Graph·Twitter 카드 메타와 `og-image.png`(1200×630) 추가.
3. 그 밖의 코드·기능은 원본 ZIP과 동일.

## 검증

- 데스크톱 1280 / 태블릿 768 / 모바일 390·360에서 콘솔 에러 0, 외부 요청 0, 문서 가로 오버플로 0(명단 표는 표 안에서만 가로 스크롤).
- 출석 상태 변경, 모두 출석(미기록만 변경), 개별 기록 펼침·메모 동기화, 회차 이동, 학생 추가(동명이인 구분), 기록부 출석률·‘산정 전’, JSON 백업·잘못된 파일 거부·복원 확인, CSV 내보내기, 새 수업 시작, 새로고침 유지, Esc 닫기 모두 통과.
- 인쇄: 12회차 예시 기록부가 A4 2페이지로 분할(머리글 반복), 1페이지에 11행·2페이지에 1행.
- 자세한 기록: `work/aitestbed-qa-20270101/QA_REPORT.md`
