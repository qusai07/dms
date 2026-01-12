# Document Management System (DMS)

A full-stack document management system built with .NET 8, React, PostgreSQL, and MinIO.

## Features

- **Authentication**: JWT-based authentication with refresh tokens
- **File Management**: Upload, download, preview files with version history
- **Folder Hierarchy**: Nested folders using PostgreSQL ltree
- **Share Links**: Create shareable links with password protection and expiration
- **Version Control**: Track and restore previous file versions
- **Search**: Full-text search with filters
- **Dark Mode**: Light/dark theme support

## Tech Stack

- **Backend**: .NET 8 (ASP.NET Core Web API)
- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **Database**: PostgreSQL 14+ with ltree extension
- **Object Storage**: MinIO (S3-compatible)
- **Background Jobs**: Hangfire

---

## Quick Start with Docker

The easiest way to run the application:

```bash
# Clone the repository
git clone <your-repo-url>
cd dms

# Copy environment file
cp .env.example .env

# Start all services
docker-compose up -d

# Access the application
# Frontend: http://localhost
# API: http://localhost:5000
# MinIO Console: http://localhost:9001
```

---

## Local Development Setup

### Prerequisites

| Software | Windows | macOS |
|----------|---------|-------|
| .NET 8 SDK | [Download](https://dotnet.microsoft.com/download/dotnet/8.0) | `brew install dotnet` |
| Node.js 20+ | [Download](https://nodejs.org/) | `brew install node` |
| PostgreSQL 14+ | [Download](https://www.postgresql.org/download/windows/) | `brew install postgresql@14` |
| MinIO | [Download](https://min.io/download) | `brew install minio/stable/minio` |

### Step 1: Database Setup

#### Windows (PowerShell)
```powershell
# Start PostgreSQL service
net start postgresql-x64-14

# Create database and user
psql -U postgres
CREATE USER dms_user WITH PASSWORD 'dms_password';
CREATE DATABASE dms_db OWNER dms_user;
GRANT ALL PRIVILEGES ON DATABASE dms_db TO dms_user;
\q

# Run init script
psql -U dms_user -d dms_db -f backend\database\init.sql

# Run migrations
psql -U dms_user -d dms_db -f backend\database\migrations\001_create_share_links.sql
```

#### macOS
```bash
# Start PostgreSQL
brew services start postgresql@14

# Create database and user
psql -U postgres
CREATE USER dms_user WITH PASSWORD 'dms_password';
CREATE DATABASE dms_db OWNER dms_user;
GRANT ALL PRIVILEGES ON DATABASE dms_db TO dms_user;
\q

# Run init script
psql -U dms_user -d dms_db -f backend/database/init.sql

# Run migrations
psql -U dms_user -d dms_db -f backend/database/migrations/001_create_share_links.sql
```

### Step 2: MinIO Setup

#### Windows
```powershell
# Download MinIO from https://min.io/download
# Run MinIO server
minio.exe server C:\minio-data --console-address ":9001"
```

#### macOS
```bash
# Start MinIO
minio server ~/minio-data --console-address ":9001"
```

Create buckets via MinIO Console (http://localhost:9001):
- Login: minioadmin / minioadmin
- Create bucket: `dms-files`
- Create bucket: `dms-thumbnails`

### Step 3: Backend Setup

#### Windows (PowerShell)
```powershell
cd backend\DMS.API
dotnet restore
dotnet run
```

#### macOS
```bash
cd backend/DMS.API
dotnet restore
dotnet run
```

Backend runs at: http://localhost:5284

### Step 4: Frontend Setup

#### Both Windows & macOS
```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: http://localhost:5173

---

## Configuration

### Backend Configuration

Edit `backend/DMS.API/appsettings.Development.json`:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Port=5432;Database=dms_db;Username=dms_user;Password=dms_password"
  },
  "Minio": {
    "Endpoint": "localhost:9000",
    "AccessKey": "minioadmin",
    "SecretKey": "minioadmin",
    "BucketName": "dms-files"
  }
}
```

### Frontend Configuration

The frontend API URL is configured in `frontend/src/services/api.ts`.

---

## Test Users

| Email | Password | Role |
|-------|----------|------|
| admin@dms.local | Admin123! | Admin |
| user1@dms.local | User123! | User |
| user2@dms.local | User123! | User |

---

## Project Structure

```
dms/
├── backend/
│   ├── DMS.API/
│   │   ├── Controllers/      # API endpoints
│   │   ├── Services/         # Business logic
│   │   ├── Entities/         # Database models
│   │   ├── DTOs/             # Data transfer objects
│   │   └── BackgroundJobs/   # Hangfire jobs
│   └── database/
│       ├── init.sql          # Initial schema
│       └── migrations/       # Database migrations
├── frontend/
│   ├── src/
│   │   ├── components/       # React components
│   │   ├── pages/            # Page components
│   │   ├── services/         # API services
│   │   ├── contexts/         # React contexts
│   │   └── types/            # TypeScript types
│   └── public/
├── docker-compose.yml        # Docker orchestration
└── .env.example              # Environment template
```

---

## API Endpoints

### Authentication
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/register` - Register
- `POST /api/v1/auth/refresh` - Refresh token

### Files
- `GET /api/v1/files` - List files
- `POST /api/v1/files/upload` - Initiate upload
- `POST /api/v1/files/confirm` - Confirm upload
- `GET /api/v1/files/{id}` - Get file info
- `GET /api/v1/files/{id}/download` - Download file
- `GET /api/v1/files/{id}/versions` - Get version history
- `POST /api/v1/files/{id}/versions/{v}/restore` - Restore version
- `DELETE /api/v1/files/{id}` - Delete file

### Folders
- `GET /api/v1/folders` - List folders
- `POST /api/v1/folders` - Create folder
- `GET /api/v1/folders/{id}` - Get folder
- `PUT /api/v1/folders/{id}` - Update folder
- `DELETE /api/v1/folders/{id}` - Delete folder

### Share Links
- `POST /api/v1/share` - Create share link
- `GET /api/v1/share/{token}` - Access shared resource
- `GET /api/v1/share/resource/{type}/{id}` - Get links for resource
- `DELETE /api/v1/share/{id}` - Delete share link

### Search
- `GET /api/v1/search` - Search files and folders

---

## Troubleshooting

### Port Already in Use

#### Windows
```powershell
netstat -ano | findstr :5284
taskkill /PID <PID> /F
```

#### macOS
```bash
lsof -ti:5284 | xargs kill -9
```

### Database Connection Failed
- Ensure PostgreSQL is running
- Check credentials in appsettings.Development.json
- Verify database exists: `psql -U dms_user -d dms_db -c "\dt"`

### MinIO Connection Failed
- Ensure MinIO is running on port 9000
- Check if buckets exist via console (http://localhost:9001)
- Verify credentials match configuration

---

## License

Proprietary - All Rights Reserved

---

## Support

For issues or questions, please create an issue in the repository.
