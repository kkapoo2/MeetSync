# MeetSync API 명세서

## 1. 개발 환경

| 항목 | 내용 |
|---|---|
| Backend | FastAPI |
| Frontend | React + Vite |
| Database | MySQL 8.0 |
| Base URL | http://localhost:8000 |
| Swagger UI | http://localhost:8000/docs |
| OpenAPI JSON | http://localhost:8000/openapi.json |
| Content-Type | application/json |
| 인증 방식 | Bearer Token |

### 백엔드 실행

```powershell
docker compose up -d
```

### CORS 허용 주소

- http://localhost:5173
- http://127.0.0.1:5173

## 2. API 목록

| Method | Endpoint | 기능 | 인증 |
|---|---|---|---|
| GET | / | 서버 기본 응답 | X |
| GET | /health | 서버 상태 확인 | X |
| GET | /health/db | DB 연결 확인 | X |
| POST | /meetings | 모임 생성 | X |
| POST | /meetings/join | 모임 참여 | X |
| GET | /meetings/{meeting_id} | 모임 정보 조회 | O |
| GET | /meetings/{meeting_id}/members | 참여자 목록 조회 | O |
| GET | /meetings/{meeting_id}/members/me | 내 참여자 정보 조회 | O |
| GET | /meetings/{meeting_id}/dashboard | 모임 대시보드 조회 | O |

## 3. 인증 방식

모임 생성 또는 참여에 성공하면 access_token이 발급된다.

이후 인증이 필요한 API 요청에는 다음 헤더를 포함해야 한다.

```http
Authorization: Bearer {access_token}
```

토큰은 모임별 참여자를 식별하기 위해 사용한다. 다른 모임의 토큰으로 접근할 수 없다.

프론트엔드는 모임 ID와 인증 토큰을 함께 관리해야 한다.

## 4. 모임 생성

### POST /meetings

모임을 생성하고 생성자를 방장으로 등록한다.

인증: 필요 없음

### Request Body

```json
{
  "title": "친구들과 연말 모임",
  "nickname": "민지",
  "use_whenwe": true,
  "use_halfway": true,
  "use_picktogether": true
}
```

### Request Fields

| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| title | string | O | 모임 이름, 1~100자 |
| nickname | string | O | 닉네임, 1~30자 |
| use_whenwe | boolean | X | 시간 조율 기능 사용 여부 |
| use_halfway | boolean | X | 중간 장소 추천 기능 사용 여부 |
| use_picktogether | boolean | X | 취향 투표 기능 사용 여부 |
| start_date | date 또는 null | X | 시작일 |
| end_date | date 또는 null | X | 종료일 |

기능 선택 필드의 기본값은 true이다.

최소 한 가지 기능을 선택해야 한다.

날짜는 생략할 수 있으며, 입력하는 경우 시작일과 종료일을 함께 입력해야 한다.

날짜 형식은 YYYY-MM-DD이다.

### Response — 201 Created

```json
{
  "id": 1,
  "title": "친구들과 연말 모임",
  "invite_code": "MS7K2P8A",
  "use_whenwe": true,
  "use_halfway": true,
  "use_picktogether": true,
  "start_date": null,
  "end_date": null,
  "status": "active",
  "created_at": "2026-11-28T12:00:00",
  "member_id": 1,
  "nickname": "민지",
  "is_host": true,
  "access_token": "example_host_token",
  "token_type": "bearer"
}
```

프론트엔드는 응답의 id, invite_code, member_id, access_token을 활용한다.

### Error

- 422: 요청 데이터 검증 실패

## 5. 모임 참여

### POST /meetings/join

초대 코드와 닉네임을 사용하여 기존 모임에 참여한다.

인증: 필요 없음

### Request Body

```json
{
  "invite_code": "MS7K2P8A",
  "nickname": "준호"
}
```

| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| invite_code | string | O | 8자리 초대 코드 |
| nickname | string | O | 닉네임, 1~30자 |

초대 코드의 영문 소문자는 대문자로 변환된다.

### Response — 201 Created

