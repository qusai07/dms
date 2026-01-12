import { http, HttpResponse } from 'msw';

// Match the baseURL used by the app (relative path)
const API_BASE = '/api/v1';

// Mock data
const mockUser = {
  id: 'a0000000-0000-0000-0000-000000000001',
  email: 'test@test.com',
  fullName: 'Test User',
  role: 'user',
};

const mockOwner = {
  id: mockUser.id,
  fullName: mockUser.fullName,
};

const mockFolders = [
  {
    id: 'c0000000-0000-0000-0000-000000000001',
    name: 'Documents',
    parentId: null,
    path: 'c0000000_0000_0000_0000_000000000001',
    owner: mockOwner,
    folderCount: 1,
    fileCount: 2,
    totalSize: 3072,
    color: '#0078D4',
    metadata: null,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'c0000000-0000-0000-0000-000000000002',
    name: 'Projects',
    parentId: 'c0000000-0000-0000-0000-000000000001',
    path: 'c0000000_0000_0000_0000_000000000001.c0000000_0000_0000_0000_000000000002',
    owner: mockOwner,
    folderCount: 0,
    fileCount: 0,
    totalSize: 0,
    color: '#107C10',
    metadata: null,
    createdAt: '2024-01-02T00:00:00Z',
    updatedAt: '2024-01-02T00:00:00Z',
  },
];

const mockFiles = [
  {
    id: 'f0000000-0000-0000-0000-000000000001',
    name: 'test-report.pdf',
    folderId: 'c0000000-0000-0000-0000-000000000001',
    folderName: 'Documents',
    ownerId: mockUser.id,
    ownerName: 'Test User',
    fileType: 'pdf',
    fileSize: 1024,
    mimeType: 'application/pdf',
    versionNumber: 2,
    metadata: '{}',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-15T00:00:00Z',
  },
  {
    id: 'f0000000-0000-0000-0000-000000000002',
    name: 'budget-2024.xlsx',
    folderId: 'c0000000-0000-0000-0000-000000000001',
    folderName: 'Documents',
    ownerId: mockUser.id,
    ownerName: 'Test User',
    fileType: 'spreadsheet',
    fileSize: 2048,
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    versionNumber: 1,
    metadata: '{}',
    createdAt: '2024-01-02T00:00:00Z',
    updatedAt: '2024-01-02T00:00:00Z',
  },
  {
    id: 'f0000000-0000-0000-0000-000000000003',
    name: 'presentation.png',
    folderId: 'c0000000-0000-0000-0000-000000000001',
    folderName: 'Documents',
    ownerId: mockUser.id,
    ownerName: 'Test User',
    fileType: 'image',
    fileSize: 512000,
    mimeType: 'image/png',
    versionNumber: 1,
    metadata: '{}',
    createdAt: '2024-01-03T00:00:00Z',
    updatedAt: '2024-01-03T00:00:00Z',
  },
];

// Mock file versions
const mockFileVersions: Record<string, {
  id: string;
  fileId: string;
  versionNumber: number;
  fileSize: number;
  objectKey: string;
  contentHash: string;
  uploadedBy: { id: string; fullName: string };
  comment?: string;
  createdAt: string;
}[]> = {
  'f0000000-0000-0000-0000-000000000001': [
    {
      id: 'v0000000-0000-0000-0000-000000000001',
      fileId: 'f0000000-0000-0000-0000-000000000001',
      versionNumber: 1,
      fileSize: 1000,
      objectKey: 'documents/test-report-v1.pdf',
      contentHash: 'abc123',
      uploadedBy: { id: mockUser.id, fullName: mockUser.fullName },
      comment: 'Initial version',
      createdAt: '2024-01-01T00:00:00Z',
    },
    {
      id: 'v0000000-0000-0000-0000-000000000002',
      fileId: 'f0000000-0000-0000-0000-000000000001',
      versionNumber: 2,
      fileSize: 1024,
      objectKey: 'documents/test-report-v2.pdf',
      contentHash: 'def456',
      uploadedBy: { id: mockUser.id, fullName: mockUser.fullName },
      comment: 'Updated with Q4 data',
      createdAt: '2024-01-15T00:00:00Z',
    },
  ],
  'f0000000-0000-0000-0000-000000000002': [
    {
      id: 'v0000000-0000-0000-0000-000000000003',
      fileId: 'f0000000-0000-0000-0000-000000000002',
      versionNumber: 1,
      fileSize: 2048,
      objectKey: 'documents/budget-2024.xlsx',
      contentHash: 'ghi789',
      uploadedBy: { id: mockUser.id, fullName: mockUser.fullName },
      createdAt: '2024-01-02T00:00:00Z',
    },
  ],
  'f0000000-0000-0000-0000-000000000003': [
    {
      id: 'v0000000-0000-0000-0000-000000000004',
      fileId: 'f0000000-0000-0000-0000-000000000003',
      versionNumber: 1,
      fileSize: 512000,
      objectKey: 'documents/presentation.png',
      contentHash: 'jkl012',
      uploadedBy: { id: mockUser.id, fullName: mockUser.fullName },
      createdAt: '2024-01-03T00:00:00Z',
    },
  ],
};

