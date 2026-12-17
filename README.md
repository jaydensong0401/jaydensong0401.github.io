# 송민제 · Public Portfolio

AX·AI, 서비스·운영, OpenAI Game Builders Seoul 참여 게임의 기획과 구현을 소개하는 공개 웹사이트입니다.

## 사이트

https://jaydensong0401.github.io/

| 경로 | 프로젝트 |
| --- | --- |
| `/` | 소개·프로젝트 목록·작업 방식 |
| `/resume/` | 이력서 (공통 틀) · 업무 강점 · 프로젝트 → 사례 페이지 연결 · 인쇄/PDF 저장 |
| `/work/` | → `/resume/` 이동 (12-16 합침) |
| `/mailwork/` | 메일 요청을 업무로 연결하는 AI 업무 도구 |
| `/wiki-chatbot/` | 제네시스 전 차종의 혜택 오퍼링·프리빌리지·기프트를 위한 사내 질의응답·정책 정리 |
| `/chagog/` | 사진 기록·기기 내 OCR 품질 검증·관리자 지표·SNS 회원 모집을 설계한 가계부 |
| `/visitor-system/` | QR 현장 등록·사전 방문 신청·관리자 운영 |
| `/mj-dashboard/` | 홈·상세 역할, 원본 일정 연결, 저장·복구를 설계한 개인 작업 공간 |
| `/glgym/` | 체육관 수업 예약·대기·회원권·시간표 운영과 PC·모바일 화면 |
| `/what-the-hatch/` | What the Hatch?! 제작 이력·개인 역할·실제 게임 화면 |
| `/last-track/` | LAST TRACK : PROTOCOL 시나리오·서사·연출·플레이 경험 |

## 구성

- 별도 빌드가 필요 없는 HTML·CSS·JavaScript 사이트입니다.
- GitHub Pages: `main` 브랜치의 `/ (root)`에서 게시합니다.
- `.nojekyll`을 사용합니다.
- 공통 스타일과 동작: `assets/site.css`, `assets/site.js`.
- 프로젝트별 페이지: 각 폴더의 `index.html`.
- `/resume/`는 로컬 이력 편집 앱(career-page)의 내용을 공통 틀로 보여 주는 페이지입니다. 편집 앱과 원본 데이터는 공개 저장소에 넣지 않으며, 전화번호는 빼고 이메일만 공개합니다.
  - 내용: `content/pages/resume.json`의 `content`. 편집 앱에서 내보낸 HTML을 `python tools/site/resume-import.py <내보낸 html>`로 가져옵니다. 내보낸 파일을 `resume/index.html`에 그대로 덮어쓰지 않습니다(공통 틀과 링크가 사라짐).
  - 생성: `node tools/site/build.mjs resume --publish` → `resume/index.html`, 이어서 `node tools/site/build.mjs home --publish`(홈 이력 띠).
  - 프로젝트 → 사례 페이지 연결은 `resume.json`의 `cases`(프로젝트 id 기준)에 있어 다시 가져와도 유지됩니다. `case`는 항목 전체가 링크, `related`는 '관련 사례' 링크만. 주소는 `https://jaydensong0401.github.io/…` 절대 주소라 PDF로 저장해도 눌립니다.
  - 다시 가져와도 유지되는 이 저장소 쪽 설정: `sync`(포트폴리오에서 그대로 가져오기, 사례 7건), `add`(포트폴리오에만 있는 프로젝트), `fixes`(편집 앱 문장 중 포트폴리오와 다른 값 바로잡기), `override`(프로젝트를 이 저장소에서 다시 쓰기: 데이터 분석 = 대출 파트), `ways`(업무 강점).
