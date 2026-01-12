# Claude Code Developer Guide
## Building DMS with Explore → Plan → Develop Methodology

**Target:** 4-Day Development Sprint  
**Team:** 1 Developer + 1 Lead  
**Tool:** Claude Code (AI-Assisted Development)  

---

## 1. Introduction to Claude Code Workflow

### 1.1 Explore → Plan → Develop Philosophy

**EXPLORE** (Understanding Requirements)
- Read all documentation thoroughly
- Understand the data model
- Identify technical challenges
- Ask clarifying questions

**PLAN** (Break Down into Tasks)
- Create detailed task list
- Identify dependencies
- Estimate complexity
- Plan testing strategy

**DEVELOP** (Implementation)
- Use Claude Code for rapid scaffolding
- Implement core features
- Test incrementally
- Refactor as needed

### 1.2 How to Use Claude Code Effectively

**Best Practices:**
1. **Start Small:** Begin with data models, then build upward
2. **Context is Key:** Provide Claude with schema, requirements
3. **Iterative Development:** Build → Test → Refine
4. **Ask for Explanations:** Understand generated code
5. **Review Everything:** AI assists, but you validate

**Example Prompts:**
\`\`\`
"Create a FastAPI endpoint for creating folders with ltree path generation"

"Write a PostgreSQL function to update folder counts when files are added"

"Generate React component for file upload with drag & drop using react-dropzone"

"Create a hook for fetching folder tree with infinite scroll"
\`\`\`

---

## 2. Project Setup (30 minutes)

### 2.1 Initialize Project Structure

\`\`\`bash
# Backend
mkdir -p dms-backend/{app,tests,migrations,scripts}
cd dms-backend
python -m venv venv
source venv/bin/activate
pip install fastapi uvicorn sqlalchemy psycopg2-binary alembic

# Frontend
npx create-vite@latest dms-frontend --template react-ts
cd dms-frontend
npm install
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
\`\`\`

### 2.2 Docker Compose Setup

Prompt Claude Code:
\`\`\`
"Create a docker-compose.yml with PostgreSQL 16, MinIO, FastAPI backend, and React frontend with hot reload. Include ltree extension init script."
\`\`\`

---

## 3. Day-by-Day Development Plan

## Day 1: Foundation (Database + Auth)

### Morning (4 hours)
1. **Database Setup**
   - Run schema creation script
   - Test ltree functionality
   - Verify triggers work
   - Seed test data
   
   **Claude Code Prompt:**
   \`\`\`
   "Create a database initialization script that:
   1. Enables ltree, uuid-ossp, pgcrypto extensions
   2. Creates all tables from the schema
   3. Sets up triggers for folder counts and paths
   4. Seeds 3 test users (admin, manager, user)
   5. Creates sample folder hierarchy (3 levels deep)
   \`\`\`

2. **Authentication System**
   - JWT implementation
   - Password hashing (bcrypt)
   - Login/logout endpoints
   
   **Claude Code Prompt:**
   \`\`\`
   "Implement JWT authentication in FastAPI with:
   - User model with SQLAlchemy
   - Password hashing using passlib
   - Login endpoint returning access + refresh tokens
   - Protected route decorator
   - Token refresh endpoint
   \`\`\`

### Afternoon (4 hours)
3. **Folder CRUD API**
   - Create, Read, Update, Delete folders
   - Ltree path generation
   - Breadcrumb endpoint
   
   **Claude Code Prompt:**
   \`\`\`
   "Create FastAPI CRUD endpoints for folders with:
   - POST /folders - create with parent_id, auto-generate ltree path
   - GET /folders?parent_id=X - list children with cached counts
   - GET /folders/{id} - get details
   - GET /folders/{id}/breadcrumb - return path to root
   - PATCH /folders/{id} - update name, color, metadata
   - DELETE /folders/{id} - cascade delete
   Include Pydantic models for request/response validation
   \`\`\`

### Evening (2 hours)
4. **Frontend Auth Setup**
   - Login page
   - JWT storage
   - Protected routes
   
   **Claude Code Prompt:**
   \`\`\`
   "Create React authentication system with:
   - Login page component with form validation
   - AuthContext for managing JWT tokens
   - API client with axios interceptors for auth headers
   - Protected Route component
   - Redirect logic for unauthenticated users
   Use TypeScript and Tailwind CSS
   \`\`\`

---

## Day 2: Core Features (Files + Upload)

### Morning (4 hours)
1. **MinIO Integration**
   - Presigned URL generation
   - File upload endpoint
   - File download endpoint
   
   **Claude Code Prompt:**
   \`\`\`
   "Implement MinIO file storage in FastAPI:
   - Initialize MinIO client
   - POST /files/upload-url endpoint:
     * Generate presigned URL for direct upload
     * Create file record in DB with pending status
     * Return upload URL, file_id, object_key
   - GET /files/{id}/download endpoint:
     * Generate presigned download URL
     * Return URL with expiration
   - Include error handling and validation
   \`\`\`

2. **File CRUD API**
   - Create file records
   - List files with pagination
   - Update file metadata
   
   **Claude Code Prompt:**
   \`\`\`
   "Create FastAPI file management endpoints:
   - POST /files - create file record after upload completes
   - GET /files?folder_id=X&page=1 - list with pagination
   - GET /files/{id} - get details with owner info
   - PATCH /files/{id} - update name, metadata, tags
   - DELETE /files/{id} - delete from DB and MinIO
   Include folder_path copying trigger integration
   \`\`\`

### Afternoon (4 hours)
3. **File Upload UI**
   - Drag & drop component
   - Multi-file upload
   - Progress tracking
   
   **Claude Code Prompt:**
   \`\`\`
   "Create React file upload component with:
   - react-dropzone for drag & drop
   - Multi-file selection
   - File type validation (PDF, DOCX, images, videos)
   - Size validation (max 100MB)
   - Upload progress bars using axios progress events
   - Direct upload to MinIO presigned URL
   - Success/error notifications
   Style with Tailwind CSS
   \`\`\`

4. **Folder Navigation UI**
   - Folder tree sidebar
   - Breadcrumb navigation
   - Grid/list view toggle
   
   **Claude Code Prompt:**
   \`\`\`
   "Create React folder navigation system:
   - FolderTree component (sidebar) showing hierarchy
   - Breadcrumb component with clickable path
   - FolderView component with grid/list toggle
   - Display folder count, file count, size
   - Folder color customization
   - Context menu (right-click) for actions
   Use React Query for data fetching
   \`\`\`

### Evening (2 hours)
5. **Testing & Bug Fixes**
   - Test file upload flow
   - Test folder navigation
   - Fix issues

---

## Day 3: Advanced Features (Search + Permissions)

### Morning (4 hours)
1. **Full-Text Search**
   - Search API endpoint
   - Multi-field search
   - Filters implementation
   
   **Claude Code Prompt:**
   \`\`\`
   "Implement PostgreSQL full-text search in FastAPI:
   - GET /search endpoint with query parameters:
     * q: search query (required)
     * type: file type filter
     * folder_id: limit to folder tree
     * date_from, date_to: date range
     * page, per_page: pagination
   - Use tsvector search with ranking
   - Support AND, OR, NOT operators
   - Return results with relevance scores and snippets
   - Include breadcrumb path for each result
   \`\`\`

2. **Permission System**
   - Check permission function
   - Permission CRUD API
   - Permission inheritance
   
   **Claude Code Prompt:**
   \`\`\`
   "Implement RBAC permission system in FastAPI:
   - Function to check if user has permission on resource
   - Handle inheritance from parent folders
   - POST /permissions - grant permission to user/group
   - GET /permissions/{type}/{id} - list permissions for resource
   - DELETE /permissions/{id} - revoke permission
   - Decorator to protect endpoints: @require_permission('read')
   Include caching for performance
   \`\`\`

### Afternoon (4 hours)
3. **Search UI**
   - Global search bar
   - Search results page
   - Filters panel
   
   **Claude Code Prompt:**
   \`\`\`
   "Create React search interface:
   - GlobalSearch component (header search bar)
     * Debounced input (300ms)
     * Autocomplete suggestions
     * Recent searches
   - SearchResults page:
     * Display results with relevance score
     * Highlight matching terms
     * Show breadcrumb path
     * Quick preview on hover
   - FiltersPanel component:
     * File type multi-select
     * Date range picker
     * Owner filter
     * Apply/reset buttons
   \`\`\`

4. **Permission Management UI**
   - Permission dialog
   - User/group selector
   - Permission checkboxes
   
   **Claude Code Prompt:**
   \`\`\`
   "Create React permission management:
   - PermissionsDialog modal component:
     * Show current permissions list
     * User/group search with autocomplete
     * Permission level checkboxes (read, write, delete, share, admin)
     * Inheritance toggle
     * Grant/revoke actions
   - Display permissions on folder/file details
   - Show inherited vs. explicit permissions
   Use shadcn/ui dialog component
   \`\`\`

### Evening (2 hours)
5. **File Preview**
   - PDF preview with PDF.js
   - Image preview
   - Video player
   
   **Claude Code Prompt:**
   \`\`\`
   "Create React file preview modal:
   - Use react-pdf for PDF rendering
   - Native <img> for images
   - react-player for videos
   - Fallback: 'Download to preview' message
   - Navigation controls (page, zoom)
   - Sidebar with file details and comments
   \`\`\`

---

## Day 4: Polish + Deployment

### Morning (3 hours)
1. **File Versioning**
   - Version upload endpoint
   - Version history API
   - Restore version
   
   **Claude Code Prompt:**
   \`\`\`
   "Implement file versioning in FastAPI:
   - POST /files/{id}/versions - upload new version
   - GET /files/{id}/versions - list all versions
   - POST /files/{id}/versions/{version}/restore - restore old version
   - Background job to archive versions older than 6 months
   Include version metadata (created_by, change_note)
   \`\`\`

2. **Share Links**
   - Create share link
   - Access shared resource
   - Password protection
   
   **Claude Code Prompt:**
   \`\`\`
   "Implement share links in FastAPI:
   - POST /share - create share link with:
     * Optional expiration date
     * Optional password protection
     * Access level (view only)
   - GET /share/{token} - access shared resource:
     * Check expiration
     * Verify password if protected
     * Increment access count
     * Return resource with temporary access
   - DELETE /share/{id} - revoke share link
   \`\`\`

### Mid-Morning (2 hours)
3. **UI Polish**
   - Dark theme implementation
   - RTL support for Arabic
   - Loading states
   - Error boundaries
   
   **Claude Code Prompt:**
   \`\`\`
   "Add theme support to React app:
   - ThemeProvider with light/dark modes
   - Update Tailwind config for dark mode classes
   - Theme toggle component in header
   - Persist theme preference in localStorage
   - Add RTL support for Arabic:
     * Detect language and flip layout
     * Use 'dir' attribute on html element
     * Test with Arabic sample text
   \`\`\`

### Afternoon (3 hours)
4. **Background Jobs**
   - Thumbnail generation
   - Version archival
   - Email notifications
   
   **Claude Code Prompt:**
   \`\`\`
   "Implement background workers with APScheduler:
   - Thumbnail generation job:
     * On file upload, generate thumbnail
     * Use Sharp.js for images, pdf-thumbnail for PDFs
     * Store in MinIO thumbnails bucket
   - Version archival job (daily):
     * Find versions older than 6 months
     * Set archived=true
   - Email notification function:
     * Use Gmail SMTP
     * Template for share notifications
   \`\`\`

5. **Testing & Documentation**
   - Integration testing
   - API documentation (Swagger)
   - Deployment guide

### Evening (2 hours)
6. **Deployment**
   - Docker build
   - Docker Compose up
   - Database migrations
   - Smoke testing
   
   **Commands:**
   \`\`\`bash
   # Build
   docker-compose build
   
   # Run migrations
   docker-compose run backend alembic upgrade head
   
   # Start services
   docker-compose up -d
   
   # Check logs
   docker-compose logs -f
   
   # Smoke test
   curl http://localhost:8000/api/v1/health
   \`\`\`

---

## 4. Tips for Success

### 4.1 Prompt Engineering Tips

**Good Prompt:**
\`\`\`
"Create a PostgreSQL trigger that automatically updates the folder_count 
field in the folders table whenever a child folder is added or removed. 
The trigger should:
1. Update the direct parent's folder_count
2. Handle both INSERT and DELETE operations
3. Include error handling
4. Add appropriate comments"
\`\`\`

**Bad Prompt:**
\`\`\`
"Make a trigger for folders"
\`\`\`

### 4.2 Common Pitfalls to Avoid

1. **Don't skip planning:** Always understand before building
2. **Don't ignore errors:** Address issues immediately
3. **Don't copy-paste blindly:** Understand generated code
4. **Don't over-engineer:** Build MVP first, optimize later
5. **Don't skip testing:** Test each feature as you build

### 4.3 When to Ask Claude Code for Help

✅ **Use Claude Code for:**
- Boilerplate code generation
- Data model creation
- API endpoint scaffolding
- UI component structure
- SQL query optimization
- Error handling patterns

❌ **Don't rely on Claude for:**
- Business logic decisions
- Security architecture decisions
- Database schema design (use provided schema)
- Production deployment strategies
- Performance optimization (without profiling first)

---

## 5. Debugging Checklist

When something doesn't work:

1. **Check the logs:**
   \`\`\`bash
   docker-compose logs backend
   docker-compose logs postgres
   \`\`\`

2. **Verify database state:**
   \`\`\`bash
   docker-compose exec postgres psql -U dms_user -d dms
   SELECT * FROM folders LIMIT 5;
   \`\`\`

3. **Test API directly:**
   \`\`\`bash
   curl -X POST http://localhost:8000/api/v1/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"admin@example.com","password":"admin123"}'
   \`\`\`

4. **Check network:**
   \`\`\`bash
   docker-compose ps
   docker network inspect dms_default
   \`\`\`

5. **Review recent changes:** Use git to see what changed

---

## 6. Final Checklist

Before considering MVP complete:

- [ ] Users can log in and log out
- [ ] Folders can be created up to 10 levels deep
- [ ] Files can be uploaded via drag & drop
- [ ] Files can be previewed (PDF, images)
- [ ] Search works across all folders
- [ ] Permissions can be assigned and work correctly
- [ ] Share links can be created and accessed
- [ ] Dark theme works
- [ ] Arabic/RTL layout works
- [ ] All API endpoints return proper errors
- [ ] Database triggers work (folder counts update)
- [ ] Docker Compose runs without errors

---

## 7. Resources

**Documentation:**
- FastAPI: https://fastapi.tiangolo.com/
- PostgreSQL ltree: https://www.postgresql.org/docs/current/ltree.html
- React Query: https://tanstack.com/query/latest
- Tailwind CSS: https://tailwindcss.com/

**Example Repositories:**
- FastAPI + PostgreSQL: https://github.com/tiangolo/full-stack-fastapi-postgresql
- React + TypeScript: https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts

---

**Remember:** Claude Code is your assistant, not a replacement for thinking.
Always review, understand, and test generated code!

*Good luck with your 4-day sprint! 🚀*
