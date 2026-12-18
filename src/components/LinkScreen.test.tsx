import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LinkScreen } from './LinkScreen';

describe('<LinkScreen />', () => {
  it('renders the title, subtitle and both actions', () => {
    render(<LinkScreen onCreate={vi.fn()} onJoin={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Nuestro Espacio 💕' })).toBeInTheDocument();
    expect(screen.getByText('Vincula a tu pareja para empezar')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Generar mi código' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Vincular pareja' })).toBeDisabled();
  });

  it('calls onCreate when generating a code', () => {
    const onCreate = vi.fn();
    render(<LinkScreen onCreate={onCreate} onJoin={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Generar mi código' }));
    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it('calls onJoin with the typed 6-digit code', () => {
    const onJoin = vi.fn();
    render(<LinkScreen onCreate={vi.fn()} onJoin={onJoin} />);

    fireEvent.change(screen.getByPlaceholderText('Ingresa el código de 6 dígitos'), {
      target: { value: '12-34-56' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Vincular pareja' }));
    expect(onJoin).toHaveBeenCalledWith('123456');
  });
});