// Mock permissions data
const mockUsers = [
  {
    id: 'a0000000-0000-0000-0000-000000000001',
    fullName: 'Test User',
    email: 'test@test.com',
  },
  {
    id: 'a0000000-0000-0000-0000-000000000002',
    fullName: 'John Doe',
    email: 'john@test.com',
  },
  {
    id: 'a0000000-0000-0000-0000-000000000003',
    fullName: 'Jane Smith',
    email: 'jane@test.com',
  },
];

const mockGroups = [
  {
    id: 'g0000000-0000-0000-0000-000000000001',
    name: 'Engineering',
    description: 'Engineering team',
    memberCount: 15,
  },
  {
    id: 'g0000000-0000-0000-0000-000000000002',
    name: 'Marketing',
    description: 'Marketing team',
    memberCount: 8,
  },
];

const mockPermissions: Record<string, {
  id: string;
  resourceType: string;
  resourceId: string;
  granteeType: string;
  granteeId: string;
  permissions: string[];
  inherited: boolean;
  inheritedFrom?: { id: string; name: string; type: string };
  createdAt: string;
  updatedAt: string;
}[]> = {
  'folder:c0000000-0000-0000-0000-000000000001': [
    {
      id: 'p0000000-0000-0000-0000-000000000001',
      resourceType: 'folder',
      resourceId: 'c0000000-0000-0000-0000-000000000001',
      granteeType: 'user',
      granteeId: 'a0000000-0000-0000-0000-000000000001',
      permissions: ['read', 'write', 'delete', 'share', 'admin'],
      inherited: false,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    },
    {
      id: 'p0000000-0000-0000-0000-000000000002',
      resourceType: 'folder',
      resourceId: 'c0000000-0000-0000-0000-000000000001',
      granteeType: 'group',
      granteeId: 'g0000000-0000-0000-0000-000000000001',
      permissions: ['read', 'write'],
      inherited: false,
      createdAt: '2024-01-02T00:00:00Z',
      updatedAt: '2024-01-02T00:00:00Z',
    },
  ],
  'folder:c0000000-0000-0000-0000-000000000002': [
    {
      id: 'p0000000-0000-0000-0000-000000000003',
      resourceType: 'folder',
      resourceId: 'c0000000-0000-0000-0000-000000000002',
      granteeType: 'user',
      granteeId: 'a0000000-0000-0000-0000-000000000001',
      permissions: ['read', 'write', 'delete', 'share', 'admin'],
      inherited: true,
      inheritedFrom: { id: 'c0000000-0000-0000-0000-000000000001', name: 'Documents', type: 'folder' },
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    },
  ],
};

