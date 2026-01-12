# Document Management System (DMS)
## UI/UX Design Specification & Screen Layouts

**Version:** 1.0  
**Date:** January 7, 2026  
**Design System:** Modern, Clean, Accessible  

---

## 1. Design Principles

### 1.1 Core Principles
- **Simplicity**: Minimal clicks to accomplish tasks
- **Clarity**: Clear visual hierarchy, obvious actions
- **Consistency**: Predictable patterns across all screens
- **Accessibility**: WCAG 2.1 AA compliant, keyboard navigation
- **Performance**: Fast loading, optimistic UI updates
- **Responsiveness**: Mobile-first, works on all devices

### 1.2 Color Palette

**Light Theme:**
```
Primary:     #0078D4 (Microsoft Blue)
Secondary:   #107C10 (Success Green)
Error:       #D13438 (Error Red)
Warning:     #FFB900 (Warning Amber)
Background:  #FFFFFF (White)
Surface:     #F3F2F1 (Light Gray)
Text:        #323130 (Almost Black)
Text Muted:  #605E5C (Gray)
Border:      #EDEBE9 (Light Border)
```

**Dark Theme:**
```
Primary:     #4A9EFF (Lighter Blue)
Secondary:   #54B857 (Lighter Green)
Error:       #F1707B (Lighter Red)
Warning:     #FFDB6E (Lighter Amber)
Background:  #1E1E1E (Dark Gray)
Surface:     #2D2D2D (Lighter Dark)
Text:        #FFFFFF (White)
Text Muted:  #A9A9A9 (Light Gray)
Border:      #3F3F3F (Dark Border)
```

### 1.3 Typography

```
Font Family: 
  - Primary: 'Inter', -apple-system, system-ui, sans-serif
  - Arabic: 'Noto Sans Arabic', sans-serif
  - Monospace: 'Fira Code', 'Courier New', monospace

Font Sizes:
  - Display: 32px / 2rem (Page titles)
  - H1: 24px / 1.5rem (Section headers)
  - H2: 20px / 1.25rem (Subsection headers)
  - H3: 18px / 1.125rem (Card titles)
  - Body: 14px / 0.875rem (Regular text)
  - Small: 12px / 0.75rem (Captions, metadata)

Line Heights:
  - Headings: 1.2
  - Body: 1.5
  - Small: 1.4
```

### 1.4 Spacing System

```
Base unit: 4px

Scale:
  xs:  4px   (0.25rem)
  sm:  8px   (0.5rem)
  md:  16px  (1rem)
  lg:  24px  (1.5rem)
  xl:  32px  (2rem)
  2xl: 48px  (3rem)
  3xl: 64px  (4rem)
```

---

## 2. Screen Layouts

### 2.1 Login Screen

```
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║                    [DMS Logo - Full Color]                    ║
║                  Document Management System                   ║
║                                                               ║
║                                                               ║
║         ┌───────────────────────────────────────┐            ║
║         │                                       │            ║
║         │  Welcome Back                         │            ║
║         │                                       │            ║
║         │  ┌─────────────────────────────────┐ │            ║
║         │  │ Email                           │ │            ║
║         │  │ user@example.com                │ │            ║
║         │  └─────────────────────────────────┘ │            ║
║         │                                       │            ║
║         │  ┌─────────────────────────────────┐ │            ║
║         │  │ Password                        │ │            ║
║         │  │ ••••••••••                      │ │            ║
║         │  └─────────────────────────────────┘ │            ║
║         │                                       │            ║
║         │  ☐ Remember me    [Forgot Password?] │            ║
║         │                                       │            ║
║         │  ┌───────────────────────────────┐   │            ║
║         │  │     Sign In                   │   │            ║
║         │  └───────────────────────────────┘   │            ║
║         │                                       │            ║
║         │  Language: [English ▼]  [🌙 Dark]    │            ║
║         └───────────────────────────────────────┘            ║
║                                                               ║
║              © 2026 Intalio AI COE - UAE                     ║
╚═══════════════════════════════════════════════════════════════╝

Components:
- Centered card (max-width: 400px)
- Large logo at top
- Input fields with icons
- Primary action button (full-width)
- Language selector (bottom)
- Theme toggle
```

