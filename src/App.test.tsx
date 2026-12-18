import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { getRoom } from './storage';

// Replace the storage module entirely so no Supabase client is created
// and no network request can happen.
vi.mock('./storage', () => ({
  getRoom: vi.fn(async () => null),
  createRoomInDb: vi.fn(async () => ({ ok: true })),
  updateRoomInDb: vi.fn(async () => undefined),
  uploadPhoto: vi.fn(async () => null),
  deletePhotoFromStorage: vi.fn(async () => undefined),
  getPhotoPublicUrl: vi.fn((path: string) => path),
}));

describe('<App />', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('shows the link screen when there is no saved session', async () => {
    render(<App />);

    expect(
      await screen.findByRole('button', { name: 'Generar mi código' }),
    ).toBeInTheDocument();
    expect(getRoom).not.toHaveBeenCalled();
  });
});