```json
{
  "id": 2,
  "meeting_id": 1,
  "nickname": "준호",
  "is_host": false,
  "joined_at": "2026-11-28T12:05:00",
  "access_token": "example_member_token",
  "token_type": "bearer"
}
```

### Error

- 404: 존재하지 않는 초대 코드
- 409: 동일 모임에 중복된 닉네임이 존재함
- 409: 참여할 수 없는 상태의 모임
- 422: 요청 데이터 검증 실패

## 6. 모임 정보 조회

### GET /meetings/{meeting_id}

모임의 기본 정보를 조회한다.

인증: 필요

### Response — 200 OK

```json
{
  "id": 1,
  "title": "친구들과 연말 모임",
  "invite_code": "MS7K2P8A",
  "use_whenwe": true,
  "use_halfway": true,
  "use_picktogether": true,
  "start_date": null,
  "end_date": null,
  "status": "active",
  "created_at": "2026-11-28T12:00:00"
}
```

### Error

- 401: 인증 토큰 누락 또는 유효하지 않은 토큰
- 403: 해당 모임의 참여자가 아님
- 404: 모임을 찾을 수 없음

## 7. 참여자 목록 조회

### GET /meetings/{meeting_id}/members

해당 모임의 전체 참여자 목록을 조회한다.

인증: 필요

### Response — 200 OK

```json
[
  {
    "id": 1,
    "meeting_id": 1,
    "nickname": "민지",
    "is_host": true,
    "joined_at": "2026-11-28T12:00:00"
  },
  {
    "id": 2,
    "meeting_id": 1,
    "nickname": "준호",
    "is_host": false,
    "joined_at": "2026-11-28T12:05:00"
  }
]
```

방장이 먼저 반환되며, 이후 참여자는 참여 시간과 ID 순으로 정렬된다.

### Error

- 401: 인증 실패
- 403: 해당 모임의 참여자가 아님

## 8. 내 참여자 정보 조회

### GET /meetings/{meeting_id}/members/me

현재 인증 토큰에 해당하는 참여자 정보를 조회한다.

인증: 필요

### Response — 200 OK

```json
{
  "id": 2,
  "meeting_id": 1,
  "nickname": "준호",
  "is_host": false,
  "joined_at": "2026-11-28T12:05:00"
}
```

is_host를 통해 방장 전용 UI를 구분할 수 있다.

### Error

- 401: 인증 실패
- 403: 해당 모임의 참여자가 아님

## 9. 모임 대시보드 조회

### GET /meetings/{meeting_id}/dashboard

모임 기본 정보, 참여자 목록, 현재 참여자 정보, 기능별 진행률 및 최종 확정 정보를 통합 조회한다.

인증: 필요

### Response — 200 OK

```json
{
  "meeting": {
    "id": 1,
    "title": "친구들과 연말 모임",
    "invite_code": "MS7K2P8A",
    "use_whenwe": true,
    "use_halfway": true,
    "use_picktogether": true,
    "start_date": null,
    "end_date": null,
    "status": "active",
    "created_at": "2026-11-28T12:00:00"
  },
  "current_member": {
    "id": 1,
    "meeting_id": 1,
    "nickname": "민지",
    "is_host": true,
    "joined_at": "2026-11-28T12:00:00"
  },
  "members": [
    {
      "id": 1,
      "meeting_id": 1,
      "nickname": "민지",
      "is_host": true,
      "joined_at": "2026-11-28T12:00:00"
    },
    {
      "id": 2,
      "meeting_id": 1,
      "nickname": "준호",
      "is_host": false,
      "joined_at": "2026-11-28T12:05:00"
    }
  ],
  "member_count": 2,
  "features": {
    "whenwe": {
      "enabled": true,
      "status": "in_progress",
      "submitted_count": 1,
      "total_count": 2,
      "progress_percent": 50,
      "my_submitted": true
    },
    "halfway": {
      "enabled": true,
      "status": "pending",
      "submitted_count": 0,
      "total_count": 2,
      "progress_percent": 0,
      "my_submitted": false
    },
    "picktogether": {
      "enabled": true,
      "status": "pending",
      "submitted_count": 0,
      "total_count": 2,
      "progress_percent": 0,
      "my_submitted": false
    }
  },
  "all_features_submitted": false,
  "is_confirmed": false,
  "is_host": true,
  "confirmation": null
}
```

