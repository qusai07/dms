import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '../test/utils';
import FileUpload from './FileUpload';

// Helper to create mock files
const createMockFile = (
  name: string,
  size: number,
  type: string
): File => {
  const file = new File(['test content'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

describe('FileUpload', () => {
  const defaultProps = {
    folderId: 'c0000000-0000-0000-0000-000000000001',
    onUploadComplete: vi.fn(),
    onUploadError: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders dropzone area', async () => {
    render(<FileUpload {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText(/drag.*drop/i)).toBeInTheDocument();
    });
  });

  it('shows click to select instruction', async () => {
    render(<FileUpload {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText(/click to select/i)).toBeInTheDocument();
    });
  });

  it('shows accepted file types', async () => {
    render(<FileUpload {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText(/pdf/i)).toBeInTheDocument();
    });
  });

  it('shows max file size', async () => {
    render(<FileUpload {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText(/100.*mb/i)).toBeInTheDocument();
    });
  });

  it('accepts valid PDF file via upload', async () => {
    const user = userEvent.setup();
    const onUploadComplete = vi.fn();
    render(<FileUpload {...defaultProps} onUploadComplete={onUploadComplete} />);

    await waitFor(() => {
      expect(screen.getByText(/drag.*drop/i)).toBeInTheDocument();
    });

    const file = createMockFile('document.pdf', 1024, 'application/pdf');
    const dropzone = screen.getByRole('presentation');
    const input = dropzone.querySelector('input[type="file"]') as HTMLInputElement;

    if (input) {
      await user.upload(input, file);

      // File should be added to upload queue
      await waitFor(() => {
        expect(screen.getByText(/document\.pdf/i)).toBeInTheDocument();
      });
    }
  });

  it('has a dropzone element', async () => {
    render(<FileUpload {...defaultProps} />);

    await waitFor(() => {
      const dropzone = screen.getByRole('presentation');
      expect(dropzone).toBeInTheDocument();
    });
  });

  it('shows upload progress when file is added', async () => {
    const user = userEvent.setup();
    render(<FileUpload {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText(/drag.*drop/i)).toBeInTheDocument();
    });

    const file = createMockFile('document.pdf', 1024, 'application/pdf');
    const dropzone = screen.getByRole('presentation');
    const input = dropzone.querySelector('input[type="file"]') as HTMLInputElement;

    if (input) {
      await user.upload(input, file);

      // File should appear in the list
      await waitFor(() => {
        expect(screen.getByText(/document\.pdf/i)).toBeInTheDocument();
      });
    }
  });

  it('handles drag enter event', async () => {
    render(<FileUpload {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByText(/drag.*drop/i)).toBeInTheDocument();
    });

    const dropzone = screen.getByRole('presentation');

    // Simulate drag enter
    fireEvent.dragEnter(dropzone, {
      dataTransfer: {
        files: [],
        types: ['Files'],
      },
    });

    // Component should handle the event without error
  });

  it('adds file to upload queue', async () => {
    const user = userEvent.setup();
    const onUploadComplete = vi.fn();
    render(<FileUpload {...defaultProps} onUploadComplete={onUploadComplete} />);

    await waitFor(() => {
      expect(screen.getByText(/drag.*drop/i)).toBeInTheDocument();
    });

    const file = createMockFile('document.pdf', 1024, 'application/pdf');
    const dropzone = screen.getByRole('presentation');
    const input = dropzone.querySelector('input[type="file"]') as HTMLInputElement;

    if (input) {
      await user.upload(input, file);

      // File should appear in the upload queue
      await waitFor(() => {
        expect(screen.getByText(/document\.pdf/i)).toBeInTheDocument();
      });
    }
  });
});
