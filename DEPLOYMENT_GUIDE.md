# DMS Project - Deployment & Integration Guide

## Table of Contents
1. [UI Polish Implementation](#1-ui-polish-implementation)
2. [Background Jobs Setup](#2-background-jobs-setup)
3. [Final Integration Testing](#3-final-integration-testing)
4. [Docker Deployment](#4-docker-deployment)
5. [Post-Deployment Sanity Checks](#5-post-deployment-sanity-checks)

---

## 1. UI Polish Implementation

### 1.1 Dark Mode (Already Implemented)

The dark mode is already implemented in your project. Here's how it works:

**ThemeContext.tsx** - Located at `frontend/src/contexts/ThemeContext.tsx`
- Provides `light`, `dark`, and `system` theme modes
- Persists preference in localStorage (`dms-theme`)
- Listens to system preference changes
- Applies `dark` class to `<html>` element

**Usage in Components:**
```tsx
import { useTheme, ThemeToggle } from '../contexts/ThemeContext';

// In any component
const { isDark, toggleTheme, setTheme } = useTheme();

// Or use the pre-built toggle button
<ThemeToggle />
```

**Tailwind Dark Mode Classes:**
```tsx
// Already configured in tailwind.config.js with darkMode: 'class'
<div className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
  Content
</div>
```

### 1.2 RTL Support for Arabic (Already Implemented)

**LocaleContext.tsx** - Located at `frontend/src/contexts/LocaleContext.tsx`
- Supports `en` (English/LTR) and `ar` (Arabic/RTL)
- Sets `dir` attribute on `<html>` element
- Provides translation function `t(key)`

**Usage:**
```tsx
import { useLocale, LocaleToggle } from '../contexts/LocaleContext';

const { locale, isRTL, t, setLocale } = useLocale();

// Use RTL-aware spacing
<div className="flex items-center space-x-4 rtl:space-x-reverse">
  <span>{t('nav.home')}</span>
</div>

// Use logical properties (ms = margin-start, me = margin-end)
<span className="ms-2 me-4">Text</span>
```

### 1.3 Loading States (Already Implemented)

**Available Components** in `frontend/src/components/ui/`:

```tsx
import {
  LoadingSpinner,
  LoadingOverlay,
  LoadingButton,
  Skeleton,
  SkeletonFolderGrid,
  SkeletonFileList,
  SkeletonSearchResults,
} from '../components/ui';

// Spinner with different sizes
<LoadingSpinner size="sm" />  // xs, sm, md, lg, xl
<LoadingSpinner size="lg" color="primary" />

// Full-screen overlay
<LoadingOverlay message="Uploading file..." />

// Button with loading state
<LoadingButton loading={isSubmitting} className="btn-primary">
  Save
</LoadingButton>

// Skeleton placeholders
<SkeletonFolderGrid count={6} />
<SkeletonFileList count={5} />
```

### 1.4 Error Boundaries (Already Implemented)

```tsx
import { ErrorBoundary, AsyncBoundary, withErrorBoundary } from '../components/ui';

// Wrap components
<ErrorBoundary fallback={<ErrorFallback />}>
  <MyComponent />
</ErrorBoundary>

// For async data
<AsyncBoundary loading={isLoading} error={error} onRetry={refetch}>
  <DataDisplay data={data} />
</AsyncBoundary>

// HOC pattern
const SafeComponent = withErrorBoundary(RiskyComponent);
```

### 1.5 Responsive Design Checklist

The existing components use Tailwind responsive classes. Key patterns:

```tsx
// Grid responsive columns
<div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">

// Hide/show on breakpoints
<span className="hidden sm:inline">Full text</span>
<span className="sm:hidden">Short</span>

// Responsive spacing
<div className="px-4 sm:px-6 lg:px-8">

// Mobile-first sidebar
<aside className="fixed md:relative w-64 transform -translate-x-full md:translate-x-0">
```

---

## 2. Background Jobs Setup

### 2.1 Hangfire Configuration (Already Implemented)

The backend uses Hangfire for background jobs. Configuration is in:

**Program.cs:**
```csharp
// Services registration
builder.Services.AddBackgroundWorkers(builder.Configuration);

// Middleware
app.UseBackgroundWorkers();
```

**appsettings.json:**
```json
{
  "Thumbnails": {
    "MaxWidth": 200,
    "MaxHeight": 200,
    "JpegQuality": 80
  },
  "Archival": {
    "ArchiveAfterMonths": 6,
    "BatchSize": 100
  },
  "Email": {
    "SmtpHost": "smtp.gmail.com",
    "SmtpPort": 587,
    "SmtpUsername": "your-email@gmail.com",
    "SmtpPassword": "your-app-password",
    "FromEmail": "noreply@yourdomain.com",
    "FromName": "DMS Notifications"
  }
}
```

### 2.2 Available Background Jobs

**1. Thumbnail Generation** (`ThumbnailGenerationJob.cs`)
```csharp
// Triggered after file upload
_backgroundWorkerService.EnqueueThumbnailGeneration(fileId);

// Recurring job - processes pending thumbnails hourly
// Configured in BackgroundWorkerService.ConfigureRecurringJobs()
```

**2. File Version Archival** (`FileVersionArchivalJob.cs`)
```csharp
// Runs daily at 2 AM UTC
// Archives versions older than 6 months
```

**3. Email Notifications** (`EmailNotificationJob.cs`)
```csharp
// Send share link notification
_backgroundWorkerService.EnqueueShareLinkNotification(
    recipientEmail: "user@example.com",
    recipientName: "John Doe",
    senderName: "Jane Smith",
    resourceName: "Project Documents",
    resourceType: "folder",
    shareLink: "https://dms.example.com/share/abc123",
    expiresAt: DateTime.UtcNow.AddDays(7)
);
```

### 2.3 Hangfire Dashboard

Access the Hangfire dashboard at: `http://localhost:5000/hangfire`

- View queued, processing, and completed jobs
- Monitor recurring job schedules
- Retry failed jobs manually

---

## 3. Final Integration Testing

### 3.1 Backend API Tests

Run the .NET tests:
```bash
cd backend/DMS.API.Tests
dotnet test --verbosity normal
```

### 3.2 Frontend Tests

Run React tests:
```bash
cd frontend
npm test -- --run
```

### 3.3 Manual Integration Test Checklist

#### Authentication
- [ ] Login with valid credentials → Receives JWT token
- [ ] Login with invalid credentials → Shows error message
- [ ] Token refresh works when access token expires
- [ ] Logout clears tokens and redirects to login

#### Folders
- [ ] View root folders on initial load
- [ ] Create new folder → Appears in list
- [ ] Rename folder → Name updates
- [ ] Delete folder → Removed from list (with confirmation)
- [ ] Navigate into subfolder → Breadcrumb updates
- [ ] Navigate back via breadcrumb
- [ ] Folder tree in sidebar reflects changes

#### Files
- [ ] Upload single file → Progress bar → Success toast
- [ ] Upload multiple files → All upload correctly
- [ ] Upload invalid extension → Error message
- [ ] Upload oversized file (>100MB) → Error message
- [ ] Download file → Browser downloads file
- [ ] Preview PDF/image → Modal shows content
- [ ] View file versions → List displays correctly
- [ ] Restore previous version → Creates new version

#### Search
- [ ] Search with query → Results appear
- [ ] Filter by file type → Results filter
- [ ] Filter by folder → Results filter
- [ ] Filter by date range → Results filter
- [ ] Click search result → Navigates to folder/opens preview

#### Permissions
- [ ] Open permissions dialog for folder
- [ ] Add user permission → User appears in list
- [ ] Modify permission levels → Changes save
- [ ] Remove permission → User removed from list
- [ ] Toggle inheritance → Inherited permissions update

#### UI/UX
- [ ] Toggle dark mode → UI updates
- [ ] Toggle Arabic → Layout flips RTL
- [ ] Resize browser → Responsive layout works
- [ ] Mobile sidebar toggle works

### 3.4 API Endpoint Testing with curl

```bash
# Login
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@dms.local","password":"Admin123!"}'

# Get folders (with token)
TOKEN="your-jwt-token"
curl http://localhost:5000/api/v1/folders \
  -H "Authorization: Bearer $TOKEN"

# Create folder
curl -X POST http://localhost:5000/api/v1/folders \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"New Folder","parentId":null}'

# Search
curl "http://localhost:5000/api/v1/search?q=report&type=pdf" \
  -H "Authorization: Bearer $TOKEN"

# Health check
curl http://localhost:5000/health
```

---

## 4. Docker Deployment

### 4.1 Create Dockerfile for Backend

Create `backend/Dockerfile`:
```dockerfile
# Build stage
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copy csproj and restore
COPY DMS.API/DMS.API.csproj DMS.API/
RUN dotnet restore DMS.API/DMS.API.csproj

# Copy source and build
COPY DMS.API/ DMS.API/
WORKDIR /src/DMS.API
RUN dotnet publish -c Release -o /app/publish

# Runtime stage
FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=build /app/publish .

# Set environment
ENV ASPNETCORE_URLS=http://+:5000
ENV ASPNETCORE_ENVIRONMENT=Production

EXPOSE 5000
ENTRYPOINT ["dotnet", "DMS.API.dll"]
```

### 4.2 Create Dockerfile for Frontend

Create `frontend/Dockerfile`:
```dockerfile
# Build stage
FROM node:20-alpine AS build
WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy source and build
COPY . .
RUN npm run build

# Production stage
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

Create `frontend/nginx.conf`:
```nginx
server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html;

    # SPA routing
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API proxy
    location /api {
        proxy_pass http://api:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;
}
```

### 4.3 Docker Compose

Create `docker-compose.yml` in project root:
```yaml
version: '3.8'

services:
  # PostgreSQL Database
  postgres:
    image: postgres:16-alpine
    container_name: dms-postgres
    environment:
      POSTGRES_USER: dms_user
      POSTGRES_PASSWORD: dms_password
      POSTGRES_DB: dms
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./backend/database/init.sql:/docker-entrypoint-initdb.d/init.sql
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U dms_user -d dms"]
      interval: 10s
      timeout: 5s
      retries: 5

  # MinIO Object Storage
  minio:
    image: minio/minio:latest
    container_name: dms-minio
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: minioadmin
    volumes:
      - minio_data:/data
    ports:
      - "9000:9000"
      - "9001:9001"
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:9000/minio/health/live"]
      interval: 30s
      timeout: 20s
      retries: 3

  # Backend API
  api:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: dms-api
    environment:
      - ASPNETCORE_ENVIRONMENT=Production
      - ConnectionStrings__DefaultConnection=Host=postgres;Port=5432;Database=dms;Username=dms_user;Password=dms_password
      - Jwt__SecretKey=your-production-secret-key-minimum-32-characters!
      - Minio__Endpoint=minio:9000
      - Minio__AccessKey=minioadmin
      - Minio__SecretKey=minioadmin
    ports:
      - "5000:5000"
    depends_on:
      postgres:
        condition: service_healthy
      minio:
        condition: service_healthy

  # Frontend
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: dms-frontend
    ports:
      - "80:80"
    depends_on:
      - api

volumes:
  postgres_data:
  minio_data:
```

### 4.4 Build and Deploy Commands

```bash
# Build all images
docker-compose build

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Stop and remove volumes (WARNING: deletes data)
docker-compose down -v

# Rebuild specific service
docker-compose build api
docker-compose up -d api
```

### 4.5 Production Environment Variables

Create `.env.production`:
```env
# Database
POSTGRES_USER=dms_prod_user
POSTGRES_PASSWORD=<strong-password>
POSTGRES_DB=dms_production

# JWT
JWT_SECRET_KEY=<generate-32+-char-secret>

# MinIO
MINIO_ROOT_USER=<minio-admin>
MINIO_ROOT_PASSWORD=<strong-password>

# Email (Gmail)
SMTP_USERNAME=your-app@gmail.com
SMTP_PASSWORD=<app-specific-password>
```

---

## 5. Post-Deployment Sanity Checks

### 5.1 Service Health Checks

```bash
# Check all containers are running
docker-compose ps

# API health
curl http://localhost:5000/health
# Expected: {"status":"healthy","timestamp":"..."}

# PostgreSQL
docker exec dms-postgres pg_isready -U dms_user
# Expected: accepting connections

# MinIO
curl http://localhost:9000/minio/health/live
# Expected: HTTP 200
```

### 5.2 Database Verification

```bash
# Connect to PostgreSQL
docker exec -it dms-postgres psql -U dms_user -d dms

# Check tables exist
\dt

# Verify seed data
SELECT COUNT(*) FROM users;
SELECT COUNT(*) FROM folders;

# Check extensions
SELECT * FROM pg_extension;
# Should show: uuid-ossp, ltree, pgcrypto, pg_trgm
```

### 5.3 MinIO Verification

1. Access MinIO Console: http://localhost:9001
2. Login with minioadmin/minioadmin
3. Verify `dms-files` bucket exists
4. Upload a test file via API and verify it appears

### 5.4 Frontend Verification

1. Open http://localhost in browser
2. Login with seed user: `admin@dms.local` / `Admin123!`
3. Verify folder view loads
4. Test dark mode toggle
5. Test language switch to Arabic (RTL)
6. Upload a test file

### 5.5 Hangfire Dashboard

1. Access http://localhost:5000/hangfire
2. Verify recurring jobs are scheduled:
   - `file-version-archival` - Daily at 2 AM
   - `pending-thumbnails` - Every hour
3. Check no failed jobs in queue

### 5.6 Performance Checks

```bash
# API response time
time curl http://localhost:5000/api/v1/folders -H "Authorization: Bearer $TOKEN"

# Database query performance
docker exec dms-postgres psql -U dms_user -d dms -c "EXPLAIN ANALYZE SELECT * FROM folders WHERE parent_id IS NULL;"
```

### 5.7 Security Checklist

- [ ] JWT secret is 32+ characters and stored securely
- [ ] Database password is strong and not default
- [ ] MinIO credentials are changed from default
- [ ] HTTPS is configured for production
- [ ] CORS is restricted to allowed origins
- [ ] API rate limiting is enabled
- [ ] File upload size limits are enforced
- [ ] SQL injection protection via parameterized queries
- [ ] XSS protection via React's auto-escaping

### 5.8 Monitoring Setup (Optional)

Add to docker-compose.yml for production monitoring:

```yaml
  # Prometheus
  prometheus:
    image: prom/prometheus
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml
    ports:
      - "9090:9090"

  # Grafana
  grafana:
    image: grafana/grafana
    ports:
      - "3000:3000"
    depends_on:
      - prometheus
```

---

## Quick Reference Commands

```bash
# Development
cd frontend && npm run dev          # Start frontend dev server
cd backend/DMS.API && dotnet run    # Start backend dev server

# Testing
cd frontend && npm test -- --run    # Run frontend tests
cd backend && dotnet test           # Run backend tests

# Docker
docker-compose up -d                # Start all services
docker-compose logs -f api          # Follow API logs
docker-compose down                 # Stop services
docker-compose build --no-cache     # Rebuild without cache

# Database
docker exec -it dms-postgres psql -U dms_user -d dms

# MinIO Console
open http://localhost:9001
```

---

## Troubleshooting

### Common Issues

1. **API can't connect to PostgreSQL**
   - Check container names in connection string
   - Verify postgres container is healthy
   - Check firewall/network settings

2. **File upload fails**
   - Verify MinIO is running and accessible
   - Check bucket exists
   - Verify presigned URL expiry time

3. **JWT token invalid**
   - Ensure secret key matches between services
   - Check token expiry time
   - Verify issuer/audience settings

4. **Dark mode not persisting**
   - Check localStorage is not blocked
   - Verify ThemeProvider wraps App component

5. **RTL layout not working**
   - Check LocaleProvider is in component tree
   - Verify Tailwind RTL classes are used (`rtl:space-x-reverse`)
