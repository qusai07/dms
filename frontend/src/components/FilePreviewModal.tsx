/**
 * FilePreviewModal - Modal for previewing files with version history.
 */

import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Document, Page, pdfjs } from 'react-pdf';
import {
  getPreviewUrl,
  getFileVersions,
  restoreFileVersion,
  getVersionDownloadUrl,
  getDownloadUrl,
} from '../services/fileService';
import type {
  FileMetadata,
  FileVersion,
  PreviewType,
} from '../types/file';
import { getPreviewType, formatFileSize } from '../types/file';
import { toast } from 'react-hot-toast';

// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`;

interface FilePreviewModalProps {
  file: FileMetadata;
  isOpen: boolean;
  onClose: () => void;
  onFileUpdated?: () => void;
}

export function FilePreviewModal({
  file,
  isOpen,
  onClose,
  onFileUpdated,
}: FilePreviewModalProps) {
  const queryClient = useQueryClient();
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.0);
  const [showVersionHistory, setShowVersionHistory] = useState<boolean>(false);
  const [restoringVersion, setRestoringVersion] = useState<number | null>(null);

  const previewType: PreviewType = getPreviewType(file.mimeType);

  // Fetch preview URL
  const { data: previewData, isLoading: isLoadingPreview } = useQuery({
    queryKey: ['filePreview', file.id],
    queryFn: () => getPreviewUrl(file.id),
    enabled: isOpen && previewType !== 'unsupported',
  });

  // Fetch version history
  const { data: versionsData, isLoading: isLoadingVersions } = useQuery({
    queryKey: ['fileVersions', file.id],
    queryFn: () => getFileVersions(file.id),
    enabled: isOpen,
  });

  // Restore version mutation
  const restoreMutation = useMutation({
    mutationFn: ({ versionNumber }: { versionNumber: number }) =>
      restoreFileVersion(file.id, versionNumber),
    onSuccess: () => {
      toast.success('Version restored successfully');
      queryClient.invalidateQueries({ queryKey: ['fileVersions', file.id] });
      queryClient.invalidateQueries({ queryKey: ['filePreview', file.id] });
      queryClient.invalidateQueries({ queryKey: ['files'] });
      setRestoringVersion(null);
      onFileUpdated?.();
    },
    onError: (error: Error) => {
      toast.error(`Failed to restore version: ${error.message}`);
      setRestoringVersion(null);
    },
  });

  const handleDownload = useCallback(async () => {
    try {
      const downloadData = await getDownloadUrl(file.id);
      window.open(downloadData.presignedUrl, '_blank');
    } catch (error) {
      toast.error('Failed to get download URL');
    }
  }, [file.id]);

  const handleVersionDownload = useCallback(async (versionNumber: number) => {
    try {
      const downloadData = await getVersionDownloadUrl(file.id, versionNumber);
      window.open(downloadData.presignedUrl, '_blank');
    } catch (error) {
      toast.error('Failed to get version download URL');
    }
  }, [file.id]);

  const handleRestoreVersion = useCallback((versionNumber: number) => {
    if (window.confirm(`Are you sure you want to restore version ${versionNumber}? This will create a new version.`)) {
      setRestoringVersion(versionNumber);
      restoreMutation.mutate({ versionNumber });
    }
  }, [restoreMutation]);

  const onDocumentLoadSuccess = useCallback(({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    setCurrentPage(1);
  }, []);

  const goToPreviousPage = useCallback(() => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  }, []);

  const goToNextPage = useCallback(() => {
    setCurrentPage((prev) => Math.min(prev + 1, numPages));
  }, [numPages]);

  const zoomIn = useCallback(() => {
    setScale((prev) => Math.min(prev + 0.25, 3.0));
  }, []);

  const zoomOut = useCallback(() => {
    setScale((prev) => Math.max(prev - 0.25, 0.5));
  }, []);

  const resetZoom = useCallback(() => {
    setScale(1.0);
  }, []);

  if (!isOpen) return null;

  const renderPreview = () => {
    if (isLoadingPreview) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      );
    }

    if (previewType === 'unsupported' || !previewData) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-gray-500">
          <svg className="w-16 h-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p className="text-lg font-medium">Preview not available</p>
          <p className="text-sm mt-1">Download to view this file</p>
          <button
            onClick={handleDownload}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Download File
          </button>
        </div>
      );
    }

    switch (previewType) {
      case 'pdf':
        return (
          <div className="flex flex-col items-center h-full overflow-auto">
            <Document
              file={previewData.previewUrl}
              onLoadSuccess={onDocumentLoadSuccess}
              loading={
                <div className="flex items-center justify-center h-64">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              }
              error={
                <div className="text-red-500 p-4">Failed to load PDF</div>
              }
            >
              <Page
                pageNumber={currentPage}
                scale={scale}
                renderTextLayer={false}
                renderAnnotationLayer={false}
              />
            </Document>
          </div>
        );

      case 'image':
        return (
          <div className="flex items-center justify-center h-full overflow-auto p-4">
            <img
              src={previewData.previewUrl}
              alt={file.name}
              style={{ transform: `scale(${scale})`, transformOrigin: 'center' }}
              className="max-w-full max-h-full object-contain transition-transform"
            />
          </div>
        );

      case 'video':
        return (
          <div className="flex items-center justify-center h-full p-4">
            <video
              src={previewData.previewUrl}
              controls
              className="max-w-full max-h-full"
              style={{ maxHeight: '100%' }}
            >
              Your browser does not support the video tag.
            </video>
          </div>
        );

      case 'text':
        return (
          <div className="h-full overflow-auto p-4">
            <TextPreview url={previewData.previewUrl} />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black bg-opacity-75 transition-opacity"
        onClick={onClose}
      />

      {/* Modal Content */}
      <div className="absolute inset-4 md:inset-8 bg-white rounded-lg shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50">
          <div className="flex items-center gap-3 min-w-0">
            <h2 className="text-lg font-semibold text-gray-900 truncate">
              {file.name}
            </h2>
            <span className="px-2 py-0.5 text-xs bg-gray-200 text-gray-600 rounded">
              v{file.versionNumber}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded-lg transition-colors"
              title="Download"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            </button>
            <button
              onClick={() => setShowVersionHistory(!showVersionHistory)}
              className={`p-2 rounded-lg transition-colors ${
                showVersionHistory
                  ? 'bg-blue-100 text-blue-600'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
              }`}
              title="Version History"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded-lg transition-colors"
              title="Close"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Preview Area */}
          <div className="flex-1 flex flex-col bg-gray-100 overflow-hidden">
            {/* Preview Controls */}
            {(previewType === 'pdf' || previewType === 'image') && previewData && (
              <div className="flex items-center justify-center gap-2 p-2 bg-gray-200 border-b">
                {previewType === 'pdf' && numPages > 1 && (
                  <>
                    <button
                      onClick={goToPreviousPage}
                      disabled={currentPage <= 1}
                      className="p-1 rounded hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    <span className="text-sm text-gray-600">
                      Page {currentPage} of {numPages}
                    </span>
                    <button
                      onClick={goToNextPage}
                      disabled={currentPage >= numPages}
                      className="p-1 rounded hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                    <div className="w-px h-5 bg-gray-400 mx-2" />
                  </>
                )}
                <button
                  onClick={zoomOut}
                  disabled={scale <= 0.5}
                  className="p-1 rounded hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Zoom Out"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM13 10H7" />
                  </svg>
                </button>
                <button
                  onClick={resetZoom}
                  className="px-2 py-1 text-sm text-gray-600 hover:bg-gray-300 rounded"
                >
                  {Math.round(scale * 100)}%
                </button>
                <button
                  onClick={zoomIn}
                  disabled={scale >= 3.0}
                  className="p-1 rounded hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Zoom In"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                  </svg>
                </button>
              </div>
            )}

            {/* Preview Content */}
            <div className="flex-1 overflow-auto">
              {renderPreview()}
            </div>
          </div>

          {/* Sidebar */}
          {showVersionHistory && (
            <div className="w-80 border-l bg-white flex flex-col overflow-hidden">
              {/* File Info */}
              <div className="p-4 border-b">
                <h3 className="text-sm font-semibold text-gray-900 mb-3">File Details</h3>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Size</dt>
                    <dd className="text-gray-900">{formatFileSize(file.fileSize)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Type</dt>
                    <dd className="text-gray-900">{file.mimeType || 'Unknown'}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Owner</dt>
                    <dd className="text-gray-900">{file.ownerName || 'Unknown'}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Created</dt>
                    <dd className="text-gray-900">
                      {new Date(file.createdAt).toLocaleDateString()}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Modified</dt>
                    <dd className="text-gray-900">
                      {new Date(file.updatedAt).toLocaleDateString()}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Version History */}
              <div className="flex-1 overflow-auto">
                <div className="p-4">
                  <h3 className="text-sm font-semibold text-gray-900 mb-3">Version History</h3>
                  {isLoadingVersions ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                    </div>
                  ) : versionsData?.versions.length === 0 ? (
                    <p className="text-sm text-gray-500 py-4 text-center">
                      No version history available
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {versionsData?.versions.map((version: FileVersion) => (
                        <li
                          key={version.id}
                          className={`p-3 rounded-lg border ${
                            version.versionNumber === file.versionNumber
                              ? 'border-blue-300 bg-blue-50'
                              : 'border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium text-sm">
                              Version {version.versionNumber}
                              {version.versionNumber === file.versionNumber && (
                                <span className="ml-2 text-xs text-blue-600">(Current)</span>
                              )}
                            </span>
                            <span className="text-xs text-gray-500">
                              {formatFileSize(version.fileSize)}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 mb-1">
                            {version.uploadedBy.fullName}
                          </p>
                          <p className="text-xs text-gray-400">
                            {new Date(version.createdAt).toLocaleString()}
                          </p>
                          {version.comment && (
                            <p className="text-xs text-gray-600 mt-1 italic">
                              "{version.comment}"
                            </p>
                          )}
                          {version.versionNumber !== file.versionNumber && (
                            <div className="flex gap-2 mt-2">
                              <button
                                onClick={() => handleVersionDownload(version.versionNumber)}
                                className="text-xs text-blue-600 hover:text-blue-800"
                              >
                                Download
                              </button>
                              <button
                                onClick={() => handleRestoreVersion(version.versionNumber)}
                                disabled={restoringVersion !== null}
                                className="text-xs text-green-600 hover:text-green-800 disabled:opacity-50"
                              >
                                {restoringVersion === version.versionNumber
                                  ? 'Restoring...'
                                  : 'Restore'}
                              </button>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Text preview component - fetches and displays text content.
 */
function TextPreview({ url }: { url: string }) {
  const { data: content, isLoading, error } = useQuery({
    queryKey: ['textPreview', url],
    queryFn: async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to load text');
      return response.text();
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return <div className="text-red-500">Failed to load text content</div>;
  }

  return (
    <pre className="text-sm text-gray-800 whitespace-pre-wrap font-mono bg-white p-4 rounded border">
      {content}
    </pre>
  );
}

export default FilePreviewModal;