### 2.2 Main Dashboard Layout

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ ┌─ Header ────────────────────────────────────────────────────────────────┐ │
│ │ [☰] DMS    [🔍 Search files and folders...]         [🔔] [👤 John] [⚙️] │ │
│ └──────────────────────────────────────────────────────────────────────────┘ │
├──────────┬────────────────────────────────────────────────────────────────────┤
│ Sidebar  │ Main Content Area                                                  │
│ (240px)  │                                                                    │
│          │                                                                    │
│ ┌──────┐ │ ┌─ Breadcrumb ────────────────────────────────────────────────┐  │
│ │ 🏠   │ │ │ Home > Projects > Client Alpha                               │  │
│ │ Home │ │ └──────────────────────────────────────────────────────────────┘  │
│ └──────┘ │                                                                    │
│ ┌──────┐ │ ┌─ Toolbar ────────────────────────────────────────────────────┐  │
│ │ 🕐   │ │ │ [+ New Folder] [⬆️ Upload] [🔽 Filter] [⊞ Grid] [☰ List]    │  │
│ │Recent│ │ └──────────────────────────────────────────────────────────────┘  │
│ └──────┘ │                                                                    │
│ ┌──────┐ │ ┌─ Folders (3) ──────────────────────────────────────────────┐  │
│ │ ⭐   │ │ │                                                              │  │
│ │Favs  │ │ │  ┌────────┐  ┌────────┐  ┌────────┐                         │  │
│ └──────┘ │ │  │ 📁     │  │ 📁     │  │ 📁     │                         │  │
│ ┌──────┐ │ │  │Contracts│  │Invoices│ │ Reports │                        │  │
│ │ 🔗   │ │ │  │ 📄 23  │  │ 📄 45  │  │ 📄 12  │                         │  │
│ │Shared│ │ │  │ 12.4MB │  │ 23.1MB │  │ 5.2MB  │                         │  │
│ └──────┘ │ │  └────────┘  └────────┘  └────────┘                         │  │
│          │ │                                                              │  │
│ ───────  │ └──────────────────────────────────────────────────────────────┘  │
│          │                                                                    │
│ My Folders│ ┌─ Files (8) ──────────────────────────────────────────────┐   │
│ ┌──────┐ │ │ Name                    Modified    Size      Owner       │   │
│ │📂Dept│ │ │ ─────────────────────────────────────────────────────────│   │
│ │  A   │ │ │ 📄 Contract_2026.pdf   Jan 5, 10:30  1.2MB   John Doe    │   │
│ └──────┘ │ │ 📄 Invoice_Q1.xlsx     Jan 4, 14:20  856KB   Alice Smith │   │
│ ┌──────┐ │ │ 🖼️ Logo_Final.png      Jan 3, 09:15  234KB   John Doe    │   │
│ │📂Dept│ │ │ 📄 Report_Annual.docx  Jan 2, 16:45  2.1MB   Bob Johnson │   │
│ │  B   │ │ │ 🎥 Presentation.mp4    Jan 1, 11:30  45.3MB  Alice Smith │   │
│ └──────┘ │ │ 📄 Budget_2026.xlsx    Dec 30, 13:10 678KB   John Doe    │   │
│          │ │ 📄 Minutes_Meeting.pdf Dec 29, 10:05 445KB   Bob Johnson │   │
│ ───────  │ │ 🖼️ Diagram_System.png  Dec 28, 15:20 1.1MB   Alice Smith │   │
│ ┌──────┐ │ │                                                           │   │
│ │ 🗑️   │ │ │ [←] [→] Page 1 of 3                    [↓ Download All] │   │
│ │Trash │ │ └──────────────────────────────────────────────────────────┘   │
│ └──────┘ │                                                                    │
└──────────┴────────────────────────────────────────────────────────────────────┘

