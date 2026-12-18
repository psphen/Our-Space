import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LinkScreen } from './LinkScreen';

const PLACEHOLDER = 'Ingresa el código';

function codeInput() {
  return screen.getByPlaceholderText(PLACEHOLDER);
}

function joinButton() {
  return screen.getByRole('button', { name: 'Vincular pareja' });
}

describe('<LinkScreen />', () => {
  it('renders the title, subtitle and both actions', () => {
    render(<LinkScreen onCreate={vi.fn()} onJoin={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Nuestro Espacio 💕' })).toBeInTheDocument();
    expect(screen.getByText('Vincula a tu pareja para empezar')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Generar mi código' })).toBeEnabled();
    expect(joinButton()).toBeDisabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('calls onCreate when generating a code', () => {
    const onCreate = vi.fn();
    render(<LinkScreen onCreate={onCreate} onJoin={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Generar mi código' }));
    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it('disables the generate button while creating', () => {
    const onCreate = vi.fn();
    render(<LinkScreen onCreate={onCreate} onJoin={vi.fn()} creating />);

    const generate = screen.getByRole('button', { name: 'Generar mi código' });
    expect(generate).toBeDisabled();
    fireEvent.click(generate);
    expect(onCreate).not.toHaveBeenCalled();
  });

  it('shows the create error as an alert', () => {
    render(
      <LinkScreen
        onCreate={vi.fn()}
        onJoin={vi.fn()}
        createError="No pudimos crear la sala. Revisa tu conexión e inténtalo de nuevo."
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No pudimos crear la sala. Revisa tu conexión e inténtalo de nuevo.',
    );
  });

  it('configures the input for alphanumeric codes', () => {
    render(<LinkScreen onCreate={vi.fn()} onJoin={vi.fn()} />);

    const input = codeInput();
    expect(input).toHaveAttribute('inputmode', 'text');
    expect(input).toHaveAttribute('autocapitalize', 'characters');
    expect(input).toHaveAttribute('autocomplete', 'off');
    expect(input).toHaveAttribute('autocorrect', 'off');
    expect(input).toHaveAttribute('spellcheck', 'false');
    // A native maxlength would cut pasted text before spaces are stripped
    // (browsers enforce it on paste; jsdom does not), so it must not be set.
    expect(input).not.toHaveAttribute('maxlength');
  });

  it.each([
    ['a spaced code', 'abcd 2345'],
    ['leading and trailing spaces', '  abcd 2345  '],
    ['a code split in groups', 'ABCD - 2345'],
    ['a long padded paste', '   a b c d   2 3 4 5   '],
  ])('accepts a pasted code with %s', (_label, pasted) => {
    const onJoin = vi.fn();
    render(<LinkScreen onCreate={vi.fn()} onJoin={onJoin} />);

    fireEvent.change(codeInput(), { target: { value: pasted } });
    expect(codeInput()).toHaveValue('ABCD2345');
    expect(joinButton()).toBeEnabled();
    fireEvent.click(joinButton());
    expect(onJoin).toHaveBeenCalledWith('ABCD2345');
  });

  it('uppercases what the user types', () => {
    render(<LinkScreen onCreate={vi.fn()} onJoin={vi.fn()} />);

    fireEvent.change(codeInput(), { target: { value: 'abcd2345' } });
    expect(codeInput()).toHaveValue('ABCD2345');
  });

  it('strips spaces and symbols and caps at 8 characters', () => {
    render(<LinkScreen onCreate={vi.fn()} onJoin={vi.fn()} />);

    fireEvent.change(codeInput(), { target: { value: ' ab cd-23 45 99' } });
    expect(codeInput()).toHaveValue('ABCD2345');
  });

  it('enables join for a new 8-character code and sends it', () => {
    const onJoin = vi.fn();
    render(<LinkScreen onCreate={vi.fn()} onJoin={onJoin} />);

    fireEvent.change(codeInput(), { target: { value: 'abcd 2345' } });
    expect(joinButton()).toBeEnabled();
    expect(joinButton()).toHaveClass('btn', 'btn-blue');
    fireEvent.click(joinButton());
    expect(onJoin).toHaveBeenCalledWith('ABCD2345');
  });

  it('still enables join for a legacy 6-digit code and sends it', () => {
    const onJoin = vi.fn();
    render(<LinkScreen onCreate={vi.fn()} onJoin={onJoin} />);

    fireEvent.change(codeInput(), { target: { value: '12-34-56' } });
    expect(codeInput()).toHaveValue('123456');
    expect(joinButton()).toBeEnabled();
    fireEvent.click(joinButton());
    expect(onJoin).toHaveBeenCalledWith('123456');
  });

  it.each([
    ['too short', '12345'],
    ['7 digits', '1234567'],
    ['6 characters with letters', 'ABC234'],
    ['7 characters', 'ABCD234'],
    ['8 characters with an ambiguous O', 'ABCD234O'],
    ['8 characters with an ambiguous 1', 'ABCD2341'],
  ])('keeps join disabled for an invalid code (%s)', (_label, value) => {
    const onJoin = vi.fn();
    render(<LinkScreen onCreate={vi.fn()} onJoin={onJoin} />);

    fireEvent.change(codeInput(), { target: { value } });
    expect(joinButton()).toBeDisabled();
    expect(joinButton()).toHaveClass('btn', 'btn-disabled');
    fireEvent.click(joinButton());
    expect(onJoin).not.toHaveBeenCalled();
  });
});
