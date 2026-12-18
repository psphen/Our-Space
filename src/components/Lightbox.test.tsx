import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Photo } from '../types';
import { Lightbox } from './Lightbox';

vi.mock('../storage', () => ({
  getPhotoPublicUrl: vi.fn((path: string) => `https://cdn.test/${path}`),
}));

const PHOTO: Photo = { id: 1, path: 'room/a.jpg', uploadedBy: 'a' };

describe('<Lightbox />', () => {
  it('shows my photo with a delete action', () => {
    const onDelete = vi.fn();
    render(<Lightbox photo={PHOTO} myRole="a" onClose={vi.fn()} onDelete={onDelete} />);

    expect(screen.getByRole('img', { name: 'Recuerdo de la pareja' })).toHaveAttribute(
      'src',
      'https://cdn.test/room/a.jpg',
    );
    expect(screen.getByText('Subida por vos 💗')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(onDelete).toHaveBeenCalledWith(PHOTO);
  });

  it("hides the delete action for the partner's photo", () => {
    render(<Lightbox photo={PHOTO} myRole="b" onClose={vi.fn()} onDelete={vi.fn()} />);

    expect(screen.getByText('Subida por tu pareja 💗')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument();
  });

  it('closes from the close button and the backdrop only', () => {
    const onClose = vi.fn();
    render(<Lightbox photo={PHOTO} myRole="a" onClose={onClose} onDelete={vi.fn()} />);

    fireEvent.click(screen.getByRole('img', { name: 'Recuerdo de la pareja' }));
    expect(onClose).not.toHaveBeenCalled();

    // The close button click also bubbles to the backdrop (current behavior).
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole('dialog'));
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
