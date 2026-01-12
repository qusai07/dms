# 4-Day Development Sprint
## Detailed Task Breakdown with Time Estimates

**Team:** 1 Developer + 1 Lead  
**Total Hours:** ~40 hours (10 hours/day)  
**Methodology:** Explore → Plan → Develop  

---

## Pre-Sprint Preparation (Lead - 2 hours before Day 1)

- [ ] Review all documentation
- [ ] Set up development environment
- [ ] Create project repositories (GitHub)
- [ ] Prepare Docker environment
- [ ] Brief developer on requirements

---

## DAY 1: Foundation (Database + Authentication)

**Goal:** Working authentication system + folder CRUD

### Morning Session (9:00 AM - 1:00 PM) - 4 hours

#### Task 1.1: Database Setup (1 hour)
**Owner:** Developer  
**Priority:** Critical  

**Subtasks:**
- [ ] Create `init.sql` with complete schema
- [ ] Enable extensions (ltree, uuid-ossp, pgcrypto, pg_trgm)
- [ ] Create all tables from schema document
- [ ] Set up triggers (folder path, folder counts, file path)
- [ ] Test triggers with manual INSERT statements
- [ ] Create seed data script (3 users, sample folders)

**Deliverable:** Working PostgreSQL database with test data  
**Validation:** Can query folders with ltree, triggers update counts  

---

#### Task 1.2: FastAPI Project Setup (30 min)
**Owner:** Developer  
**Priority:** Critical  

**Subtasks:**
- [ ] Initialize FastAPI project structure
- [ ] Install dependencies (fastapi, uvicorn, sqlalchemy, psycopg2, python-jose)
- [ ] Create `.env` file with configuration
- [ ] Set up database connection (SQLAlchemy)
- [ ] Create base models (User, Folder, File)
- [ ] Test database connectivity

**Deliverable:** FastAPI app connects to database  
**Validation:** Can run `uvicorn main:app` successfully  

---

#### Task 1.3: Authentication System (2 hours)
**Owner:** Developer  
**Priority:** Critical  

**Subtasks:**
- [ ] Implement password hashing (passlib + bcrypt)
- [ ] Create JWT token generation/validation functions
- [ ] Implement `POST /auth/login` endpoint
- [ ] Implement `POST /auth/refresh` endpoint
- [ ] Create auth dependency for protected routes
- [ ] Add `GET /users/me` endpoint
- [ ] Test with curl/Postman

**Deliverable:** Working JWT authentication  
**Validation:** Can login, get token, access protected endpoint  

**Acceptance Criteria:**
- Login with valid credentials returns JWT
- Invalid credentials return 401 error
- Protected routes require valid token
- Token refresh works

---

#### Task 1.4: Code Review + Fixes (30 min)
**Owner:** Lead  

---

### Afternoon Session (2:00 PM - 6:00 PM) - 4 hours

#### Task 1.5: Folder CRUD API (2.5 hours)
**Owner:** Developer  
**Priority:** Critical  

**Subtasks:**
- [ ] Create Pydantic models (FolderCreate, FolderUpdate, FolderResponse)
- [ ] Implement `POST /folders` - create with ltree path generation
- [ ] Implement `GET /folders` - list folders (with parent_id filter)
- [ ] Implement `GET /folders/{id}` - get folder details + counts
- [ ] Implement `GET /folders/{id}/breadcrumb` - get path to root
- [ ] Implement `PATCH /folders/{id}` - update folder
- [ ] Implement `DELETE /folders/{id}` - delete folder
- [ ] Add permission checks to all endpoints
- [ ] Test folder creation up to 10 levels
- [ ] Verify folder counts update automatically

**Deliverable:** Complete folder management API  
**Validation:** Can create 10-level hierarchy, counts are accurate  

**Acceptance Criteria:**
- Can create folder with parent_id
- Ltree path auto-generated correctly
- Folder counts update on file add/remove
- Breadcrumb returns correct path
- Deletion cascades properly

---

#### Task 1.6: Frontend Auth Setup (1.5 hours)
**Owner:** Developer  
**Priority:** High  

**Subtasks:**
- [ ] Create React + TypeScript + Vite project
- [ ] Set up Tailwind CSS
- [ ] Install dependencies (axios, react-router-dom, zustand)
- [ ] Create AuthContext for JWT management
- [ ] Create Login page component
- [ ] Implement form validation (email, password)
- [ ] Create API client with axios interceptors
- [ ] Implement auto token refresh
- [ ] Create ProtectedRoute component
- [ ] Test login flow

**Deliverable:** Working login page  
**Validation:** Can login, token stored, redirects work  

---

### Evening Session (7:00 PM - 9:00 PM) - 2 hours

#### Task 1.7: Testing + Documentation (1 hour)
**Owner:** Developer  

