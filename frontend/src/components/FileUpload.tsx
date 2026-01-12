/**
 * FileUpload component with drag & drop, progress tracking, and MinIO integration.
 * Features:
 * - Multi-file upload with validation
 * - Drag and drop support
 * - Upload progress bars
 * - Direct upload to MinIO using presigned URLs
 * - Success/failure notifications
 * - Dark mode support
 */

import React, { useCallback, useState } from 'react';
import { useDropzone, FileRejection } from 'react-dropzone';
import { v4 as uuidv4 } from 'uuid';
import { initiateUpload, uploadToPresignedUrl, confirmUpload } from '../services/fileService';
import type { UploadingFile, UploadStatus, FileMetadata } from '../types/file';
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE,
  formatFileSize,
  getFileTypeFromExtension,
} from '../types/file';

interface FileUploadProps {
  folderId: string;
  onUploadComplete?: (file: FileMetadata) => void;
  onUploadError?: (fileName: string, error: string) => void;
  maxFiles?: number;
  className?: string;
}

const FileUpload: React.FC<FileUploadProps> = ({
  folderId,
  onUploadComplete,
  onUploadError,
  maxFiles = 10,
  className = '',
}) => {
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);

  const updateFileStatus = useCallback(
    (id: string, updates: Partial<UploadingFile>) => {
      setUploadingFiles((prev) =>
        prev.map((f) => (f.id === id ? { ...f, ...updates } : f))
      );
    },
    []
  );

  const uploadFile = useCallback(
    async (uploadingFile: UploadingFile) => {
      const { id, file } = uploadingFile;

      try {
        // Step 1: Get presigned URL
        updateFileStatus(id, { status: 'uploading', progress: 0 });

        const uploadResponse = await initiateUpload({
          fileName: file.name,
          folderId,
          fileSize: file.size,
          contentType: file.type || 'application/octet-stream',
        });

        updateFileStatus(id, { fileId: uploadResponse.fileId });

        // Step 2: Upload to MinIO with progress tracking
        await uploadToPresignedUrl(
          uploadResponse.presignedUrl,
          file,
          (progress) => {
            updateFileStatus(id, { progress });
          },
          uploadingFile.abortController?.signal
        );

        // Step 3: Confirm upload
        updateFileStatus(id, { status: 'confirming', progress: 100 });

        const metadata = await confirmUpload({
          fileId: uploadResponse.fileId,
        });

        updateFileStatus(id, { status: 'completed' });
        onUploadComplete?.(metadata);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Upload failed';

        if (errorMessage === 'Upload cancelled') {
          updateFileStatus(id, { status: 'cancelled', error: errorMessage });
        } else {
          updateFileStatus(id, { status: 'error', error: errorMessage });
          onUploadError?.(file.name, errorMessage);
        }
      }
    },
    [folderId, updateFileStatus, onUploadComplete, onUploadError]
  );

  const onDrop = useCallback(
    (acceptedFiles: File[], rejectedFiles: FileRejection[]) => {
      // Handle rejected files
      rejectedFiles.forEach((rejection) => {
        const errors = rejection.errors.map((e) => e.message).join(', ');
        onUploadError?.(rejection.file.name, errors);
      });

      // Create uploading file objects
      const newUploadingFiles: UploadingFile[] = acceptedFiles.map((file) => ({
        id: uuidv4(),
        file,
        name: file.name,
        size: file.size,
        type: file.type,
        progress: 0,
        status: 'pending' as UploadStatus,
        abortController: new AbortController(),
      }));

      setUploadingFiles((prev) => [...prev, ...newUploadingFiles]);

      // Start uploading each file
      newUploadingFiles.forEach((uploadingFile) => {
        uploadFile(uploadingFile);
      });
    },
    [uploadFile, onUploadError]
  );

  const cancelUpload = useCallback((id: string) => {
    setUploadingFiles((prev) => {
      const file = prev.find((f) => f.id === id);
      if (file?.abortController) {
        file.abortController.abort();
      }
      return prev;
    });
  }, []);

  const removeFile = useCallback((id: string) => {
    setUploadingFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const clearCompleted = useCallback(() => {
    setUploadingFiles((prev) =>
      prev.filter((f) => f.status !== 'completed' && f.status !== 'cancelled')
    );
  }, []);

  const { getRootProps, getInputProps, isDragActive, isDragReject } =
    useDropzone({
      onDrop,
      accept: ALLOWED_MIME_TYPES.reduce(
        (acc, mime) => ({ ...acc, [mime]: [] }),
        {}
      ),
      maxSize: MAX_FILE_SIZE,
      maxFiles,
      multiple: true,
    });

  const hasCompletedOrCancelled = uploadingFiles.some(
    (f) => f.status === 'completed' || f.status === 'cancelled'
  );

  return (
    <div className={className}>
      {/* Dropzone Area */}
      <div
        {...getRootProps()}
        className={`
          relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer
          transition-colors duration-200 ease-in-out
          ${isDragActive && !isDragReject ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30' : ''}
          ${isDragReject ? 'border-red-500 bg-red-50 dark:bg-red-900/30' : ''}
          ${!isDragActive ? 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800' : ''}
        `}
      >
        <input {...getInputProps()} />

        <div className="flex flex-col items-center">
          {/* Upload Icon */}
          <svg
            className={`w-12 h-12 mb-4 ${isDragReject ? 'text-red-400' : 'text-gray-400'}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>

          {isDragActive ? (
            isDragReject ? (
              <p className="text-red-600 dark:text-red-400 font-medium">
                Some files are not allowed
              </p>
            ) : (
              <p className="text-blue-600 dark:text-blue-400 font-medium">Drop files here...</p>
            )
          ) : (
            <>
              <p className="text-gray-700 dark:text-gray-200 font-medium">
                Drag & drop files here, or click to select
              </p>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Max {formatFileSize(MAX_FILE_SIZE)} per file
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                Supported: PDF, Office docs, images, videos, archives
              </p>
            </>
          )}
        </div>
      </div>

      {/* File List */}
      {uploadingFiles.length > 0 && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Uploads ({uploadingFiles.length})
            </h4>
            {hasCompletedOrCancelled && (
              <button
                onClick={clearCompleted}
                className="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                Clear completed
              </button>
            )}
          </div>

          <div className="space-y-2">
            {uploadingFiles.map((file) => (
              <FileUploadItem
                key={file.id}
                file={file}
                onCancel={() => cancelUpload(file.id)}
                onRemove={() => removeFile(file.id)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface FileUploadItemProps {
  file: UploadingFile;
  onCancel: () => void;
  onRemove: () => void;
}

const FileUploadItem: React.FC<FileUploadItemProps> = ({
  file,
  onCancel,
  onRemove,
}) => {
  const fileType = getFileTypeFromExtension(file.name);

  const statusConfig: Record<
    UploadStatus,
    { color: string; bgColor: string; text: string }
  > = {
    pending: { color: 'text-gray-500 dark:text-gray-400', bgColor: 'bg-gray-100 dark:bg-gray-800', text: 'Waiting...' },
    uploading: { color: 'text-blue-500 dark:text-blue-400', bgColor: 'bg-blue-100 dark:bg-blue-900/30', text: `${file.progress}%` },
    confirming: { color: 'text-yellow-500 dark:text-yellow-400', bgColor: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'Confirming...' },
    completed: { color: 'text-green-500 dark:text-green-400', bgColor: 'bg-green-100 dark:bg-green-900/30', text: 'Completed' },
    error: { color: 'text-red-500 dark:text-red-400', bgColor: 'bg-red-100 dark:bg-red-900/30', text: 'Failed' },
    cancelled: { color: 'text-gray-500 dark:text-gray-400', bgColor: 'bg-gray-100 dark:bg-gray-800', text: 'Cancelled' },
  };

  const status = statusConfig[file.status];

  return (
    <div className={`flex items-center p-3 rounded-lg ${status.bgColor}`}>
      {/* File Type Icon */}
      <div className="flex-shrink-0 mr-3">
        <FileTypeIcon type={fileType} />
      </div>

      {/* File Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{file.name}</p>
        <div className="flex items-center mt-1">
          <span className="text-xs text-gray-500 dark:text-gray-400">{formatFileSize(file.size)}</span>
          {file.error && (
            <span className="ml-2 text-xs text-red-600 dark:text-red-400 truncate">
              {file.error}
            </span>
          )}
        </div>

        {/* Progress Bar */}
        {(file.status === 'uploading' || file.status === 'confirming') && (
          <div className="mt-2 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
            <div
              className="bg-blue-600 dark:bg-blue-500 h-1.5 rounded-full transition-all duration-300"
              style={{ width: `${file.progress}%` }}
            />
          </div>
        )}
      </div>

      {/* Status & Actions */}
      <div className="flex items-center ml-4 space-x-2">
        <span className={`text-xs font-medium ${status.color}`}>
          {status.text}
        </span>

        {(file.status === 'uploading' || file.status === 'pending') && (
          <button
            onClick={onCancel}
            className="p-1 text-gray-400 hover:text-red-500 dark:text-gray-500 dark:hover:text-red-400 transition-colors"
            title="Cancel upload"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}

        {(file.status === 'completed' || file.status === 'error' || file.status === 'cancelled') && (
          <button
            onClick={onRemove}
            className="p-1 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors"
            title="Remove from list"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
};

interface FileTypeIconProps {
  type: string;
}

const FileTypeIcon: React.FC<FileTypeIconProps> = ({ type }) => {
  const iconClass = 'w-8 h-8';

  const icons: Record<string, React.ReactNode> = {
    pdf: (
      <svg className={`${iconClass} text-red-500`} fill="currentColor" viewBox="0 0 24 24">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-1 2l5 5h-5V4zM8.5 13h1c.55 0 1 .45 1 1v1c0 .55-.45 1-1 1h-.5v1.5H8V13h.5zm3 0h1c.55 0 1 .45 1 1v2.5c0 .55-.45 1-1 1h-1c-.55 0-1-.45-1-1V14c0-.55.45-1 1-1zm3 0h2v1h-1.5v1h1v1h-1v1.5H14V13z" />
      </svg>
    ),
    document: (
      <svg className={`${iconClass} text-blue-500`} fill="currentColor" viewBox="0 0 24 24">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-1 2l5 5h-5V4zM8 12h8v2H8v-2zm0 4h8v2H8v-2z" />
      </svg>
    ),
    spreadsheet: (
      <svg className={`${iconClass} text-green-500`} fill="currentColor" viewBox="0 0 24 24">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-1 2l5 5h-5V4zM8 12h2v2H8v-2zm4 0h2v2h-2v-2zm-4 4h2v2H8v-2zm4 0h2v2h-2v-2z" />
      </svg>
    ),
    presentation: (
      <svg className={`${iconClass} text-orange-500`} fill="currentColor" viewBox="0 0 24 24">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-1 2l5 5h-5V4zM9 12h6l-3 6-3-6z" />
      </svg>
    ),
    image: (
      <svg className={`${iconClass} text-purple-500`} fill="currentColor" viewBox="0 0 24 24">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-1 2l5 5h-5V4zM6 20V4h7v5h5v11H6zm8-5.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm-6 4l2-2.5 1.5 2 2.5-3 3.5 4.5H8v-1z" />
      </svg>
    ),
    video: (
      <svg className={`${iconClass} text-pink-500`} fill="currentColor" viewBox="0 0 24 24">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-1 2l5 5h-5V4zM9 12l6 4-6 4V12z" />
      </svg>
    ),
    archive: (
      <svg className={`${iconClass} text-yellow-600`} fill="currentColor" viewBox="0 0 24 24">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-1 2l5 5h-5V4zM10 9h1v2h-1V9zm0 3h1v2h-1v-2zm0 3h1v2h-1v-2zm2-6h1v2h-1V9zm0 3h1v2h-1v-2zm0 3h1v2h-1v-2z" />
      </svg>
    ),
    text: (
      <svg className={`${iconClass} text-gray-500`} fill="currentColor" viewBox="0 0 24 24">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-1 2l5 5h-5V4zM8 12h8v2H8v-2zm0 4h5v2H8v-2z" />
      </svg>
    ),
    other: (
      <svg className={`${iconClass} text-gray-400`} fill="currentColor" viewBox="0 0 24 24">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-1 2l5 5h-5V4z" />
      </svg>
    ),
  };

  return <>{icons[type] || icons.other}</>;
};

export default FileUpload;