Dimensions:
- Header: 60px height
- Sidebar: 240px width (collapsible)
- Main content: Flexible (remaining space)
- Gutter: 16px between elements
```

### 2.3 Grid View (Alternative)

```
┌─ Files & Folders ───────────────────────────────────────────────────────────┐
│ [+ New] [⬆️ Upload] [Filter ▼] [Sort: Modified ▼]          [⊞ Grid] [☰ List]│
├───────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐            │
│  │    📁      │  │    📁      │  │    📁      │  │    📄      │            │
│  │            │  │            │  │            │  │  [Preview] │            │
│  │ Contracts  │  │  Invoices  │  │  Reports   │  │  Contract  │            │
│  │            │  │            │  │            │  │   2026.pdf │            │
│  │  23 files  │  │  45 files  │  │  12 files  │  │   1.2 MB   │            │
│  │  12.4 MB   │  │  23.1 MB   │  │   5.2 MB   │  │  Jan 5     │            │
│  │  ⭐ 🔗 ⋮   │  │  ⭐ 🔗 ⋮   │  │  ⭐ 🔗 ⋮   │  │  ⭐ 🔗 ⋮   │            │
│  └────────────┘  └────────────┘  └────────────┘  └────────────┘            │
│                                                                               │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐            │
│  │    📄      │  │    🖼️      │  │    📄      │  │    🎥      │            │
│  │  [Preview] │  │  [Preview] │  │  [Preview] │  │  [Preview] │            │
│  │  Invoice   │  │   Logo     │  │   Report   │  │Presentation│            │
│  │   Q1.xlsx  │  │  Final.png │  │ Annual.docx│  │   .mp4     │            │
│  │   856 KB   │  │   234 KB   │  │   2.1 MB   │  │  45.3 MB   │            │
│  │  Jan 4     │  │  Jan 3     │  │  Jan 2     │  │  Jan 1     │            │
│  │  ⭐ 🔗 ⋮   │  │  ⭐ 🔗 ⋮   │  │  ⭐ 🔗 ⋮   │  │  ⭐ 🔗 ⋮   │            │
│  └────────────┘  └────────────┘  └────────────┘  └────────────┘            │
│                                                                               │
└───────────────────────────────────────────────────────────────────────────────┘

