// js/api.js
import { GOCAMPING_SERVICE_KEY } from "./config.js";

const BASE_URL = "https://apis.data.go.kr/B551011/GoCamping/basedList";
const CACHE_KEY = "gocamping_list_cache_v1";

export async function fetchCampingList(numOfRows = 100) {
  // 1. 세션 캐시가 있으면 API 재호출 없이 즉시 반환
  const cached = sessionStorage.getItem(CACHE_KEY);
  if (cached) {
    return JSON.parse(cached);
  }

  // 2. Encoding 키를 URL에 직접 결합하여 호출
  const url = `${BASE_URL}?serviceKey=${GOCAMPING_SERVICE_KEY}&numOfRows=${numOfRows}&pageNo=1&MobileOS=ETC&MobileApp=GoCampingWeb&_type=json`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`고캠핑 API 요청 실패 (HTTP ${response.status})`);
  }

  const data = await response.json();
  const items = data?.response?.body?.items?.item || [];

  // 좌표(mapX, mapY)가 존재하는 유효 데이터만 필터링
  const validItems = items.filter((item) => item.mapX && item.mapY);

  sessionStorage.setItem(CACHE_KEY, JSON.stringify(validItems));
  return validItems;
}