- 프로젝트의 실제 사용 로고·파비콘: `assets/brands/`.
- 프로젝트 썸네일(1200×675 webp, 홈 카드·링크 미리보기용): `node tools/thumbs/build.mjs`로 만듭니다. Playwright(Chromium)가 필요합니다. 공개 결과 수치가 있는 AX(Mailwork)와 게임은 어두운 바탕에 수치를 넣은 B안, 서비스(차곡·방문자·MJ·GLGYM)는 차곡 구조의 추천안입니다. Wiki-ChatBot 카드는 `wiki-chatbot/assets/cover.svg` 구조도를 씁니다. 게임은 사례 페이지 첫 화면 이미지를 16:9로 맞춰 바탕으로 씁니다. 홈 카드 왼쪽 아래 배지 자리(썸네일 세로 540px 아래)에는 읽어야 할 내용을 두지 않습니다. 차곡의 `chagog/assets/cover.webp`는 사례 페이지 첫 화면용으로 그대로 둡니다.
- 순위나 확정 프로젝트 순서를 부여하지 않고 AX·AI / 서비스·운영 / 게임으로 구분합니다.
- 새 프로젝트는 폴더를 만들고 메인 페이지에 링크를 추가하면 됩니다.
- 문제·해결 설명 원문은 `content/explanations/`에 프로젝트별 JSON으로 나눠 관리합니다.
- 수정 후 `python tools/render-explanations.py`로 사례 본문과 사이트맵 갱신일을 갱신합니다. 사용 방법은 `content/explanations/README.md`를 참고합니다.
- `/llm-wiki/`는 이전 주소입니다. 기존 링크를 위해 `/wiki-chatbot/`으로 자동 이동하는 페이지만 남겨 두었습니다.
- 포트폴리오 검토와 개편 할 일: `docs/portfolio-review.md`, `docs/portfolio-todo.md` (2026-11-30).
- 개편 입력 양식과 페이지별 변경안(텍스트 초안): `docs/input-form.md`, `docs/page-changes/`.
- 면접 노트 공부용 텍스트: `docs/interview-notes/` (원본은 `content/explanations/*.json`). 공개 사이트에는 면접 노트 페이지를 두지 않습니다.
- **개편 기획안(기준 문서): `docs/plan.md`.**
- 이력서·포트폴리오 합치기: `docs/resume-merge-review.md` (12-16 B안 반영). 홈의 '이력' 띠는 `resume.json`에서 가져오므로 이력서를 바꾸면 홈도 다시 만듭니다(`node tools/site/build.mjs home --publish`).
- 이름은 `content/site.json`의 `name`·`mark` 한 곳. 사례 본문(`python tools/render-explanations.py`)도 여기서 이름을 가져옵니다.
- **`node tools/site/legacy.mjs`는 다시 실행하지 않습니다.** 옛 커밋에서 파일을 복원하므로, 12-17에 내린 사내 화면 캡처가 `legacy/_files/`로 되살아납니다. 이전 양식 페이지를 고칠 때는 `legacy/` 파일을 직접 고칩니다.
- 디자인 규격 페이지 `preview/design-spec/`, 공통 스타일 `assets/common.css`, 내장 글꼴 `assets/fonts/pretendard/`(SIL OFL 1.1). Wiki-ChatBot 시범 페이지 `preview/wiki-chatbot/`. 메인 디자인 시안 `preview/home-designs/`(`node tools/site/home-designs.mjs`로 생성). `preview/`는 검색 제외.

## 프로젝트별 기획 기록

포트폴리오를 작성할 때는 [프로젝트별 기획 기록](content/planning/README.md)에서 해당 프로젝트의 결정사항, 문제 해결 사례, 기획자 생각을 먼저 확인하세요.

방문자 출입 관리 포트폴리오를 만들거나 갱신할 때는 [방문자 기획 기록](content/planning/visitor-system/README.md)을 먼저 참고하세요. 사전 승인 절차를 정한 배경과 운영 화면에서 발견한 문제를 [공개 사례 페이지](https://jaydensong0401.github.io/visitor-system/#takeaways)와 함께 볼 수 있습니다.

## 공개 자료의 범위

공개용으로 정리한 소개 페이지와 가상 데이터 화면, 설명용 자료만 포함합니다.
운영 앱 소스 전체, 실제 메일·방문·정책 원장, DB, 계정과 인증 정보는 포함하지 않습니다.

- Mailwork 화면: 공개 샘플의 가상 데이터 데모 캡처.
- Wiki-ChatBot 화면: 사내 화면 캡처를 싣지 않습니다. 질문 범위·정책 추가·검토·자료 관리의 흐름은 `wiki-chatbot/assets/`의 구조도(SVG)와 설명으로 대체했습니다. 엑셀 청킹 설계와 내부 정책 추가 절차를 보강했습니다. 개편 기획: `wiki-chatbot/README.md`.
- 차곡 가계부 화면: 앱의 예시 장부(홈), 합성 사진 두 장을 실제 기기 내 OCR로 읽은 가상 거래(검토), 격리 검증 환경의 시연용 수치(관리자) 캡처. 실제 거래·운영 DB·계정 정보는 사용하지 않습니다.
- 방문자 관리 화면: 원본 템플릿에 가상 데이터만 사용한 캡처.
- MJ Dashboard 화면: 공개 샘플의 가상 데이터 PC·모바일 캡처(2026-11-05, 뉴스·메일 포함 가상 예시).
- GLGYM 화면: 원본 UI 페이지·스타일을 별도 환경에서 실행한 가상 회원·수업 데이터 캡처. 실제 운영 DB·메일·푸시는 사용하지 않습니다.
- 게임 커버·콘셉트 이미지와 실제 플레이 화면은 각각 표시합니다. 게임 전체 기능을 개인 단독 기여로 소개하지 않습니다.
- 기존 증거 기록일과 이번 포트폴리오 갱신일은 구분합니다.
- 문서에 기재한 기능 확인과 실사용 성과 측정은 서로 다른 범위입니다.
- 7개 사례에 문제·원인·선택·대가·근거·다음 검증의 설명을 보강했습니다. 면접 노트의 답변은 준비용 초안이며 개인 담당·기간·실제 성과는 본인의 증빙으로 확정해 사용합니다.

## 로컬 확인

```sh
python -m http.server 8787 --bind 127.0.0.1
```

정리일: 2026-11-09.