Card Dimensions:
- Card size: 200px × 220px
- Gap: 16px
- Responsive: 2-6 columns based on screen width
- Hover effect: Subtle elevation + border highlight
```

### 2.4 File Preview Modal

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ ┌─ Contract_2026.pdf ────────────────────────────────────────────── [× Close]│
│ │                                                                             │
│ │ ┌─ Header ────────────────────────────────────────────────────────────┐   │
│ │ │ 📄 Contract_2026.pdf                                    [⬇️ Download] │   │
│ │ │ 1.2 MB • Modified Jan 5, 2026 10:30 AM • Owner: John Doe            │   │
│ │ │                                                                       │   │
│ │ │ [⭐ Favorite] [🔗 Share] [📝 Comment] [🕐 Versions] [⋮ More]        │   │
│ │ └────────────────────────────────────────────────────────────────────┘   │
│ │                                                                             │
│ │ ┌─ Preview Area ──────────────────────────────────────────────────────┐   │
│ │ │                                                                       │   │
│ │ │                        [PDF Document Preview]                        │   │
│ │ │                                                                       │   │
│ │ │                     ARTICLE 1: DEFINITIONS                           │   │
│ │ │                                                                       │   │
│ │ │                 Lorem ipsum dolor sit amet,                          │   │
│ │ │             consectetur adipiscing elit...                           │   │
│ │ │                                                                       │   │
│ │ │                                                                       │   │
│ │ │                                                                       │   │
│ │ │                                                                       │   │
│ │ │                                                                       │   │
│ │ │                                                                       │   │
│ │ │ [◄ Prev] [Page 1 of 12] [Next ►]          [🔍−] [100%] [🔍+]       │   │
│ │ └────────────────────────────────────────────────────────────────────┘   │
│ │                                                                             │
│ │ ┌─ Sidebar (Info & Comments) ─────────────────────────────────────────┐   │
│ │ │ Details                                                              │   │
│ │ │ ─────────────                                                        │   │
│ │ │ Type: PDF Document                                                   │   │
│ │ │ Size: 1.2 MB                                                         │   │
│ │ │ Created: Jan 5, 2026                                                 │   │
│ │ │ Modified: Jan 5, 2026                                                │   │
│ │ │ Version: 2 (View history)                                            │   │
│ │ │                                                                       │   │
│ │ │ Tags                                                                 │   │
│ │ │ ─────                                                                │   │
│ │ │ [2026] [Contract] [Client-A]                                         │   │
│ │ │                                                                       │   │
│ │ │ Comments (2)                                                         │   │
│ │ │ ─────────────                                                        │   │
│ │ │ Alice: Please review Section 3                                       │   │
│ │ │ 2 hours ago                                                          │   │
│ │ │                                                                       │   │
│ │ │ Bob: Approved ✓                                                      │   │
│ │ │ 1 hour ago                                                           │   │
│ │ │                                                                       │   │
│ │ │ [Add comment...]                                                     │   │
│ │ └──────────────────────────────────────────────────────────────────────┘   │
│ └─────────────────────────────────────────────────────────────────────────────┘
│                                                                               │
└───────────────────────────────────────────────────────────────────────────────┘

Layout:
- Full screen modal with backdrop
- Main preview: 70% width
- Sidebar: 30% width
- Responsive: Stack on mobile
```

### 2.5 Upload Modal

```
┌─────────────────────────────────────────────────────────────────┐
│ ┌─ Upload Files ──────────────────────────────────────── [× Close]│
│ │                                                                 │
│ │  Upload to: Projects > Client Alpha > Contracts                │
│ │                                                                 │
│ │  ┌───────────────────────────────────────────────────────────┐ │
│ │  │                                                           │ │
│ │  │              Drag & Drop Files Here                      │ │
│ │  │                      or                                   │ │
│ │  │              [Browse Files...]                            │ │
│ │  │                                                           │ │
│ │  │         Supported: PDF, DOCX, Images, Videos             │ │
│ │  │              Max size: 100 MB                             │ │
│ │  │                                                           │ │
│ │  └───────────────────────────────────────────────────────────┘ │
│ │                                                                 │
│ │  Uploading (2 files):                                           │
│ │  ┌───────────────────────────────────────────────────────────┐ │
│ │  │ ✅ Contract_v2.pdf        [████████████] 100% (1.2 MB)    │ │
│ │  │ ⏳ Invoice_Jan.xlsx       [████░░░░░░░░]  45% (856 KB)    │ │
│ │  └───────────────────────────────────────────────────────────┘ │
│ │                                                                 │
│ │  [Cancel]                                    [Done]             │
│ └─────────────────────────────────────────────────────────────────┘
└───────────────────────────────────────────────────────────────────┘

Features:
- Drag & drop zone (dashed border)
- Multiple file selection
- Real-time progress bars
- Success/error indicators
- File validation messages
```

### 2.6 Share Dialog