### 기능별 상태

| 상태 | 설명 |
|---|---|
| disabled | 사용하지 않는 기능 |
| pending | 등록된 데이터가 없음 |
| in_progress | 일부 참여자가 데이터를 등록함 |
| submitted | 모든 참여자가 데이터를 등록함 |
| confirmed | 최종 약속에서 해당 기능의 결과가 확정됨 |

### 기능별 응답 필드

| 필드 | 타입 | 설명 |
|---|---|---|
| enabled | boolean | 기능 활성화 여부 |
| status | string | 기능 진행 상태 |
| submitted_count | integer | 데이터 등록 인원 |
| total_count | integer | 전체 참여 인원 |
| progress_percent | integer | 데이터 등록 진행률, 0~100 |
| my_submitted | boolean | 현재 참여자의 데이터 등록 여부 |

### 대시보드 공통 필드

| 필드 | 설명 |
|---|---|
| meeting | 모임 기본 정보 |
| current_member | 현재 참여자 정보 |
| members | 전체 참여자 목록 |
| member_count | 전체 참여자 수 |
| features | 세 가지 기능의 진행 정보 |
| all_features_submitted | 활성화된 모든 기능에 전체 참여자가 데이터를 등록했는지 여부 |
| is_confirmed | 최종 약속 확정 여부 |
| is_host | 현재 참여자의 방장 여부 |
| confirmation | 최종 확정 정보 또는 null |

### Confirmation 객체

| 필드 | 타입 |
|---|---|
| start_at | datetime 또는 null |
| end_at | datetime 또는 null |
| place_name | string 또는 null |
| place_address | string 또는 null |
| food_option_id | integer 또는 null |
| activity_option_id | integer 또는 null |
| confirmed_at | datetime |

### 주의 사항

현재 진행률은 각 기능의 데이터 등록 여부를 기준으로 계산한다.

all_features_submitted는 최종 약속 확정 가능 여부를 의미하지 않는다.

실제 추천 시간, 추천 장소, 투표 결과 및 최종 확정 API는 개별 기능과의 통합이 필요하다.

### Error

- 401: 인증 실패
- 403: 해당 모임의 참여자가 아님
- 404: 모임을 찾을 수 없음

## 10. 공통 오류 코드

| Status Code | 설명 |
|---|---|
| 200 | 조회 성공 |
| 201 | 생성 성공 |
| 401 | 인증 토큰 누락 또는 인증 실패 |
| 403 | 접근 권한 없음 |
| 404 | 요청한 리소스가 존재하지 않음 |
| 409 | 중복 또는 현재 상태와 충돌 |
| 422 | 요청 데이터 검증 실패 |
| 500 | 서버 내부 오류 |
| 503 | DB 연결 등 서비스 이용 불가 |

일반적인 HTTPException 응답 형식:

```json
{
  "detail": "오류 메시지"
}
```

422 검증 오류의 detail은 문자열이 아닌 오류 객체 배열로 반환될 수 있다.

## 11. 페이지별 API 연동

### 02. 모임 만들기 및 참여

- 모임 생성: POST /meetings
- 모임 참여: POST /meetings/join
- 응답으로 받은 모임 ID 및 access_token 저장
- 생성 성공 시 모임 생성 완료 페이지로 이동
- 참여 성공 시 우리 모임 페이지로 이동

### 03. 모임 생성 완료

- 생성 API 응답의 title, nickname, invite_code 활용
- 필요 시 GET /meetings/{meeting_id}로 모임 정보 조회
- 초대 코드 복사, 초대 링크 생성, QR 코드 생성은 프론트엔드에서 처리

초대 링크 예시:

```text
http://localhost:5173/join/MS7K2P8A
```

실제 초대 링크 경로는 프론트엔드 라우팅 설계에 맞춰 결정한다.

