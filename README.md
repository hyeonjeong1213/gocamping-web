# GoCamping Map | 전국 캠핑장 조회 및 찜 웹앱

한국관광공사 고캠핑 공공데이터 API와 Kakao Maps SDK를 연동하여 전국 캠핑장 위치를 지도에서 조회하고, Firebase 인증을 통해 관심 캠핑장을 북마크(찜)할 수 있는 정적 웹 애플리케이션입니다.

- **배포 URL:** `https://본인깃허브아이디.github.io/gocamping-web/`

---

## 주요 기능

1. **전국 캠핑장 목록 및 지도 시각화**
   - 한국관광공사_고캠핑 정보 조회서비스_GW(`basedList`) API를 호출하여 캠핑장 이름, 주소, 업종, 좌표 정보를 조회합니다.
   - `sessionStorage` 캐싱을 적용해 불필요한 API 중복 호출 및 일일 트래픽 초과를 방지했습니다.
   - Kakao Maps JavaScript SDK로 캠핑장 마커 및 상세 인포윈도우를 표시하고, 목록 카드 클릭 시 해당 위치로 지도가 이동합니다.

2. **캠핑장 키워드 검색**
   - 캠핑장 이름 또는 지역(주소) 키워드로 실시간 필터링 조회가 가능합니다.

3. **회원가입 / 로그인 및 개인별 찜 목록 관리**
   - Firebase Authentication(이메일/비밀번호) 기반 회원가입 및 로그인 상태를 실시간으로 감지합니다.
   - 로그인한 사용자는 캠핑장별 **찜하기 / 찜해제**가 가능하며, 데이터는 Cloud Firestore(`users/{uid}/camping_bookmarks`)에 저장되어 계정별로 유지됩니다.

---

## 기술 스택

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES Modules)
- **Map & Open API:** Kakao Maps JavaScript SDK, 한국관광공사 고캠핑 정보 조회서비스_GW
- **Backend / Auth / DB:** Firebase Authentication, Cloud Firestore
- **Hosting:** GitHub Pages

---

## 폴더 구조

```text
gocamping-web/
├── index.html          # 메인 UI 및 로그인/회원가입 모달
├── css/
│   └── style.css       # 반응형 및 흑백 모노톤 스타일시트
├── js/
│   ├── config.js       # Firebase 설정 및 공공데이터 API 인증키
│   ├── auth.js         # Firebase 이메일 인증 및 Firestore 북마크 CRUD
│   ├── api.js          # 고캠핑 API 데이터 호출 및 세션 캐싱
│   └── map.js          # Kakao Map 초기화, 마커 렌더링, 검색 및 UI 이벤트 제어
└── README.md