```
┌─────────────────────────────────────────────────────────┐
│ ┌─ Share "Contracts" Folder ──────────────────── [× Close]│
│ │                                                         │
│ │  🔗 Share Link                                          │
│ │  ┌─────────────────────────────────────────────────┐   │
│ │  │ https://dms.example.com/s/abc123xyz            │   │
│ │  │                                   [📋 Copy Link] │   │
│ │  └─────────────────────────────────────────────────┘   │
│ │                                                         │
│ │  ⚙️ Link Settings                                       │
│ │  ┌─────────────────────────────────────────────────┐   │
│ │  │ Expires in: [7 days ▼]                          │   │
│ │  │                                                  │   │
│ │  │ ☐ Require password                               │   │
│ │  │ ┌─────────────────────────────────────────────┐ │   │
│ │  │ │ Password: ••••••••                          │ │   │
│ │  │ └─────────────────────────────────────────────┘ │   │
│ │  │                                                  │   │
│ │  │ Access level: [View only ▼]                     │   │
│ │  └─────────────────────────────────────────────────┘   │
│ │                                                         │
│ │  📧 Or invite by email                                  │
│ │  ┌─────────────────────────────────────────────────┐   │
│ │  │ alice@example.com, bob@example.com              │   │
│ │  └─────────────────────────────────────────────────┘   │
│ │  [Send Invitation]                                      │
│ │                                                         │
│ │  👥 Currently Shared With (3)                           │
│ │  ┌─────────────────────────────────────────────────┐   │
│ │  │ Alice Smith         Manager      [Remove]       │   │
│ │  │ Bob Johnson         User         [Remove]       │   │
│ │  │ Carol Davis         Guest        [Remove]       │   │
│ │  └─────────────────────────────────────────────────┘   │
│ │                                                         │
│ │  [Cancel]                              [Done]           │
│ └─────────────────────────────────────────────────────────┘
└───────────────────────────────────────────────────────────┘

Options:
- Copy link to clipboard
- Expiration settings
- Password protection
- Email invitations
- View/manage existing shares
```

### 2.7 Search Results

```
┌─ Search Results for "contract 2026" ────────────────────────────────────────┐
│                                                                               │
│  [🔍 contract 2026]  [× Clear]      Found 23 results      [Filter ▼] [Sort ▼]│
│                                                                               │
│  Filters: [📄 All Types ▼] [📅 All Dates ▼] [👤 All Users ▼]                │
│                                                                               │
├───────────────────────────────────────────────────────────────────────────────┤
│  📄 Contract_2026_Final.pdf                                    Relevance: 98% │
│     Projects > Client Alpha > Contracts                                       │
│     ...signed on January 5, 2026 between parties...                          │
│     1.2 MB • Modified Jan 5, 10:30 AM • John Doe                             │
│     [Preview] [Download] [Open Folder]                                        │
│  ─────────────────────────────────────────────────────────────────────────── │
│  📄 Contract_Amendment_2026.docx                               Relevance: 95% │
│     Projects > Client Beta > Legal                                            │
│     ...amendment to the contract dated 2026...                               │
│     856 KB • Modified Jan 4, 2:20 PM • Alice Smith                           │
│     [Preview] [Download] [Open Folder]                                        │
│  ─────────────────────────────────────────────────────────────────────────── │
│  📄 Master_Contract_Template_2026.pdf                          Relevance: 92% │
│     Templates > Legal > Contracts                                             │
│     ...standard contract template for 2026...                                │
│     445 KB • Modified Dec 30, 1:10 PM • Bob Johnson                          │
│     [Preview] [Download] [Open Folder]                                        │
│  ─────────────────────────────────────────────────────────────────────────── │
│                                                                               │
│  [Load More Results...]                                     Page 1 of 3       │
│                                                                               │
└───────────────────────────────────────────────────────────────────────────────┘

Features:
- Search query highlighting
- Relevance score display
- File path breadcrumb
- Snippet with matched text
- Quick actions
- Filters and sorting
- Pagination
```

### 2.8 Permissions Management

