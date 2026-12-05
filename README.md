# MeetSync

> 우리의 약속, 더 쉽고 완벽하게.

MeetSync는 여러 사람의 일정, 출발지, 취향을 종합하여 최적의 만남을 계획할 수 있도록 도와주는 약속 조율 웹 서비스입니다.

복잡한 일정 조율과 장소 선정 과정을 하나의 서비스에서 해결하고, 모든 참여자가 함께 만족할 수 있는 약속을 만드는 것을 목표로 합니다.

## 1. 주요 기능

### Meeting — 모임 생성 및 참여
- 모임 이름과 참여자 닉네임 설정
- 필요한 약속 조율 기능 선택
- 초대 코드, 링크 및 QR 코드를 통한 모임 참여
- 방장과 일반 참여자의 권한 구분
- 브라우저 저장소를 활용한 기존 참여자 재접속

### WhenWe — 우리의 시간이 만나는 순간
- 참여자별 가능한 날짜 및 시간 선택
- 전체 참여자의 일정 실시간에 가까운 주기적 집계
- 히트맵을 활용한 일정 시각화
- 가장 많은 참여자가 참석할 수 있는 시간 추천

### Halfway — 우리의 거리가 가까워지는 순간
- 카카오 장소 검색 API를 활용한 출발지 등록
- 대중교통 이동 시간을 기반으로 한 만남 장소 추천
- 평균 이동 시간, 최대 이동 시간, 이동 시간 편차를 고려한 공정성 평가
- 네이버 지도 API를 활용한 출발지 및 추천 장소 시각화
- Gemini API를 활용한 장소별 추천 이유 생성
- 추천 결과 저장 및 참여자 간 공유

### PickTogether — 우리의 취향이 만나는 순간
- 음식 및 활동 취향 다중 선택
- 참여자별 투표 결과 집계
- 득표수 및 득표율 시각화
- 선호도가 높은 음식과 활동 추천

### Dashboard — 우리의 약속 한눈에 보기
- 모임 참여자 및 기능별 제출 현황 확인
- 일정, 장소, 취향 추천 결과 통합 표시
- 방장 전용 최종 약속 확정
- 확정 결과의 참여자 간 공유
- 약속 확정 이후 데이터 수정 제한

## 2. Tech Stack

| Category | Stack |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Python 3.11, FastAPI, SQLAlchemy 2.0, Pydantic |
| Database | MySQL 8.0 |
| Migration | Alembic |
| Map & Location | Naver Maps API, Kakao Local API |
| Transportation | Kakao 대중교통 길찾기 API |
| AI | Google Gemini API |
| Authentication | Bearer Token, SHA-256 |
| Development | Docker, Docker Compose, Poetry, npm |
| API Documentation | Swagger UI, OpenAPI |
| Collaboration | Git, GitHub |

## 3. System Architecture

React 기반 프론트엔드와 FastAPI 기반 백엔드를 분리하여 REST API 방식으로 통신합니다.

백엔드는 SQLAlchemy를 통해 MySQL 데이터베이스에 비동기적으로 접근하며, 외부 지도 및 AI API와 연동하여 약속 추천 기능을 제공합니다.

- Router: API 요청 및 응답 처리
- Schema: Pydantic 기반 데이터 검증
- Service: 비즈니스 로직 및 외부 API 연동
- CRUD: 데이터베이스 조회 및 저장
- Model: SQLAlchemy 기반 데이터베이스 모델 정의

## 4. Halfway 추천 알고리즘

참여자들의 출발지를 기반으로 후보 장소를 탐색하고, 각 후보 장소까지의 대중교통 이동 시간을 계산합니다.

다음 세 가지 요소를 종합하여 후보 장소의 공정성 점수를 산출합니다.

| 평가 요소 | 가중치 |
|---|---:|
| 평균 이동 시간 | 40% |
| 최대 이동 시간 | 40% |
| 최대·최소 이동 시간 차이 | 20% |

공정성 점수 = 평균 이동 시간 × 0.4 + 최대 이동 시간 × 0.4 + 이동 시간 차이 × 0.2

점수가 낮을수록 참여자들의 이동 부담이 적고 균형 잡힌 장소로 평가합니다.

상위 후보 장소를 추천하고, Gemini API를 활용하여 각 장소의 추천 이유를 제공합니다.

## 5. Project Structure