### 04. 우리 모임

- GET /meetings/{meeting_id}/dashboard 호출
- meeting을 사용하여 모임 이름 표시
- members를 사용하여 참여자 목록 표시
- features를 사용하여 기능별 진행 상태 및 진행률 표시
- my_submitted를 사용하여 현재 참여자의 등록 상태 표시
- is_host를 사용하여 방장 전용 UI 표시
- is_confirmed 및 confirmation을 사용하여 최종 확정 상태 표시
- 개별 기능에서 돌아오면 대시보드 API를 다시 호출하여 최신 정보 반영

## 12. 프론트엔드 연동 주의 사항

- API Base URL은 환경변수로 관리한다.
- 인증이 필요한 요청에는 Authorization 헤더를 포함한다.
- 모임별 access_token을 구분하여 관리한다.
- 토큰을 URL 또는 초대 링크에 포함하지 않는다.
- access_token을 콘솔이나 공개 로그에 출력하지 않는다.
- 날짜가 null인 경우를 처리한다.
- 비활성화된 기능은 화면에서 숨기거나 비활성화한다.
- 방장 전용 기능은 백엔드에서도 권한 검증이 필요하다.
- 예시 JSON의 ID, 초대 코드, 토큰, 날짜는 실제 응답에 따라 달라진다.
- 현재 토큰 재발급 및 복구 기능은 구현되어 있지 않다.

## 13. 추가 연동 예정

- WhenWe 날짜 범위 설정 및 추천 결과
- Halfway 장소 추천 결과
- PickTogether 음식 및 활동 투표 결과
- 최종 약속 확정 API
- 개별 기능 제출 완료 기준 통일
- 전체 기능 통합 테스트

현재 문서는 모임 생성, 참여, 인증 및 대시보드 API를 기준으로 작성되었다. 실제 구현 변경 시 Swagger 및 OpenAPI 명세와 함께 업데이트한다.

## PickTogether API

PickTogether는 모임 참여자들의 음식 및 활동 취향을 조사하고, 투표 결과를 집계하여 최다 득표 항목을 추천하는 기능이다.

### API 목록

| Method | Endpoint | Description | 인증 |
|---|---|---|---|
| GET | `/vote-options` | 투표 선택지 조회 | X |
| GET | `/meetings/{meeting_id}/votes/me` | 내 투표 조회 | O |
| PUT | `/meetings/{meeting_id}/votes` | 투표 등록 및 수정 | O |
| GET | `/meetings/{meeting_id}/votes/result` | 전체 투표 결과 및 추천 | O |

인증이 필요한 API는 다음 헤더를 포함해야 한다.

```http
Authorization: Bearer {access_token}
```

### 1. 투표 선택지 조회

**GET `/vote-options`**

활성화된 음식 및 활동 선택지를 카테고리별로 반환한다.

- 인증: 불필요
- 성공 상태 코드: 200 OK

Response Body (일부 항목 예시)

```json
{
  "food": [
    {
      "id": 1,
      "category": "food",
      "name": "이탈리안",
      "image_url": null,
      "is_active": true
    }
  ],
  "activity": [
    {
      "id": 5,
      "category": "activity",
      "name": "감성 카페",
      "image_url": null,
      "is_active": true
    }
  ]
}
```

기본 선택지는 음식 4개, 활동 4개이다.

선택지 ID는 DB에서 자동 생성되므로 프론트엔드에서 하드코딩하지 않고 API 응답의 ID를 사용한다.

### 2. 내 투표 조회

**GET `/meetings/{meeting_id}/votes/me`**

현재 인증된 참여자의 투표 정보를 반환한다.

- 인증: 필요
- 성공 상태 코드: 200 OK

Response Body

```json
{
  "meeting_id": 7,
  "member_id": 1,
  "option_ids": [2, 4, 7],
  "submitted": true
}
```

아직 투표하지 않은 경우 `option_ids`는 빈 배열, `submitted`는 false로 반환된다.

### 3. 투표 등록 및 수정

