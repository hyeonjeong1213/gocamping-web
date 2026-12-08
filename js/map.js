// js/map.js
import { fetchCampingList } from "./api.js";
import {
  registerUser,
  loginUser,
  logoutUser,
  loadUserBookmarks,
  toggleBookmark,
  bookmarkedIds,
  subscribeAuthState
} from "./auth.js";

let map;
let markers = [];
let currentInfowindow = null;
let allCampings = [];
let currentViewList = [];
let isRegisterMode = false;
let isBookmarkView = false;

// DOM 요소
const listEl = document.getElementById("camping-list");
const countEl = document.getElementById("result-count");
const searchInput = document.getElementById("search-input");
const authModal = document.getElementById("auth-modal");
const authForm = document.getElementById("auth-form");
const authError = document.getElementById("auth-error");

// 1. Kakao Map 초기화
function initMap() {
  const container = document.getElementById("map");
  const options = {
    center: new kakao.maps.LatLng(36.5, 127.8), // 대한민국 중심 좌표
    level: 12
  };
  map = new kakao.maps.Map(container, options);
}

// 2. 기존 마커 초기화
function clearMarkers() {
  markers.forEach((m) => m.setMap(null));
  markers = [];
  if (currentInfowindow) {
    currentInfowindow.close();
    currentInfowindow = null;
  }
}

// 3. 목록 및 지도 마커 렌더링
function renderCampings(list) {
  currentViewList = list;
  clearMarkers();
  listEl.innerHTML = "";
  countEl.textContent = `총 ${list.length}개 캠핑장`;

  if (list.length === 0) {
    listEl.innerHTML = `<li class="camping-item"><p>표시할 캠핑장이 없습니다.</p></li>`;
    return;
  }

  const bounds = new kakao.maps.LatLngBounds();

  list.forEach((item) => {
    const lat = parseFloat(item.mapY);
    const lng = parseFloat(item.mapX);
    if (isNaN(lat) || isNaN(lng)) return;

    const position = new kakao.maps.LatLng(lat, lng);
    bounds.extend(position);

    // 마커 생성
    const marker = new kakao.maps.Marker({
      map: map,
      position: position,
      title: item.facltNm
    });
    markers.push(marker);

    // 인포윈도우 내용
    const iwContent = `
      <div style="padding:10px; min-width:200px; font-size:13px; line-height:1.5;">
        <strong>${item.facltNm}</strong><br/>
        <span style="color:#555;">${item.addr1 || "주소 정보 없음"}</span><br/>
        <span style="color:#777;">${item.tel || ""}</span>
      </div>
    `;
    const infowindow = new kakao.maps.InfoWindow({
      content: iwContent,
      removable: true
    });

    kakao.maps.event.addListener(marker, "click", () => {
      if (currentInfowindow) currentInfowindow.close();
      infowindow.open(map, marker);
      currentInfowindow = infowindow;
    });

    // 좌측 사이드바 카드 생성
    const isSaved = bookmarkedIds.has(String(item.contentId));
    const li = document.createElement("li");
    li.className = "camping-item";
    li.innerHTML = `
      <h3>${item.facltNm}</h3>
      <p>${item.addr1 || "주소 정보 없음"}</p>
      <div class="item-actions">
        <span class="tag">${item.induty || "일반야영장"}</span>
        <button class="${isSaved ? "btn-dark" : "btn-outline-dark"} btn-bookmark" data-id="${item.contentId}">
          ${isSaved ? "★ 찜해제" : "☆ 찜하기"}
        </button>
      </div>
    `;

    // 카드 클릭 시 해당 위치로 지도 확대 이동
    li.addEventListener("click", (e) => {
      if (e.target.classList.contains("btn-bookmark")) return;
      map.setLevel(5);
      map.panTo(position);
      if (currentInfowindow) currentInfowindow.close();
      infowindow.open(map, marker);
      currentInfowindow = infowindow;
    });

    // 찜 버튼 클릭 이벤트
    const bookmarkBtn = li.querySelector(".btn-bookmark");
    bookmarkBtn.addEventListener("click", async () => {
      const added = await toggleBookmark(item);
      if (isBookmarkView && !added) {
        // 찜 목록 보기 상태에서 해제하면 즉시 목록에서 제거
        const updated = currentViewList.filter((c) => String(c.contentId) !== String(item.contentId));
        renderCampings(updated);
      } else {
        renderCampings(currentViewList);
      }
    });

    listEl.appendChild(li);
  });

  if (list.length > 0) {
    map.setBounds(bounds);
  }
}

