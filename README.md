# MeetSync

우리의 약속, 더 쉽고 완벽하게.

## 주요 기능

- **WhenWe** — 모두가 만날 수 있는 최적의 시간 찾기
- **Halfway** — 참여자들의 이동 부담을 고려한 장소 추천
- **PickTogether** — 음식 및 활동 취향 투표

## Tech Stack

| Category | Stack |
|---|---|
| Frontend | React, Vite, CSS, JavaScript |
| Backend | Python, FastAPI, SQLAlchemy 2.0, Pydantic |
| Database | MySQL 8.0, Alembic |
| Map & AI | Kakao Maps API, LLM API |
| Development | GitHub, Docker, Swagger |
| Deployment | Vercel, Render |

## Getting Started

### 1. Prerequisites

- Git
- Docker Desktop
- Visual Studio Code (권장)

### 2. Environment Setup

`.env.example`을 복사하여 `.env` 파일을 생성하고 필요한 환경변수를 입력합니다.

```powershell
Copy-Item .env.example .env
```

### 3. Run Docker

```bash
docker compose up --build -d
```

### 4. API Documentation

- Swagger UI: http://localhost:8000/docs
- Health Check: http://localhost:8000/health

### 5. Stop Docker

```bash
docker compose down
```

## Project Status

- [x] 프로젝트 초기 구조 구성
- [x] Docker 개발 환경 구축
- [x] FastAPI 실행 환경 구축
- [ ] SQLAlchemy 데이터베이스 연결
- [ ] ERD 설계 및 Alembic 설정
- [ ] Backend 개발
- [ ] Frontend 개발
- [ ] 외부 API 연동
- [ ] 테스트 및 배포