```
┌─ Permissions: "Contracts" Folder ────────────────────────────────── [× Close]│
│                                                                               │
│  Owner: John Doe (Admin)                                                     │
│  Inherited from: Projects > Client Alpha                                     │
│  [✓ Allow inheritance] (uncheck to customize)                                │
│                                                                               │
│  ┌─ Direct Permissions ─────────────────────────────────────────────────┐   │
│  │                                                                        │   │
│  │  👤 Alice Smith (Manager)                              [Remove]       │   │
│  │     ✓ Read  ✓ Write  ✗ Delete  ✓ Share  ✗ Admin                      │   │
│  │                                                                        │   │
│  │  👤 Bob Johnson (User)                                 [Remove]       │   │
│  │     ✓ Read  ✗ Write  ✗ Delete  ✗ Share  ✗ Admin                      │   │
│  │                                                                        │   │
│  │  👥 Legal Team (Group)                                 [Remove]       │   │
│  │     ✓ Read  ✓ Write  ✗ Delete  ✓ Share  ✗ Admin                      │   │
│  │                                                                        │   │
│  └────────────────────────────────────────────────────────────────────────┘   │
│                                                                               │
│  [+ Add Permission]                                                           │
│  ┌───────────────────────────────────────────────────────────────────────┐   │
│  │  Select user or group: [Search users/groups...]                       │   │
│  │                                                                        │   │
│  │  Permission level:                                                     │   │
│  │  ☐ Read    ☐ Write    ☐ Delete    ☐ Share    ☐ Admin               │   │
│  │                                                                        │   │
│  │  [Cancel]  [Grant Permission]                                         │   │
│  └───────────────────────────────────────────────────────────────────────┘   │
│                                                                               │
│  ℹ️ Note: Child folders inherit these permissions unless explicitly changed. │
│                                                                               │
│  [Close]                                                                      │
└───────────────────────────────────────────────────────────────────────────────┘

Features:
- Inheritance toggle
- Per-user/group permissions
- Granular permission levels
- Add new permissions
- Visual permission matrix
```

### 2.9 File Versions

```
┌─ Version History: Contract_2026.pdf ──────────────────────────────── [× Close]│
│                                                                               │
│  Current Version: v2 (Jan 5, 2026)                                           │
│                                                                               │
│  ┌─ Versions ────────────────────────────────────────────────────────────┐   │
│  │                                                                        │   │
│  │  ● Version 2 (Current)                                                │   │
│  │    1.2 MB • Jan 5, 2026 10:30 AM • Uploaded by John Doe              │   │
│  │    Changes: Final version with signatures                             │   │
│  │    [Download] [View]                                                  │   │
│  │                                                                        │   │
│  │  ○ Version 1                                                          │   │
│  │    1.1 MB • Jan 3, 2026 2:15 PM • Uploaded by John Doe               │   │
│  │    Changes: Initial draft                                             │   │
│  │    [Download] [View] [Restore]                                        │   │
│  │                                                                        │   │
│  └────────────────────────────────────────────────────────────────────────┘   │
│                                                                               │
│  📦 Archived Versions (1)                                [Show Archived]       │
│  These versions are older than 6 months                                       │
│                                                                               │
│  [Close]                                                                      │
└───────────────────────────────────────────────────────────────────────────────┘

Features:
- Timeline view
- Version metadata
- Change notes
- Download/view/restore actions
- Archived versions toggle
```

### 2.10 Mobile View (Responsive)

```
┌─────────────────────────┐
│ ☰  DMS        [🔍] [👤] │
├─────────────────────────┤
│                         │
│  📍 Home > Projects     │
│                         │
│  [+ New] [⬆️ Upload]    │
│                         │
│  ┌─────────────────────┐│
│  │ 📁 Contracts        ││
│  │ 23 files • 12.4 MB  ││
│  │ Modified: Jan 5     ││
│  └─────────────────────┘│
│  ┌─────────────────────┐│
│  │ 📁 Invoices         ││
│  │ 45 files • 23.1 MB  ││
│  │ Modified: Jan 4     ││
│  └─────────────────────┘│
│  ┌─────────────────────┐│
│  │ 📄 Contract_2026    ││
│  │ 1.2 MB • Jan 5      ││
│  │ John Doe            ││
│  └─────────────────────┘│
│  ┌─────────────────────┐│
│  │ 📄 Invoice_Q1       ││
│  │ 856 KB • Jan 4      ││
│  │ Alice Smith         ││
│  └─────────────────────┘│
│                         │
├─────────────────────────┤
│ [🏠] [🕐] [⭐] [🔗] [⚙️] │
└─────────────────────────┘

Features:
- Hamburger menu
- Simplified cards
- Bottom navigation
- Touch-friendly buttons
- Swipe gestures
```

