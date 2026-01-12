/**
 * useJobNotifications - Hook for handling background job status notifications.
 */

import { useCallback } from 'react';
import { toast } from 'react-hot-toast';

export type JobType = 'upload' | 'download' | 'thumbnail' | 'share' | 'delete' | 'restore';
export type JobStatus = 'started' | 'progress' | 'completed' | 'failed';

interface JobNotification {
  type: JobType;
  status: JobStatus;
  message?: string;
  progress?: number;
  fileName?: string;
  error?: string;
}

const jobMessages: Record<JobType, Record<JobStatus, string>> = {
  upload: {
    started: 'Starting upload...',
    progress: 'Uploading file...',
    completed: 'File uploaded successfully',
    failed: 'Upload failed',
  },
  download: {
    started: 'Preparing download...',
    progress: 'Downloading...',
    completed: 'Download complete',
    failed: 'Download failed',
  },
  thumbnail: {
    started: 'Generating thumbnail...',
    progress: 'Processing image...',
    completed: 'Thumbnail generated',
    failed: 'Thumbnail generation failed',
  },
  share: {
    started: 'Creating share link...',
    progress: 'Generating link...',
    completed: 'Share link created',
    failed: 'Failed to create share link',
  },
  delete: {
    started: 'Deleting...',
    progress: 'Removing files...',
    completed: 'Deleted successfully',
    failed: 'Delete failed',
  },
  restore: {
    started: 'Restoring version...',
    progress: 'Processing...',
    completed: 'Version restored successfully',
    failed: 'Version restore failed',
  },
};

/**
 * Hook for showing job-related toast notifications.
 */
export function useJobNotifications() {
  const notify = useCallback((notification: JobNotification) => {
    const { type, status, message, fileName, error, progress } = notification;
    const defaultMessage = jobMessages[type]?.[status] || 'Processing...';
    const displayMessage = message || defaultMessage;
    const fullMessage = fileName ? `${displayMessage}: ${fileName}` : displayMessage;

    switch (status) {
      case 'started':
        return toast.loading(fullMessage, { id: `job-${type}` });

      case 'progress':
        if (progress !== undefined) {
          return toast.loading(`${fullMessage} (${progress}%)`, {
            id: `job-${type}`,
          });
        }
        return toast.loading(fullMessage, { id: `job-${type}` });

      case 'completed':
        return toast.success(fullMessage, { id: `job-${type}` });

      case 'failed':
        return toast.error(error || fullMessage, { id: `job-${type}` });

      default:
        return toast(fullMessage);
    }
  }, []);

  const notifyUpload = useCallback(
    (status: JobStatus, fileName?: string, progress?: number, error?: string) => {
      notify({ type: 'upload', status, fileName, progress, error });
    },
    [notify]
  );

  const notifyDownload = useCallback(
    (status: JobStatus, fileName?: string, error?: string) => {
      notify({ type: 'download', status, fileName, error });
    },
    [notify]
  );

  const notifyThumbnail = useCallback(
    (status: JobStatus, fileName?: string, error?: string) => {
      notify({ type: 'thumbnail', status, fileName, error });
    },
    [notify]
  );

  const notifyShare = useCallback(
    (status: JobStatus, error?: string) => {
      notify({ type: 'share', status, error });
    },
    [notify]
  );

  const notifyDelete = useCallback(
    (status: JobStatus, fileName?: string, error?: string) => {
      notify({ type: 'delete', status, fileName, error });
    },
    [notify]
  );

  const notifyRestore = useCallback(
    (status: JobStatus, fileName?: string, error?: string) => {
      notify({ type: 'restore', status, fileName, error });
    },
    [notify]
  );

  const dismiss = useCallback((type: JobType) => {
    toast.dismiss(`job-${type}`);
  }, []);

  const dismissAll = useCallback(() => {
    toast.dismiss();
  }, []);

  return {
    notify,
    notifyUpload,
    notifyDownload,
    notifyThumbnail,
    notifyShare,
    notifyDelete,
    notifyRestore,
    dismiss,
    dismissAll,
  };
}

export default useJobNotifications;