**PUT `/meetings/{meeting_id}/votes`**

현재 인증된 참여자의 투표를 등록하거나 수정한다.

- 인증: 필요
- 성공 상태 코드: 200 OK

Request Body

```json
{
  "option_ids": [2, 4, 7]
}
```

Response Body

```json
{
  "meeting_id": 7,
  "member_id": 1,
  "option_ids": [2, 4, 7],
  "submitted": true
}
```

투표 정책:

- 음식 및 활동 복수 선택 가능
- 두 카테고리를 합쳐 최소 한 개 이상 선택
- 동일한 선택지 중복 선택 불가
- 존재하지 않거나 비활성화된 선택지 선택 불가
- 기존 투표가 있다면 새로운 선택지 목록으로 전체 교체
- 다른 참여자의 투표에는 영향을 주지 않음
- 최종 확정된 모임은 투표 수정 불가

### 4. 전체 투표 결과 조회

**GET `/meetings/{meeting_id}/votes/result`**

해당 모임의 전체 투표 결과 및 최다 득표 추천 항목을 반환한다.

- 인증: 필요
- 성공 상태 코드: 200 OK

Response Body (일부 선택지 생략)

```json
{
  "meeting_id": 7,
  "member_count": 3,
  "submitted_count": 3,
  "food": [
    {
      "option_id": 2,
      "name": "한식",
      "image_url": null,
      "vote_count": 3,
      "vote_percent": 100.0
    }
  ],
  "activity": [
    {
      "option_id": 5,
      "name": "감성 카페",
      "image_url": null,
      "vote_count": 2,
      "vote_percent": 66.67
    }
  ],
  "recommendation": {
    "food": [
      {
        "option_id": 2,
        "name": "한식",
        "image_url": null,
        "vote_count": 3,
        "vote_percent": 100.0
      }
    ],
    "activity": [
      {
        "option_id": 5,
        "name": "감성 카페",
        "image_url": null,
        "vote_count": 2,
        "vote_percent": 66.67
      }
    ]
  },
  "all_submitted": true
}
```

집계 정책:

- 득표율 = 해당 항목 선택 인원 / 전체 모임 인원 × 100
- 소수점 둘째 자리까지 반올림
- 복수 선택이 가능하므로 득표율 합계가 100%를 초과할 수 있음
- 득표수가 0인 활성 선택지도 반환
- 득표수 내림차순 정렬
- 동점이면 선택지 ID 오름차순 정렬
- 음식과 활동 각각 최다 득표 항목 추천
- 공동 1위인 경우 모든 공동 1위 항목 반환
- 득표수가 모두 0이면 추천 목록은 빈 배열
- 모든 참여자가 투표하기 전에도 중간 결과 조회 가능

### 5. 오류 응답

| Status Code | 발생 조건 |
|---|---|
| 400 | 유효하지 않은 선택지 또는 PickTogether 비활성화 |
| 401 | 인증 토큰 누락 또는 유효하지 않은 토큰 |
| 403 | 해당 모임의 참여자가 아님 |
| 404 | 존재하지 않는 모임 |
| 409 | 최종 확정 또는 비활성 상태인 모임의 투표 수정 |
| 422 | 빈 배열, 중복 ID, 음수 ID 등 요청 데이터 검증 실패 |

### 6. Dashboard 연동

기존 `GET /meetings/{meeting_id}/dashboard` API의 `features.picktogether` 필드를 통해 투표 참여 현황을 확인할 수 있다.

```json
{
  "enabled": true,
  "status": "submitted",
  "submitted_count": 3,
  "total_count": 3,
  "progress_percent": 100,
  "my_submitted": true
}
```

투표 완료 여부는 해당 참여자의 투표 기록 존재 여부를 기준으로 판단한다.

### 7. 초기 데이터 등록

새로운 DB 환경에서는 마이그레이션 적용 후 다음 명령어를 실행해야 한다.

```bash
docker compose exec api python -m api.seeds.vote_options
```

Seed 스크립트는 순차적으로 반복 실행해도 기존 선택지를 중복 등록하지 않는다.