```
MeetSync/
├── api/
│   ├── cruds/
│   ├── dependencies/
│   ├── models/
│   ├── routers/
│   ├── schemas/
│   ├── services/
│   ├── seeds/
│   ├── utils/
│   ├── config.py
│   ├── db.py
│   └── main.py
├── alembic/
│   └── versions/
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.ts
├── docs/
│   ├── api.md
│   └── erd.md
├── .env.example
├── alembic.ini
├── docker-compose.yaml
├── Dockerfile
├── pyproject.toml
├── poetry.lock
└── README.md
```

## 6. Getting Started

### 6-1. Prerequisites

- Git
- Docker Desktop
- Node.js 22.12 이상 권장
- npm

### 6-2. Clone Repository

```bash
git clone https://github.com/kkapoo2/MeetSync.git
cd MeetSync
git checkout develop
```

### 6-3. Environment Setup

`.env.example` 파일을 복사하여 `.env` 파일을 생성합니다.

```bash
cp .env.example .env
```

MySQL 연결 정보와 외부 API 사용에 필요한 환경변수를 설정합니다.

| Environment Variable | Description |
|---|---|
| MYSQL_ROOT_PASSWORD | MySQL 관리자 비밀번호 |
| MYSQL_DATABASE | MySQL 데이터베이스 이름 |
| MYSQL_USER | MySQL 사용자 이름 |
| MYSQL_PASSWORD | MySQL 사용자 비밀번호 |
| DB_HOST | 데이터베이스 호스트 |
| DB_PORT | 데이터베이스 포트 |
| DB_NAME | 데이터베이스 이름 |
| DB_USER | 데이터베이스 사용자 |
| DB_PASSWORD | 데이터베이스 비밀번호 |
| KAKAO_REST_API_KEY | 카카오 REST API 키 |
| LLM_API_KEY | Gemini API 키 |
| VITE_NAVER_MAP_CLIENT_ID | 네이버 지도 Client ID |
| VITE_NAVER_MAP_STYLE_ID | 네이버 지도 스타일 ID |
| VITE_API_BASE_URL | 백엔드 API 주소 |
| CORS_ORIGINS | 허용할 프론트엔드 주소 |

실제 API 키와 비밀번호가 포함된 `.env` 파일은 Git에 업로드하지 않습니다.

### 6-4. Run Backend

```bash
docker compose up -d --build
```

데이터베이스 Migration을 확인합니다.

```bash
docker compose exec api alembic upgrade head
```

기본 음식 및 활동 투표 선택지를 등록합니다.

```bash
docker compose exec api python -m api.seeds.vote_options
```

### 6-5. Run Frontend

새로운 터미널에서 실행합니다.

```bash
cd frontend
npm ci
npm run dev
```

### 6-6. Service URLs

| Service | URL |
|---|---|
| MeetSync Web | http://localhost:5173 |
| FastAPI Server | http://localhost:8000 |
| Swagger UI | http://localhost:8000/docs |
| Health Check | http://localhost:8000/health |
| Database Health Check | http://localhost:8000/health/db |

### 6-7. Stop Service

프론트엔드 실행 터미널에서 Ctrl+C를 입력합니다.

프로젝트 최상위 폴더에서 다음 명령어를 실행합니다.

```bash
docker compose down
```

## 7. Database & API Documentation

- [ERD 및 데이터베이스 설계](docs/erd.md)
- [API 명세서](docs/api.md)
- [Swagger UI](http://localhost:8000/docs)
- [OpenAPI JSON](http://localhost:8000/openapi.json)

## 8. Security & Data Integrity

- Bearer Token 기반 참여자 인증
- 인증 토큰의 SHA-256 해시 저장
- 방장 및 일반 참여자의 접근 권한 구분
- Pydantic 기반 요청 데이터 유효성 검증
- 외래 키 및 Unique Constraint를 활용한 데이터 무결성 관리
- 트랜잭션 및 행 잠금을 활용한 동시 수정 제어
- 최종 약속 확정 이후 데이터 수정 제한
- 환경변수를 활용한 API 키 및 비밀번호 관리

## 9. Development

MeetSync는 파이썬 웹프로그래밍 교과목의 팀 프로젝트로 개발되었습니다.

FastAPI 기반 REST API 설계, 비동기 데이터베이스 처리, CRUD 구현, 외부 API 연동 및 React 프론트엔드 개발을 통해 실제 사용 가능한 웹 서비스를 구현하는 것을 목표로 합니다.

---

**MeetSync — 우리의 약속, 더 쉽고 완벽하게.**