---

## 3. Component Library

### 3.1 Buttons

```
Primary:   [Sign In]
Secondary: [Cancel]
Danger:    [Delete]
Ghost:     [More...]
Icon:      [🗑️]

Sizes:
- Small (sm):   28px height, 12px font
- Medium (md):  36px height, 14px font (default)
- Large (lg):   44px height, 16px font
```

### 3.2 Input Fields

```
Text:
┌─────────────────────────────┐
│ Email                       │
│ user@example.com            │
└─────────────────────────────┘

Password:
┌─────────────────────────────┐
│ Password                    │
│ ••••••••••            [👁️]  │
└─────────────────────────────┘

Select:
┌─────────────────────────────┐
│ Role                        │
│ Manager               [▼]   │
└─────────────────────────────┘

Multi-select:
┌─────────────────────────────┐
│ Tags                        │
│ [2026] [Contract] [+]       │
└─────────────────────────────┘

Search:
┌─────────────────────────────┐
│ [🔍] Search files...        │
└─────────────────────────────┘
```

### 3.3 Cards

```
Folder Card:
┌────────────────┐
│  📁            │
│                │
│  Contracts     │
│                │
│  📄 23         │
│  12.4 MB       │
│                │
│  ⭐ 🔗 ⋮       │
└────────────────┘

File Card:
┌────────────────┐
│  📄            │
│  [Preview]     │
│                │
│  Contract_2026 │
│  .pdf          │
│                │
│  1.2 MB        │
│  Jan 5         │
│                │
│  ⭐ 🔗 ⋮       │
└────────────────┘
```

### 3.4 Navigation

```
Breadcrumb:
Home > Projects > Client Alpha > Contracts

Pagination:
[←] [1] [2] [3] ... [10] [→]

Tabs:
[Details] [Versions] [Permissions] [Activity]
 ─────────

Tree View:
📁 Projects
├─ 📁 Client Alpha
│  ├─ 📁 Contracts
│  ├─ 📁 Invoices
│  └─ 📄 Overview.pdf
└─ 📁 Client Beta
   └─ 📁 Legal
```

### 3.5 Feedback

```
Toast Notification (Success):
┌──────────────────────────────────┐
│ ✅ File uploaded successfully    │
└──────────────────────────────────┘

Toast Notification (Error):
┌──────────────────────────────────┐
│ ❌ Failed to delete file          │
│    Insufficient permissions       │
└──────────────────────────────────┘

Loading Spinner:
    ⏳ Loading...

Progress Bar:
[████████░░░░░░░░] 45%

Empty State:
     📂
No files yet
[Upload Files]
```

---

## 4. Interactions & Animations

### 4.1 Hover States
- **Buttons**: Slightly darker background, subtle elevation
- **Cards**: Border highlight, 2px shadow
- **Links**: Underline appears
- **Icons**: Scale 1.1x, color change

### 4.2 Transitions
- **Duration**: 150ms (fast), 300ms (standard)
- **Easing**: cubic-bezier(0.4, 0, 0.2, 1)
- **Properties**: background-color, border-color, transform, box-shadow

### 4.3 Loading States
- **Skeleton screens** for initial page load
- **Shimmer effect** on placeholders
- **Progress indicators** for uploads
- **Spinners** for quick actions