const mockSearchResultItems = [
  {
    id: 'f0000000-0000-0000-0000-000000000001',
    name: 'test-report.pdf',
    resultType: 'file',
    fileType: 'pdf',
    mimeType: 'application/pdf',
    fileSize: 1024,
    folderId: 'c0000000-0000-0000-0000-000000000001',
    breadcrumb: [{ id: 'c0000000-0000-0000-0000-000000000001', name: 'Documents', level: 0 }],
    ownerName: 'Test User',
    relevanceScore: 0.95,
    highlight: '**test**-report.pdf',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'f0000000-0000-0000-0000-000000000002',
    name: 'budget-2024.xlsx',
    resultType: 'file',
    fileType: 'spreadsheet',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    fileSize: 2048,
    folderId: 'c0000000-0000-0000-0000-000000000001',
    breadcrumb: [{ id: 'c0000000-0000-0000-0000-000000000001', name: 'Documents', level: 0 }],
    ownerName: 'Test User',
    relevanceScore: 0.75,
    highlight: '**budget**-2024.xlsx',
    createdAt: '2024-01-02T00:00:00Z',
    updatedAt: '2024-01-02T00:00:00Z',
  },
  {
    id: 'c0000000-0000-0000-0000-000000000001',
    name: 'Documents',
    resultType: 'folder',
    fileType: null,
    mimeType: null,
    fileSize: null,
    folderId: null,
    breadcrumb: [],
    ownerName: 'Test User',
    relevanceScore: 0.85,
    highlight: '**Documents**',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'c0000000-0000-0000-0000-000000000002',
    name: 'Projects',
    resultType: 'folder',
    fileType: null,
    mimeType: null,
    fileSize: null,
    folderId: 'c0000000-0000-0000-0000-000000000001',
    breadcrumb: [{ id: 'c0000000-0000-0000-0000-000000000001', name: 'Documents', level: 0 }],
    ownerName: 'Test User',
    relevanceScore: 0.80,
    highlight: '**Projects**',
    createdAt: '2024-01-02T00:00:00Z',
    updatedAt: '2024-01-02T00:00:00Z',
  },
];