// 4. 검색 및 필터 이벤트
function handleSearch() {
  isBookmarkView = false;
  const keyword = searchInput.value.trim().toLowerCase();
  if (!keyword) {
    renderCampings(allCampings);
    return;
  }
  const filtered = allCampings.filter(
    (item) =>
      (item.facltNm && item.facltNm.toLowerCase().includes(keyword)) ||
      (item.addr1 && item.addr1.toLowerCase().includes(keyword))
  );
  renderCampings(filtered);
}

document.getElementById("btn-search").addEventListener("click", handleSearch);
searchInput.addEventListener("keyup", (e) => {
  if (e.key === "Enter") handleSearch();
});

document.getElementById("btn-reset").addEventListener("click", () => {
  isBookmarkView = false;
  searchInput.value = "";
  renderCampings(allCampings);
});

// 5. 로그인/회원가입 모달 제어
document.getElementById("btn-open-auth").addEventListener("click", () => {
  authError.textContent = "";
  authModal.classList.remove("hidden");
});

document.getElementById("btn-close-auth").addEventListener("click", () => {
  authModal.classList.add("hidden");
});

document.getElementById("btn-switch-mode").addEventListener("click", () => {
  isRegisterMode = !isRegisterMode;
  document.getElementById("auth-title").textContent = isRegisterMode ? "회원가입" : "로그인";
  document.getElementById("btn-submit-auth").textContent = isRegisterMode ? "가입하기" : "로그인";
  document.getElementById("auth-switch-text").textContent = isRegisterMode
    ? "이미 계정이 있으신가요?"
    : "계정이 없으신가요?";
  document.getElementById("btn-switch-mode").textContent = isRegisterMode ? "로그인" : "회원가입";
  authError.textContent = "";
});

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("auth-email").value.trim();
  const password = document.getElementById("auth-password").value;
  authError.textContent = "";

  try {
    if (isRegisterMode) {
      await registerUser(email, password);
    } else {
      await loginUser(email, password);
    }
    authForm.reset();
    authModal.classList.add("hidden");
  } catch (err) {
    authError.textContent = `오류: ${err.code || err.message}`;
  }
});

document.getElementById("btn-logout").addEventListener("click", async () => {
  await logoutUser();
});

// 내 찜 목록 보기 버튼
document.getElementById("btn-bookmarks").addEventListener("click", async () => {
  const user = (await import("./auth.js")).auth.currentUser;
  if (!user) return;
  isBookmarkView = true;
  const savedList = await loadUserBookmarks(user.uid);
  renderCampings(savedList);
});

// 6. 인증 상태 변경 감지 및 초기 데이터 로드
subscribeAuthState(async (user) => {
  const btnOpenAuth = document.getElementById("btn-open-auth");
  const btnLogout = document.getElementById("btn-logout");
  const btnBookmarks = document.getElementById("btn-bookmarks");
  const userEmailBadge = document.getElementById("user-email");

  if (user) {
    btnOpenAuth.classList.add("hidden");
    btnLogout.classList.remove("hidden");
    btnBookmarks.classList.remove("hidden");
    userEmailBadge.textContent = user.email;
    userEmailBadge.classList.remove("hidden");
    await loadUserBookmarks(user.uid);
  } else {
    btnOpenAuth.classList.remove("hidden");
    btnLogout.classList.add("hidden");
    btnBookmarks.classList.add("hidden");
    userEmailBadge.classList.add("hidden");
    bookmarkedIds.clear();
  }

  if (allCampings.length > 0) {
    renderCampings(currentViewList.length ? currentViewList : allCampings);
  }
});

// 앱 시작
window.addEventListener("DOMContentLoaded", async () => {
  initMap();
  try {
    allCampings = await fetchCampingList(100);
    renderCampings(allCampings);
  } catch (err) {
    console.error(err);
    countEl.textContent = "데이터 로드 실패 (콘솔 확인)";
  }
});