# AppForge AI - Deployment Guide

## Overview
AppForge AI is a cloud-based SaaS platform that builds, diagnoses, tests, and prepares Android applications for store submission.

## Architecture

```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│  Frontend   │      │  Backend    │      │   Worker    │
│  (Next.js)  │─────▶│  (FastAPI)  │─────▶│  (Gradle)   │
│  Port 3000  │      │  Port 8000  │      │  (Isolated) │
└─────────────┘      └─────────────┘      └─────────────┘
        │                   │                   │
        ▼                   ▼                   ▼
   Cloudflare        PostgreSQL           Android SDK
   Pages             + Redis              + Gradle
                      + Redis Queue
```

## Quick Start (Docker)

### 1. Clone the repository
```bash
git clone https://github.com/hafsutaimoor-cell/App-Forge-Ai.git
cd App-Forge-Ai
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env with your values (SECRET_KEY, APPFORGE_ENCRYPTION_KEY, etc.)
```

### 3. Generate encryption key
```bash
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
# Copy the output to APPFORGE_ENCRYPTION_KEY in .env
```

### 4. Start all services
```bash
docker-compose up -d
```

### 5. Access the application
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Health: http://localhost:8000/api/health

## Manual Deployment (without Docker)

### Backend
```bash
cd backend
pip install -r requirements.txt
export DATABASE_URL=postgresql://user:pass@localhost:5432/appforge
export REDIS_URL=redis://localhost:6379/0
export SECRET_KEY=your-secret-key
export APPFORGE_ENCRYPTION_KEY=your-fernet-key
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### Frontend
```bash
cd appforge
npm install
npm run build
npm start
```

## Production Checklist

### Security
- [ ] Change `SECRET_KEY` in `.env`
- [ ] Change `APPFORGE_ENCRYPTION_KEY` in `.env`
- [ ] Set `ALLOWED_ORIGINS` to your domain only
- [ ] Use HTTPS in production
- [ ] Set `DEBUG=false`

### Infrastructure
- [ ] PostgreSQL database running
- [ ] Redis running (for job queue and rate limiting)
- [ ] Android SDK installed on build worker
- [ ] Java JDK 17 installed
- [ ] Storage configured (local or S3/R2)

### Scaling
- [ ] Run multiple backend workers for concurrent builds
- [ ] Use Redis BullMQ for distributed job queue
- [ ] Use S3/Cloudflare R2 for artifact storage
- [ ] Add load balancer in front of backend

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `SECRET_KEY` | JWT signing key | Required |
| `APPFORGE_ENCRYPTION_KEY` | Fernet key for API key encryption | Required |
| `ALLOWED_ORIGINS` | CORS allowed origins | `http://localhost:3000` |
| `DATABASE_URL` | PostgreSQL connection string | `sqlite:///./appforge.db` |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379/0` |
| `ANDROID_HOME` | Android SDK path | `/opt/android-sdk` |
| `JAVA_HOME` | Java JDK path | `/usr/lib/jvm/java-17` |
| `BUILD_TIMEOUT` | Build timeout in seconds | `1800` (30 min) |
| `STORAGE_TYPE` | `local` or `s3` | `local` |
| `S3_BUCKET_NAME` | S3 bucket name | `appforge-builds` |
| `NEXT_PUBLIC_API_URL` | Frontend API URL | `http://localhost:8000` |

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login and get JWT token
- `GET /api/auth/me` - Get current user (requires auth)

### Projects
- `GET /api/projects` - List user's projects
- `POST /api/projects` - Create new project (upload ZIP)
- `GET /api/projects/{id}` - Get project details

### Builds
- `GET /api/builds` - List user's builds
- `POST /api/builds` - Create new build
- `GET /api/builds/{id}` - Get build status
- `POST /api/builds/{id}/diagnose` - AI diagnostics

### AI Connection
- `GET /api/ai/providers` - List supported AI providers
- `POST /api/ai/connect` - Connect AI provider (encrypted)
- `POST /api/ai/test` - Test AI connection
- `GET /api/ai/status` - Get AI connection status

### AI Auto-Fix
- `POST /api/ai-fix/{build_id}/analyze` - Analyze build error
- `POST /api/ai-fix/{build_id}/apply` - Apply patches
- `POST /api/ai-fix/{build_id}/rollback` - Rollback patches
- `POST /api/ai-fix/{build_id}/rebuild` - Rebuild after fix

### QA Testing
- `POST /api/qa/{build_id}/run` - Run QA tests
- `GET /api/qa` - List QA reports
- `GET /api/qa/{id}` - Get QA report details

### Downloads
- `GET /api/downloads` - List downloadable builds
- `GET /api/downloads/{id}/file` - Download APK/AAB

## Security Features

- **Password Hashing**: bcrypt with salt
- **API Key Encryption**: Fernet (AES) encryption at rest
- **JWT Authentication**: HS256 tokens with 30-minute expiry
- **Rate Limiting**: 100 requests per minute per IP
- **CORS**: Configurable allowed origins
- **ZIP Validation**: Path traversal protection on upload
- **User Isolation**: All data scoped to authenticated user

## Support

For issues and feature requests, visit:
https://github.com/hafsutaimoor-cell/App-Forge-Ai/issues