export const handlers = [
  // Auth endpoints
  http.post(`${API_BASE}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email: string; password: string };

    if (body.email === 'test@test.com' && body.password === 'Password123!') {
      return HttpResponse.json({
        token: 'mock-jwt-token',
        refreshToken: 'mock-refresh-token',
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
        user: mockUser,
      });
    }

    if (body.email === 'inactive@test.com') {
      return HttpResponse.json(
        { error: { code: 'ACCOUNT_DISABLED', message: 'Account is disabled' } },
        { status: 401 }
      );
    }

    return HttpResponse.json(
      { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } },
      { status: 401 }
    );
  }),

  http.post(`${API_BASE}/auth/refresh`, async () => {
    return HttpResponse.json({
      token: 'new-mock-jwt-token',
      refreshToken: 'new-mock-refresh-token',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
      user: mockUser,
    });
  }),

  // Folder endpoints
  http.get(`${API_BASE}/folders`, ({ request }) => {
    const url = new URL(request.url);
    const parentId = url.searchParams.get('parentId');

    let folders = mockFolders;
    if (parentId) {
      folders = mockFolders.filter((f) => f.parentId === parentId);
    } else {
      folders = mockFolders.filter((f) => f.parentId === null);
    }

    return HttpResponse.json({
      folders,
      pagination: {
        page: 1,
        perPage: 50,
        total: folders.length,
        totalPages: 1,
      },
    });
  }),

  http.get(`${API_BASE}/folders/:id`, ({ params }) => {
    const folder = mockFolders.find((f) => f.id === params.id);
    if (!folder) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Folder not found' } },
        { status: 404 }
      );
    }
    return HttpResponse.json(folder);
  }),

  http.get(`${API_BASE}/folders/:id/breadcrumb`, ({ params }) => {
    const folder = mockFolders.find((f) => f.id === params.id);
    if (!folder) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Folder not found' } },
        { status: 404 }
      );
    }

    // Build path from root to current folder
    const path = [{ id: folder.id, name: folder.name, level: 0 }];
    if (folder.parentId) {
      const parent = mockFolders.find((f) => f.id === folder.parentId);
      if (parent) {
        path.unshift({ id: parent.id, name: parent.name, level: 0 });
      }
    }
    return HttpResponse.json({ path });
  }),

  http.post(`${API_BASE}/folders`, async ({ request }) => {
    const body = (await request.json()) as { name: string; parentId?: string; color?: string };
    const newFolder = {
      id: `c0000000-0000-0000-0000-00000000000${Date.now()}`,
      name: body.name,
      parentId: body.parentId || null,
      path: '',
      owner: mockOwner,
      folderCount: 0,
      fileCount: 0,
      totalSize: 0,
      color: body.color || '#0078D4',
      metadata: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return HttpResponse.json(newFolder, { status: 201 });
  }),

  http.patch(`${API_BASE}/folders/:id`, async ({ params, request }) => {
    const folder = mockFolders.find((f) => f.id === params.id);
    if (!folder) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Folder not found' } },
        { status: 404 }
      );
    }

    const body = (await request.json()) as { name?: string; color?: string };
    return HttpResponse.json({
      ...folder,
      ...body,
      updatedAt: new Date().toISOString(),
    });
  }),

  http.delete(`${API_BASE}/folders/:id`, ({ params }) => {
    const folder = mockFolders.find((f) => f.id === params.id);
    if (!folder) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Folder not found' } },
        { status: 404 }
      );
    }
    return new HttpResponse(null, { status: 204 });
  }),

  // File endpoints
  http.get(`${API_BASE}/files`, ({ request }) => {
    const url = new URL(request.url);
    const folderId = url.searchParams.get('folderId');
    const fileType = url.searchParams.get('fileType');

    let files = mockFiles;
    if (folderId) {
      files = files.filter((f) => f.folderId === folderId);
    }
    if (fileType) {
      files = files.filter((f) => f.fileType === fileType);
    }

    return HttpResponse.json({
      files,
      totalCount: files.length,
      page: 1,
      pageSize: 20,
      totalPages: 1,
    });
  }),

  http.get(`${API_BASE}/files/folder/:folderId`, ({ params }) => {
    const files = mockFiles.filter((f) => f.folderId === params.folderId);
    return HttpResponse.json(files);
  }),

  http.get(`${API_BASE}/files/:id`, ({ params }) => {
    const file = mockFiles.find((f) => f.id === params.id);
    if (!file) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'File not found' } },
        { status: 404 }
      );
    }
    return HttpResponse.json(file);
  }),

  http.post(`${API_BASE}/files/upload`, async ({ request }) => {
    const body = (await request.json()) as { fileName: string; folderId: string; fileSize: number };

    // Validate file extension
    const ext = body.fileName.split('.').pop()?.toLowerCase();
    const allowedExtensions = ['pdf', 'doc', 'docx', 'txt', 'png', 'jpg', 'xlsx'];
    if (!ext || !allowedExtensions.includes(ext)) {
      return HttpResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: `File type '.${ext}' is not allowed` } },
        { status: 400 }
      );
    }

    // Validate file size (100MB max)
    if (body.fileSize > 100 * 1024 * 1024) {
      return HttpResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'File size exceeds maximum allowed size' } },
        { status: 400 }
      );
    }

    return HttpResponse.json({
      fileId: `f0000000-0000-0000-0000-00000000000${Date.now()}`,
      presignedUrl: 'https://minio.test/upload',
      objectKey: `${body.folderId}/${body.fileName}`,
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    });
  }),

  http.post(`${API_BASE}/files/confirm`, async ({ request }) => {
    const body = (await request.json()) as { fileId: string };
    return HttpResponse.json({
      id: body.fileId,
      name: 'uploaded-file.pdf',
      folderId: 'c0000000-0000-0000-0000-000000000001',
      fileType: 'pdf',
      fileSize: 1024,
      mimeType: 'application/pdf',
      versionNumber: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }),

  http.get(`${API_BASE}/files/:id/download`, ({ params }) => {
    const file = mockFiles.find((f) => f.id === params.id);
    if (!file) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'File not found' } },
        { status: 404 }
      );
    }
    return HttpResponse.json({
      fileId: file.id,
      fileName: file.name,
      presignedUrl: 'https://minio.test/download',
      contentType: file.mimeType,
      fileSize: file.fileSize,
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    });
  }),

  http.delete(`${API_BASE}/files/:id`, ({ params }) => {
    const file = mockFiles.find((f) => f.id === params.id);
    if (!file) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'File not found' } },
        { status: 404 }
      );
    }
    return new HttpResponse(null, { status: 204 });
  }),

  // File preview endpoint
  http.get(`${API_BASE}/files/:id/preview`, ({ params }) => {
    const file = mockFiles.find((f) => f.id === params.id);
    if (!file) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'File not found' } },
        { status: 404 }
      );
    }
    return HttpResponse.json({
      fileId: file.id,
      fileName: file.name,
      previewUrl: `https://minio.test/preview/${file.id}`,
      contentType: file.mimeType,
      fileSize: file.fileSize,
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    });
  }),

  // File versions endpoints
  http.get(`${API_BASE}/files/:id/versions`, ({ params }) => {
    const file = mockFiles.find((f) => f.id === params.id);
    if (!file) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'File not found' } },
        { status: 404 }
      );
    }

    const versions = mockFileVersions[params.id as string] || [];
    return HttpResponse.json({
      fileId: file.id,
      fileName: file.name,
      currentVersion: file.versionNumber,
      versions: versions.sort((a, b) => b.versionNumber - a.versionNumber),
    });
  }),

  http.get(`${API_BASE}/files/:id/versions/:versionNumber`, ({ params }) => {
    const file = mockFiles.find((f) => f.id === params.id);
    if (!file) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'File not found' } },
        { status: 404 }
      );
    }

    const versions = mockFileVersions[params.id as string] || [];
    const version = versions.find((v) => v.versionNumber === parseInt(params.versionNumber as string, 10));
    if (!version) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Version not found' } },
        { status: 404 }
      );
    }

    return HttpResponse.json(version);
  }),

  http.post(`${API_BASE}/files/:id/versions/:versionNumber/restore`, async ({ params, request }) => {
    const file = mockFiles.find((f) => f.id === params.id);
    if (!file) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'File not found' } },
        { status: 404 }
      );
    }

    const versions = mockFileVersions[params.id as string] || [];
    const versionToRestore = versions.find((v) => v.versionNumber === parseInt(params.versionNumber as string, 10));
    if (!versionToRestore) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Version not found' } },
        { status: 404 }
      );
    }

    const body = (await request.json()) as { comment?: string };
    const newVersionNumber = Math.max(...versions.map((v) => v.versionNumber)) + 1;

    // Add new version entry
    const newVersion = {
      id: `v0000000-0000-0000-0000-00000000000${Date.now()}`,
      fileId: params.id as string,
      versionNumber: newVersionNumber,
      fileSize: versionToRestore.fileSize,
      objectKey: `documents/${file.name}-v${newVersionNumber}`,
      contentHash: versionToRestore.contentHash,
      uploadedBy: { id: mockUser.id, fullName: mockUser.fullName },
      comment: body.comment || `Restored from version ${versionToRestore.versionNumber}`,
      createdAt: new Date().toISOString(),
    };
    versions.push(newVersion);

    // Return updated file metadata
    return HttpResponse.json({
      ...file,
      versionNumber: newVersionNumber,
      fileSize: versionToRestore.fileSize,
      updatedAt: new Date().toISOString(),
    });
  }),

  http.get(`${API_BASE}/files/:id/versions/:versionNumber/download`, ({ params }) => {
    const file = mockFiles.find((f) => f.id === params.id);
    if (!file) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'File not found' } },
        { status: 404 }
      );
    }

    const versions = mockFileVersions[params.id as string] || [];
    const version = versions.find((v) => v.versionNumber === parseInt(params.versionNumber as string, 10));
    if (!version) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Version not found' } },
        { status: 404 }
      );
    }

    return HttpResponse.json({
      fileId: file.id,
      fileName: `${file.name.split('.')[0]}-v${version.versionNumber}.${file.name.split('.').pop()}`,
      presignedUrl: `https://minio.test/download/${version.objectKey}`,
      contentType: file.mimeType,
      fileSize: version.fileSize,
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    });
  }),

  // Search endpoints
  http.get(`${API_BASE}/search`, ({ request }) => {
    const url = new URL(request.url);
    const query = url.searchParams.get('q');
    const folderId = url.searchParams.get('folderId');
    const type = url.searchParams.get('type');
    const dateFrom = url.searchParams.get('dateFrom');
    const dateTo = url.searchParams.get('dateTo');
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const perPage = parseInt(url.searchParams.get('perPage') || '20', 10);

    if (!query || query.length < 2) {
      return HttpResponse.json(
        { error: { code: 'INVALID_QUERY', message: 'Search query must be at least 2 characters' } },
        { status: 400 }
      );
    }

    // Filter results based on query and filters
    let results = mockSearchResultItems.filter((r) =>
      r.name.toLowerCase().includes(query.toLowerCase())
    );

    // Apply folder filter
    if (folderId) {
      results = results.filter((r) => r.folderId === folderId || r.id === folderId);
    }

    // Apply type filter (file type or 'folder')
    if (type) {
      if (type === 'folder') {
        results = results.filter((r) => r.resultType === 'folder');
      } else {
        results = results.filter((r) => r.fileType === type);
      }
    }

    // Apply date filters
    if (dateFrom) {
      const fromDate = new Date(dateFrom);
      results = results.filter((r) => new Date(r.createdAt) >= fromDate);
    }
    if (dateTo) {
      const toDate = new Date(dateTo);
      toDate.setHours(23, 59, 59, 999);
      results = results.filter((r) => new Date(r.createdAt) <= toDate);
    }

    // Update highlights with query match
    results = results.map((r) => ({
      ...r,
      highlight: r.name.replace(
        new RegExp(`(${query})`, 'gi'),
        '**$1**'
      ),
    }));

    // Paginate
    const totalCount = results.length;
    const totalPages = Math.ceil(totalCount / perPage);
    const startIdx = (page - 1) * perPage;
    const paginatedResults = results.slice(startIdx, startIdx + perPage);

    return HttpResponse.json({
      results: paginatedResults,
      query,
      totalCount,
      page,
      perPage,
      totalPages,
      searchTimeMs: Math.floor(Math.random() * 100) + 20,
    });
  }),

  // Permissions endpoints
  http.get(`${API_BASE}/permissions/:type/:id`, ({ params }) => {
    const key = `${params.type}:${params.id}`;
    const permissions = mockPermissions[key] || [];

    // Get folder info for context
    const folder = mockFolders.find((f) => f.id === params.id);
    const parentFolder = folder?.parentId
      ? mockFolders.find((f) => f.id === folder.parentId)
      : null;

    // Build permissions with grantee info
    const permissionsWithGrantees = permissions.map((p) => {
      const grantee =
        p.granteeType === 'user'
          ? mockUsers.find((u) => u.id === p.granteeId)
          : mockGroups.find((g) => g.id === p.granteeId);

      return {
        ...p,
        grantee: {
          id: p.granteeId,
          type: p.granteeType,
          name:
            p.granteeType === 'user'
              ? (grantee as typeof mockUsers[0])?.fullName || 'Unknown User'
              : (grantee as typeof mockGroups[0])?.name || 'Unknown Group',
          email: p.granteeType === 'user' ? (grantee as typeof mockUsers[0])?.email : undefined,
          memberCount:
            p.granteeType === 'group' ? (grantee as typeof mockGroups[0])?.memberCount : undefined,
        },
        grantedBy: {
          id: mockUser.id,
          fullName: mockUser.fullName,
        },
      };
    });

    const explicitPermissions = permissionsWithGrantees.filter((p) => !p.inherited);
    const inheritedPermissions = permissionsWithGrantees.filter((p) => p.inherited);

    return HttpResponse.json({
      resourceType: params.type,
      resourceId: params.id,
      resourceName: folder?.name || 'Unknown',
      inheritanceEnabled: params.type === 'folder' && !!parentFolder,
      parentId: parentFolder?.id || null,
      parentName: parentFolder?.name || null,
      totalPermissions: permissionsWithGrantees.length,
      explicitPermissions: explicitPermissions.length,
      inheritedPermissions: inheritedPermissions.length,
      permissions: permissionsWithGrantees,
      currentUserPermissions: ['read', 'write', 'delete', 'share', 'admin'],
      isOwner: true,
    });
  }),

  http.post(`${API_BASE}/permissions`, async ({ request }) => {
    const body = (await request.json()) as {
      resourceType: string;
      resourceId: string;
      granteeType: string;
      granteeId: string;
      permissions: string[];
    };

    const grantee =
      body.granteeType === 'user'
        ? mockUsers.find((u) => u.id === body.granteeId)
        : mockGroups.find((g) => g.id === body.granteeId);

    if (!grantee) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Grantee not found' } },
        { status: 404 }
      );
    }

    const newPermission = {
      id: `p0000000-0000-0000-0000-00000000000${Date.now()}`,
      resourceType: body.resourceType,
      resourceId: body.resourceId,
      granteeType: body.granteeType,
      granteeId: body.granteeId,
      grantee: {
        id: body.granteeId,
        type: body.granteeType,
        name:
          body.granteeType === 'user'
            ? (grantee as typeof mockUsers[0]).fullName
            : (grantee as typeof mockGroups[0]).name,
        email: body.granteeType === 'user' ? (grantee as typeof mockUsers[0]).email : undefined,
        memberCount:
          body.granteeType === 'group' ? (grantee as typeof mockGroups[0]).memberCount : undefined,
      },
      permissions: body.permissions,
      inherited: false,
      grantedBy: {
        id: mockUser.id,
        fullName: mockUser.fullName,
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Add to mock storage
    const key = `${body.resourceType}:${body.resourceId}`;
    if (!mockPermissions[key]) {
      mockPermissions[key] = [];
    }
    mockPermissions[key].push(newPermission);

    return HttpResponse.json(newPermission, { status: 201 });
  }),

  http.patch(`${API_BASE}/permissions/:id`, async ({ params, request }) => {
    const body = (await request.json()) as { permissions: string[] };

    // Find the permission across all resources
    for (const key of Object.keys(mockPermissions)) {
      const permIndex = mockPermissions[key].findIndex((p) => p.id === params.id);
      if (permIndex !== -1) {
        mockPermissions[key][permIndex] = {
          ...mockPermissions[key][permIndex],
          permissions: body.permissions,
          updatedAt: new Date().toISOString(),
        };

        const perm = mockPermissions[key][permIndex];
        const grantee =
          perm.granteeType === 'user'
            ? mockUsers.find((u) => u.id === perm.granteeId)
            : mockGroups.find((g) => g.id === perm.granteeId);

        return HttpResponse.json({
          ...perm,
          grantee: {
            id: perm.granteeId,
            type: perm.granteeType,
            name:
              perm.granteeType === 'user'
                ? (grantee as typeof mockUsers[0])?.fullName || 'Unknown'
                : (grantee as typeof mockGroups[0])?.name || 'Unknown',
            email:
              perm.granteeType === 'user' ? (grantee as typeof mockUsers[0])?.email : undefined,
            memberCount:
              perm.granteeType === 'group'
                ? (grantee as typeof mockGroups[0])?.memberCount
                : undefined,
          },
          grantedBy: {
            id: mockUser.id,
            fullName: mockUser.fullName,
          },
        });
      }
    }

    return HttpResponse.json(
      { error: { code: 'NOT_FOUND', message: 'Permission not found' } },
      { status: 404 }
    );
  }),

  http.delete(`${API_BASE}/permissions/:id`, ({ params }) => {
    // Find and remove the permission
    for (const key of Object.keys(mockPermissions)) {
      const permIndex = mockPermissions[key].findIndex((p) => p.id === params.id);
      if (permIndex !== -1) {
        mockPermissions[key].splice(permIndex, 1);
        return new HttpResponse(null, { status: 204 });
      }
    }

    return HttpResponse.json(
      { error: { code: 'NOT_FOUND', message: 'Permission not found' } },
      { status: 404 }
    );
  }),

  http.patch(`${API_BASE}/permissions/:type/:id/inheritance`, async ({ params, request }) => {
    const body = (await request.json()) as { inheritanceEnabled: boolean };

    const folder = mockFolders.find((f) => f.id === params.id);
    if (!folder) {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Resource not found' } },
        { status: 404 }
      );
    }

    // Return updated summary
    const key = `${params.type}:${params.id}`;
    const permissions = mockPermissions[key] || [];

    return HttpResponse.json({
      resourceType: params.type,
      resourceId: params.id,
      resourceName: folder.name,
      inheritanceEnabled: body.inheritanceEnabled,
      parentId: folder.parentId,
      parentName: folder.parentId
        ? mockFolders.find((f) => f.id === folder.parentId)?.name
        : null,
      totalPermissions: permissions.length,
      explicitPermissions: permissions.filter((p) => !p.inherited).length,
      inheritedPermissions: body.inheritanceEnabled
        ? permissions.filter((p) => p.inherited).length
        : 0,
      permissions: [],
      currentUserPermissions: ['read', 'write', 'delete', 'share', 'admin'],
      isOwner: true,
    });
  }),

  http.get(`${API_BASE}/permissions/grantees`, ({ request }) => {
    const url = new URL(request.url);
    const query = url.searchParams.get('q')?.toLowerCase() || '';

    const filteredUsers = mockUsers.filter(
      (u) =>
        u.fullName.toLowerCase().includes(query) || u.email.toLowerCase().includes(query)
    );

    const filteredGroups = mockGroups.filter((g) => g.name.toLowerCase().includes(query));

    return HttpResponse.json({
      users: filteredUsers,
      groups: filteredGroups,
    });
  }),
];