**Subtasks:**
- [ ] Write API tests for auth endpoints
- [ ] Write API tests for folder endpoints
- [ ] Update OpenAPI docs (Swagger)
- [ ] Create README with setup instructions

---

#### Task 1.8: Sprint Review (1 hour)
**Owner:** Lead + Developer  

**Activities:**
- Demo working features
- Identify blockers
- Plan for Day 2

---

## DAY 2: Core Features (File Management + Upload)

**Goal:** Working file upload, storage, and display

### Morning Session (9:00 AM - 1:00 PM) - 4 hours

#### Task 2.1: MinIO Setup + Integration (1.5 hours)
**Owner:** Developer  
**Priority:** Critical  

**Subtasks:**
- [ ] Add MinIO service to docker-compose
- [ ] Create buckets (files, thumbnails, versions)
- [ ] Install MinIO Python SDK
- [ ] Create MinIO client wrapper
- [ ] Implement presigned URL generation
- [ ] Test upload/download with presigned URLs

**Deliverable:** Working MinIO integration  
**Validation:** Can generate presigned URLs, upload file directly  

---

#### Task 2.2: File Upload API (2 hours)
**Owner:** Developer  
**Priority:** Critical  

**Subtasks:**
- [ ] Create File Pydantic models
- [ ] Implement `POST /files/upload-url` - get presigned URL
- [ ] Implement `POST /files` - create file record after upload
- [ ] Implement `GET /files/{id}` - get file details
- [ ] Implement `GET /files/{id}/download` - get download URL
- [ ] Implement `DELETE /files/{id}` - delete from DB + MinIO
- [ ] Add permission checks
- [ ] Verify folder_path trigger works
- [ ] Test file upload flow

**Deliverable:** Complete file upload API  
**Validation:** Can upload file to MinIO, record created in DB  

---

#### Task 2.3: File List API (30 min)
**Owner:** Developer  
**Priority:** High  

**Subtasks:**
- [ ] Implement `GET /files` with filters (folder_id, type, date_range)
- [ ] Add pagination
- [ ] Add sorting (name, date, size)
- [ ] Test with large dataset

**Deliverable:** File listing endpoint  
**Validation:** Returns paginated results with filters  

---

### Afternoon Session (2:00 PM - 6:00 PM) - 4 hours

#### Task 2.4: File Upload UI Component (2 hours)
**Owner:** Developer  
**Priority:** Critical  

**Subtasks:**
- [ ] Install react-dropzone
- [ ] Create FileUpload component
- [ ] Implement drag & drop zone
- [ ] Add file type/size validation
- [ ] Implement multi-file selection
- [ ] Create upload progress tracking
- [ ] Implement direct MinIO upload
- [ ] Add success/error notifications
- [ ] Style with Tailwind CSS

**Deliverable:** Working file upload UI  
**Validation:** Can drag & drop files, see progress, upload succeeds  

**Acceptance Criteria:**
- Drag & drop works
- Multi-file upload works
- Progress bars update correctly
- Validation errors show properly
- Success notification appears

---

#### Task 2.5: Folder Navigation UI (2 hours)
**Owner:** Developer  
**Priority:** Critical  

**Subtasks:**
- [ ] Create FolderTree sidebar component
- [ ] Implement hierarchical display (recursive)
- [ ] Add expand/collapse functionality
- [ ] Create Breadcrumb component
- [ ] Create FolderView component (grid + list views)
- [ ] Display folder counts, file counts, sizes
- [ ] Add folder color display
- [ ] Implement right-click context menu
- [ ] Wire up API calls with React Query

**Deliverable:** Working folder navigation  
**Validation:** Can navigate folders, see counts, switch views  

---

### Evening Session (7:00 PM - 9:00 PM) - 2 hours

#### Task 2.6: Integration Testing (1 hour)
**Owner:** Developer  

**Subtasks:**
- [ ] Test complete upload flow (UI → API → MinIO → DB)
- [ ] Test folder navigation with real data
- [ ] Fix any bugs found
- [ ] Test on different browsers

---

#### Task 2.7: Day 2 Review (1 hour)
**Owner:** Lead + Developer  

---

## DAY 3: Advanced Features (Search + Permissions + Preview)

**Goal:** Working search, permissions, and file preview

### Morning Session (9:00 AM - 1:00 PM) - 4 hours

#### Task 3.1: Full-Text Search API (2 hours)
**Owner:** Developer  
**Priority:** High  

**Subtasks:**
- [ ] Implement `GET /search` endpoint
- [ ] Add query parameter parsing
- [ ] Implement tsvector search with ranking
- [ ] Add filters (type, date range, folder)
- [ ] Implement pagination
- [ ] Add snippet generation (highlight matches)
- [ ] Test search performance with 10k+ files
- [ ] Add query syntax support (AND, OR, NOT)

