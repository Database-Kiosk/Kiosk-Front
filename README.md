# Kiosk-Front
Customer Ordering Interface &amp; Admin Dashboard

테이블 주문 키오스크의 프론트엔드입니다 (React 19 + Vite). 백엔드는 [Kiosk-Server](https://github.com/Database-Kiosk/Kiosk-Server)입니다.

## 실행 환경

- Node.js 22 이상
- 패키지 설치: `npm ci`
- 실행 중인 Kiosk-Server (서버의 `CORS_ORIGIN`에 이 프론트 주소가 있어야 합니다)

## 환경 변수

`.env.example`을 복사해 `.env`를 만듭니다.

| 이름 | 설명 |
|---|---|
| `VITE_API_BASE_URL` | Kiosk-Server 주소 (예: `http://localhost:3000`). 없으면 `http://localhost:3000` |

## 실행

```bash
npm run dev       # 개발 서버 (http://localhost:5173)
npm run build     # 배포용 빌드 (dist/)
npm run preview   # 빌드 결과 미리보기
```

## 화면

| 경로 | 설명 |
|---|---|
| `/order?table={번호}` | 고객 주문 (메뉴 → 장바구니 → 주문 확인 → 모의 결제 → 주문 완료) |
| `/order/history?table={번호}` | 고객 주문 내역 (현재 테이블 세션) |
| `/admin/login` | 관리자 로그인 |
| `/admin/orders`, `/admin/tables`, `/admin/menus`, `/admin/sales` | 주문 현황, 테이블, 메뉴, 매출 관리 |

- 결제는 실제 결제가 아닌 모의 결제입니다.
- 주문 금액은 서버가 DB 가격으로 계산하며, 장바구니에 담은 뒤 가격이 바뀌거나 판매가 중지되면 주문이 거절되고 장바구니에 안내가 표시됩니다.
- 장바구니와 미확인 주문 정보는 브라우저 탭의 sessionStorage에 테이블별로 저장되며, 관리자가 테이블 이용을 종료하면 다음 화면 진입 시 정리됩니다.
