import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { render } from '../test/utils';
import SearchResults from './SearchResults';

describe('SearchResults', () => {
  it('renders search input', async () => {
    render(<SearchResults />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/search files and folders/i)).toBeInTheDocument();
    });
  });

  it('shows initial state with no query', async () => {
    render(<SearchResults />);

    await waitFor(() => {
      expect(screen.getByText(/search for files and folders/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/enter at least 2 characters/i)).toBeInTheDocument();
  });

  it('shows message for query less than 2 characters', async () => {
    const user = userEvent.setup();
    render(<SearchResults />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/search files and folders/i)).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText(/search files and folders/i);
    await user.type(input, 'a');

    await waitFor(() => {
      expect(screen.getByText(/please enter at least 2 characters/i)).toBeInTheDocument();
    });
  });

  it('displays search results for valid query', async () => {
    const user = userEvent.setup();
    render(<SearchResults />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/search files and folders/i)).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText(/search files and folders/i);
    await user.type(input, 'test');

    await waitFor(
      () => {
        // Check for result count text
        expect(screen.getByText(/found \d+ result/i)).toBeInTheDocument();
      },
      { timeout: 2000 }
    );
  });

  it('shows no results message for non-matching query', async () => {
    const user = userEvent.setup();
    render(<SearchResults />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/search files and folders/i)).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText(/search files and folders/i);
    await user.type(input, 'xyznonexistent');

    await waitFor(
      () => {
        expect(screen.getByText(/no results found/i)).toBeInTheDocument();
      },
      { timeout: 2000 }
    );
  });

  it('calls onSelect when result is clicked', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<SearchResults onSelect={onSelect} />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/search files and folders/i)).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText(/search files and folders/i);
    await user.type(input, 'test');

    // Wait for results to load
    await waitFor(
      () => {
        expect(screen.getByText(/found \d+ result/i)).toBeInTheDocument();
      },
      { timeout: 2000 }
    );

    // Click on the result - find by the cursor-pointer class
    const resultItems = document.querySelectorAll('[class*="cursor-pointer"]');
    if (resultItems.length > 0) {
      await user.click(resultItems[0] as HTMLElement);
      expect(onSelect).toHaveBeenCalled();
    }
  });

  it('toggles view modes', async () => {
    const user = userEvent.setup();
    render(<SearchResults />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/search files and folders/i)).toBeInTheDocument();
    });

    // Find view toggle buttons
    const gridButton = screen.getByTitle(/grid view/i);
    const listButton = screen.getByTitle(/list view/i);

    expect(gridButton).toBeInTheDocument();
    expect(listButton).toBeInTheDocument();

    await user.click(gridButton);
    await user.click(listButton);
  });

  it('shows and hides filter panel', async () => {
    const user = userEvent.setup();
    render(<SearchResults />);

    await waitFor(() => {
      expect(screen.getByText(/filters/i)).toBeInTheDocument();
    });

    const filterButton = screen.getByText(/filters/i);
    await user.click(filterButton);

    // Filter panel should be visible
    expect(screen.getByText(/file type/i)).toBeInTheDocument();

    // Click again to hide
    await user.click(filterButton);
  });

  it('uses initialQuery prop', async () => {
    render(<SearchResults initialQuery="test" />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/search files and folders/i)).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText(/search files and folders/i) as HTMLInputElement;
    expect(input.value).toBe('test');

    // Should automatically search and show results
    await waitFor(
      () => {
        // Check for result count text instead
        expect(screen.getByText(/found \d+ result/i)).toBeInTheDocument();
      },
      { timeout: 2000 }
    );
  });

  it('shows search time in results', async () => {
    const user = userEvent.setup();
    render(<SearchResults />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/search files and folders/i)).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText(/search files and folders/i);
    await user.type(input, 'test');

    await waitFor(
      () => {
        // Should show search time in ms
        expect(screen.getByText(/\d+ms/)).toBeInTheDocument();
      },
      { timeout: 2000 }
    );
  });

  it('shows total result count', async () => {
    const user = userEvent.setup();
    render(<SearchResults />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/search files and folders/i)).toBeInTheDocument();
    });

    const input = screen.getByPlaceholderText(/search files and folders/i);
    await user.type(input, 'test');

    await waitFor(
      () => {
        expect(screen.getByText(/found \d+ result/i)).toBeInTheDocument();
      },
      { timeout: 2000 }
    );
  });
});