**Deliverable:** Working search API  
**Validation:** Can search files, returns relevant results with scores  

---

#### Task 3.2: Permission System API (2 hours)
**Owner:** Developer  
**Priority:** High  

**Subtasks:**
- [ ] Create permission check function (check_permission)
- [ ] Implement permission inheritance logic
- [ ] Implement `POST /permissions` - grant permission
- [ ] Implement `GET /permissions/{type}/{id}` - list permissions
- [ ] Implement `DELETE /permissions/{id}` - revoke permission
- [ ] Create `@require_permission` decorator
- [ ] Add permission checks to folder/file endpoints
- [ ] Test inheritance scenarios
- [ ] Implement caching for performance

**Deliverable:** Working RBAC system  
**Validation:** Permissions enforced, inheritance works  

---

### Afternoon Session (2:00 PM - 6:00 PM) - 4 hours

#### Task 3.3: Search UI (1.5 hours)
**Owner:** Developer  
**Priority:** High  

**Subtasks:**
- [ ] Create GlobalSearch component (header bar)
- [ ] Implement debounced input
- [ ] Add autocomplete suggestions
- [ ] Create SearchResults page
- [ ] Display results with relevance scores
- [ ] Add filters panel (type, date, owner)
- [ ] Implement result highlighting
- [ ] Add breadcrumb display in results
- [ ] Wire up with API

**Deliverable:** Working search UI  
**Validation:** Can search, filter, see results  

---

#### Task 3.4: Permission Management UI (1.5 hours)
**Owner:** Developer  
**Priority:** High  

**Subtasks:**
- [ ] Create PermissionsDialog component
- [ ] Add user/group search/select
- [ ] Create permission level checkboxes
- [ ] Implement inheritance toggle
- [ ] Add grant/revoke actions
- [ ] Display current permissions
- [ ] Show inherited vs explicit
- [ ] Style with shadcn/ui

**Deliverable:** Permission management UI  
**Validation:** Can grant/revoke permissions, see inheritance  

---

#### Task 3.5: File Preview Modal (1 hour)
**Owner:** Developer  
**Priority:** Medium  

**Subtasks:**
- [ ] Install react-pdf, react-player
- [ ] Create FilePreview modal component
- [ ] Implement PDF preview (PDF.js)
- [ ] Implement image preview
- [ ] Implement video player
- [ ] Add zoom/navigation controls
- [ ] Create details sidebar
- [ ] Add fallback for unsupported types

**Deliverable:** File preview modal  
**Validation:** Can preview PDF, images, videos  

---

### Evening Session (7:00 PM - 9:00 PM) - 2 hours

#### Task 3.6: Integration Testing (1.5 hours)
**Owner:** Developer  

**Subtasks:**
- [ ] Test search with various queries
- [ ] Test permission scenarios (admin, manager, user, guest)
- [ ] Test file preview for different file types
- [ ] Fix bugs

---

#### Task 3.7: Day 3 Review (30 min)
**Owner:** Lead + Developer  

---

## DAY 4: Polish + Deployment

**Goal:** Production-ready MVP

### Morning Session (9:00 AM - 12:00 PM) - 3 hours

#### Task 4.1: File Versioning (1.5 hours)
**Owner:** Developer  
**Priority:** Medium  

**Subtasks:**
- [ ] Implement `POST /files/{id}/versions` - upload new version
- [ ] Implement `GET /files/{id}/versions` - list versions
- [ ] Implement `POST /files/{id}/versions/{v}/restore` - restore version
- [ ] Create background job for auto-archival (6 months)
- [ ] Create VersionHistory UI component
- [ ] Test version upload and restore

**Deliverable:** Working file versioning  
**Validation:** Can upload versions, view history, restore  

---

#### Task 4.2: Share Links (1.5 hours)
**Owner:** Developer  
**Priority:** High  

**Subtasks:**
- [ ] Implement `POST /share` - create share link
- [ ] Implement `GET /share/{token}` - access shared resource
- [ ] Implement `DELETE /share/{id}` - revoke link
- [ ] Add expiration check logic
- [ ] Add password protection
- [ ] Create ShareDialog UI component
- [ ] Create shared link access page
- [ ] Test share flow end-to-end

**Deliverable:** Working share links  
**Validation:** Can create link, access via token, expiration works  

---

### Mid-Day Session (12:00 PM - 2:00 PM) - 2 hours

#### Task 4.3: UI Polish (2 hours)
**Owner:** Developer  
**Priority:** High  

**Subtasks:**
- [ ] Implement dark theme
- [ ] Add theme toggle component
- [ ] Update all components for dark mode
- [ ] Implement RTL support for Arabic
- [ ] Add language switcher
- [ ] Test with Arabic content
- [ ] Add loading skeletons
- [ ] Add error boundaries
- [ ] Improve animations/transitions
- [ ] Fix mobile responsiveness issues