### 4.4 Micro-interactions
- **File upload**: Drag-over highlights drop zone
- **Favorite**: Heart fills with animation
- **Delete**: Fade out + slide up
- **Success**: Checkmark bounce
- **Error**: Shake animation

---

## 5. Accessibility Features

### 5.1 Keyboard Navigation
- **Tab**: Move focus forward
- **Shift+Tab**: Move focus backward
- **Enter/Space**: Activate button/link
- **Escape**: Close modal/dropdown
- **Arrow keys**: Navigate lists/menus

### 5.2 Screen Reader Support
- ARIA labels on all interactive elements
- ARIA live regions for dynamic content
- Semantic HTML (nav, main, aside, etc.)
- Skip navigation links

### 5.3 Focus Indicators
- Visible 2px outline on focus
- High contrast focus ring
- Never remove focus outline

### 5.4 Color Contrast
- Text: Minimum 4.5:1 contrast ratio
- Large text: Minimum 3:1
- UI components: Minimum 3:1

---

## 6. Responsive Breakpoints

```
Mobile:    0px - 639px    (1 column)
Tablet:    640px - 1023px (2-3 columns)
Desktop:   1024px+        (3-6 columns)

Sidebar:
- Desktop: Always visible (240px)
- Tablet:  Collapsible overlay
- Mobile:  Hidden, bottom nav instead
```

---

## 7. Dark Theme Variations

### 7.1 Color Adjustments
- Reduce color intensity by 10-15%
- Increase contrast for text
- Use softer shadows (less opacity)
- Muted accent colors

### 7.2 Component Adaptations
- Cards: Subtle border instead of heavy shadow
- Inputs: Lighter border, darker fill
- Hover states: Slightly lighter background
- Disabled states: Reduced opacity (0.5)

---

## 8. Arabic/RTL Support

### 8.1 Layout Mirroring
```
English (LTR):               Arabic (RTL):
┌─────┬─────────────┐        ┌─────────────┬─────┐
│Side │   Content   │        │   Content   │Side │
│bar  │             │        │             │bar  │
└─────┴─────────────┘        └─────────────┴─────┘
```

### 8.2 Icon Adjustments
- Directional icons flip (arrows, chevrons)
- Non-directional icons stay same (download, upload)

### 8.3 Typography
- Arabic font: 'Noto Sans Arabic'
- Slightly larger font size (+1px)
- Adjusted line height (1.6 for Arabic)

---

## 9. Implementation Notes

### 9.1 Component Framework
- **React** for UI components
- **Tailwind CSS** for styling
- **shadcn/ui** for base components
- **Lucide React** for icons
- **React Router** for navigation

### 9.2 State Management
- **React Context** for theme, auth
- **TanStack Query** for server state
- **Zustand** for client state (optional)

### 9.3 File Upload
- **React Dropzone** for drag & drop
- **Presigned URLs** for direct S3 upload
- **Progress tracking** with XMLHttpRequest

### 9.4 File Preview
- **PDF.js** for PDF rendering
- **React Player** for video/audio
- **Native <img>** for images

---

## 10. Design Checklist

Before considering UI complete:

- [ ] All screens responsive (mobile, tablet, desktop)
- [ ] Dark theme implemented
- [ ] RTL layout tested with Arabic content
- [ ] All interactive elements keyboard accessible
- [ ] Focus indicators visible
- [ ] Color contrast WCAG AA compliant
- [ ] Loading states for all async operations
- [ ] Error states with helpful messages
- [ ] Empty states with clear CTAs
- [ ] Micro-animations smooth (60fps)
- [ ] Touch targets minimum 44×44px (mobile)
- [ ] Forms have proper validation
- [ ] Icons consistent throughout app
- [ ] Typography scale consistent

---

**End of UI/UX Design Specification**

*For implementation details, refer to the Component Development Guide and Tailwind Configuration.*