**Deliverable:** Polished UI with dark theme + RTL  
**Validation:** Theme switching works, Arabic layout correct  

---

### Afternoon Session (2:00 PM - 5:00 PM) - 3 hours

#### Task 4.4: Background Jobs (1.5 hours)
**Owner:** Developer  
**Priority:** Low  

**Subtasks:**
- [ ] Install APScheduler
- [ ] Create thumbnail generation job
- [ ] Implement image thumbnail (Sharp.js or Pillow)
- [ ] Implement PDF thumbnail
- [ ] Create version archival job (daily cron)
- [ ] Set up email notification function (Gmail SMTP)
- [ ] Test background jobs

**Deliverable:** Working background workers  
**Validation:** Thumbnails generated, old versions archived  

---

#### Task 4.5: Testing & Documentation (1.5 hours)
**Owner:** Developer + Lead  

**Subtasks:**
- [ ] Run full integration tests
- [ ] Test all user roles (admin, manager, user, guest)
- [ ] Test file upload → preview → download → delete flow
- [ ] Test search across 1000+ files
- [ ] Test permission inheritance
- [ ] Update API documentation (Swagger)
- [ ] Write deployment guide
- [ ] Create user guide (basic operations)

**Deliverable:** Complete documentation  
**Validation:** All docs updated and accurate  

---

### Evening Session (5:00 PM - 7:00 PM) - 2 hours

#### Task 4.6: Deployment (1.5 hours)
**Owner:** Lead + Developer  

**Subtasks:**
- [ ] Create production docker-compose.yml
- [ ] Set up environment variables
- [ ] Build Docker images
- [ ] Run database migrations
- [ ] Start all services
- [ ] Run smoke tests
- [ ] Monitor logs for errors
- [ ] Create backup script

**Commands:**
\`\`\`bash
docker-compose -f docker-compose.prod.yml build
docker-compose -f docker-compose.prod.yml up -d
docker-compose exec backend alembic upgrade head
\`\`\`

**Deliverable:** Running production deployment  
**Validation:** All services healthy, no errors in logs  

---

#### Task 4.7: Final Demo & Handoff (30 min)
**Owner:** Lead + Developer  

**Activities:**
- [ ] Demo all features to stakeholders
- [ ] Walkthrough of codebase
- [ ] Explain deployment process
- [ ] Discuss next steps (post-MVP features)
- [ ] Create issue backlog for improvements

---

## Post-Sprint Tasks (Future)

### Immediate (Week 1-2)
- [ ] Add comprehensive logging
- [ ] Set up monitoring (Prometheus + Grafana)
- [ ] Implement rate limiting
- [ ] Add more unit tests (target 70% coverage)
- [ ] Performance optimization

### Short-term (Month 1)
- [ ] Migrate to ParadeDB for advanced search
- [ ] Implement collaborative comments with real-time updates
- [ ] Add audit logging
- [ ] Implement favorites feature
- [ ] Add bulk operations

### Mid-term (Month 2-3)
- [ ] Implement AI semantic search (pgvector)
- [ ] Add AI recommendations
- [ ] Implement OCR for scanned documents
- [ ] Create mobile apps (React Native)
- [ ] Add SSO integration

### Long-term (Month 4+)
- [ ] Kubernetes deployment
- [ ] Multi-tenancy support
- [ ] Advanced analytics dashboard
- [ ] Workflow automation
- [ ] Integration with Microsoft 365 / Google Workspace

---

## Success Metrics (EOD Day 4)

**Must Have (MVP Complete):**
- [x] Users can log in
- [x] Folders created up to 10 levels
- [x] Files upload via drag & drop
- [x] Files preview (PDF, images, videos)
- [x] Search works across all folders
- [x] Permissions assigned and enforced
- [x] Share links work with expiration
- [x] Dark theme + RTL Arabic support
- [x] Docker deployment successful

**Performance Targets:**
- Folder listing: <100ms
- File search: <500ms
- File upload: Limited by network
- Concurrent users: 10-20 (tested)

---

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Falling behind schedule | Drop low-priority features (favorites, comments) |
| Technical blocker | Pair programming with Lead |
| Integration issues | Test early and often |
| Performance problems | Profile and optimize on Day 4 |
| Scope creep | Stick to MVP, create backlog for extras |

---

## Daily Standup Questions

Each morning (15 min):
1. What did you complete yesterday?
2. What will you work on today?
3. Any blockers or concerns?

---

**Remember:** 
- Focus on MVP first
- Test incrementally
- Use Claude Code effectively
- Don't over-engineer
- Ship working software!

*You've got this! 🚀*
