// Characterization tests: they pin the current DOM and behavior of <App />
// so that refactors (T-04) can prove nothing visible changed.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import {
  createRoomInDb,
  deletePhotoFromStorage,
  getRoom,
  updateRoomInDb,
  uploadPhoto,
} from './storage';
import type { Role, RoomData, RoomRow } from './types';

vi.mock('./storage', () => ({
  getRoom: vi.fn(async () => null),
  createRoomInDb: vi.fn(async () => ({ ok: true })),
  updateRoomInDb: vi.fn(async () => undefined),
  uploadPhoto: vi.fn(async () => null),
  deletePhotoFromStorage: vi.fn(async () => undefined),
  getPhotoPublicUrl: vi.fn((path: string) => `https://cdn.test/${path}`),
}));

// Date helpers are covered by their own tests; here they are replaced with
// deterministic fakes so snapshots do not depend on "now" or the time zone.
vi.mock('./lib/dates', () => ({
  daysSince: vi.fn((s: string) => {
    if (!s) return null;
    if (s === '2024-01-01') return 300;
    if (s === '2024-06-01') return 150;
    return 7;
  }),
  timeUntil: vi.fn((s: string) => `until(${s})`),
}));

const mockedGetRoom = vi.mocked(getRoom);
const mockedUpdateRoom = vi.mocked(updateRoomInDb);
const mockedCreateRoom = vi.mocked(createRoomInDb);
const mockedUploadPhoto = vi.mocked(uploadPhoto);
const mockedDeletePhoto = vi.mocked(deletePhotoFromStorage);

const SAMPLE: RoomData = {
  metDate: '2024-01-01',
  anniversaryDate: '2024-06-01',
  songsForHer: [{ id: 1, text: 'Song for her' }],
  songsForHim: [{ id: 2, text: 'Song for him' }],
  dates: [
    { id: 20, place: 'Later place', datetime: '2027-03-01T20:00' },
    { id: 10, place: 'Sooner place', datetime: '2027-01-01T19:30' },
  ],
  photos: [
    { id: 100, path: 'room/old.jpg', uploadedBy: 'a' },
    { id: 200, path: 'room/new.jpg', uploadedBy: 'b' },
  ],
};

function row(data: RoomData, linked: boolean, code = '123456'): RoomRow {
  return { code, data, linked, created_at: '2024-01-01T00:00:00Z' };
}

async function renderHome(role: Role, data: RoomData = SAMPLE) {
  localStorage.setItem('roomCode', '123456');
  localStorage.setItem('role', role);
  mockedGetRoom.mockResolvedValue(row(data, true));
  const utils = render(<App />);
  await screen.findByText('Nos conocimos');
  return utils;
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  mockedGetRoom.mockResolvedValue(null);
  mockedUploadPhoto.mockResolvedValue(null);
  // Local-time pieces are time-zone independent for "YYYY-MM-DDTHH:mm" strings.
  vi.spyOn(Date.prototype, 'toLocaleString').mockImplementation(function (this: Date) {
    return `local(${this.getFullYear()}-${this.getMonth() + 1}-${this.getDate()} ${this.getHours()}:${this.getMinutes()})`;
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.style.overflow = '';
});

describe('<App /> characterization: loading', () => {
  it('renders the loading screen while the saved room is being fetched', () => {
    localStorage.setItem('roomCode', '123456');
    localStorage.setItem('role', 'a');
    mockedGetRoom.mockReturnValue(new Promise(() => {}));
    const { container } = render(<App />);
    expect(container).toMatchSnapshot();
    expect(mockedGetRoom).toHaveBeenCalledWith('123456');
  });
});

describe('<App /> characterization: link screen', () => {
  it('renders the same link screen DOM when there is no saved session', async () => {
    const { container } = render(<App />);
    await screen.findByRole('button', { name: 'Generar mi código' });
    expect(container).toMatchSnapshot();
    expect(container.textContent).toBe(
      'Nuestro Espacio 💕Vincula a tu pareja para empezarGenerar mi código— o —Vincular pareja',
    );
    expect(screen.getAllByRole('button').map((b) => b.textContent?.trim())).toEqual([
      'Generar mi código',
      'Vincular pareja',
    ]);
    expect(screen.getByPlaceholderText('Ingresa el código')).toHaveValue('');
    expect(mockedGetRoom).not.toHaveBeenCalled();
  });

  it('stays on the link screen when the saved room does not exist', async () => {
    localStorage.setItem('roomCode', '999999');
    localStorage.setItem('role', 'b');
    render(<App />);
    expect(await screen.findByRole('button', { name: 'Generar mi código' })).toBeInTheDocument();
    expect(mockedGetRoom).toHaveBeenCalledWith('999999');
  });

  // T-06: the input now accepts the 8-character alphanumeric format
  // (uppercased, max 8) and still accepts legacy 6-digit codes.
  it('uppercases, keeps max 8 characters and enables join for valid codes', async () => {
    render(<App />);
    const input = await screen.findByPlaceholderText('Ingresa el código');
    const join = screen.getByRole('button', { name: 'Vincular pareja' });
    expect(join).toBeDisabled();
    expect(join).toHaveClass('btn', 'btn-disabled');

    fireEvent.change(input, { target: { value: '12a3' } });
    expect(input).toHaveValue('12A3');
    expect(join).toBeDisabled();

    fireEvent.change(input, { target: { value: '123456' } });
    expect(input).toHaveValue('123456');
    expect(join).toBeEnabled();
    expect(join).toHaveClass('btn', 'btn-blue');

    fireEvent.change(input, { target: { value: 'abcd2345xyz' } });
    expect(input).toHaveValue('ABCD2345');
    expect(join).toBeEnabled();
  });

  it('creates a room and shows the waiting screen with the generated code', async () => {
    // Every random byte is 0, which maps to the first alphabet letter.
    vi.spyOn(crypto, 'getRandomValues').mockImplementation((arr) => {
      (arr as Uint8Array).fill(0);
      return arr;
    });
    const { container } = render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Generar mi código' }));

    expect(await screen.findByText('AAAAAAAA')).toBeInTheDocument();
    expect(mockedCreateRoom).toHaveBeenCalledWith('AAAAAAAA', {
      metDate: '',
      anniversaryDate: '',
      songsForHer: [],
      songsForHim: [],
      dates: [],
      photos: [],
    });
    expect(localStorage.getItem('roomCode')).toBe('AAAAAAAA');
    expect(localStorage.getItem('role')).toBe('a');
    expect(container).toMatchSnapshot();
  });

  it('shows an error and stays on the link screen when creating the room fails', async () => {
    mockedCreateRoom.mockResolvedValueOnce({ ok: false, duplicate: false });
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Generar mi código' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos crear la sala. Revisa tu conexión e inténtalo de nuevo.',
    );
    expect(mockedCreateRoom).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Generar mi código' })).toBeEnabled();
    expect(screen.queryByText('Esperando a que se conecte...')).not.toBeInTheDocument();
    expect(localStorage.getItem('roomCode')).toBeNull();
  });

  it('alerts and stays on the link screen when the code is not found', async () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    render(<App />);
    fireEvent.change(await screen.findByPlaceholderText('Ingresa el código'), {
      target: { value: '654321' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Vincular pareja' }));

    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith('Código no encontrado. Verifica que esté bien escrito.'),
    );
    expect(mockedGetRoom).toHaveBeenCalledWith('654321');
    expect(mockedUpdateRoom).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Generar mi código' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Ingresa el código')).toHaveValue('654321');
  });

  it('joins an existing room as role b and shows home', async () => {
    render(<App />);
    fireEvent.change(await screen.findByPlaceholderText('Ingresa el código'), {
      target: { value: '654321' },
    });
    mockedGetRoom.mockResolvedValue(row(SAMPLE, false, '654321'));
    fireEvent.click(screen.getByRole('button', { name: 'Vincular pareja' }));

    expect(await screen.findByText('Nos conocimos')).toBeInTheDocument();
    expect(mockedUpdateRoom).toHaveBeenCalledWith('654321', SAMPLE, true);
    expect(localStorage.getItem('roomCode')).toBe('654321');
    expect(localStorage.getItem('role')).toBe('b');
    expect(screen.getByText('Código de vinculación: 654321')).toBeInTheDocument();
  });
});

describe('<App /> characterization: waiting screen', () => {
  it('renders the waiting screen for a saved room that is not linked yet', async () => {
    localStorage.setItem('roomCode', '123456');
    localStorage.setItem('role', 'a');
    mockedGetRoom.mockResolvedValue(row(SAMPLE, false));
    const { container } = render(<App />);
    await screen.findByText('Esperando a que se conecte...');
    expect(container).toMatchSnapshot();
  });
});

describe('<App /> characterization: home screen', () => {
  it('renders the full home DOM for role a', async () => {
    const { container } = await renderHome('a');
    expect(container).toMatchSnapshot();
  });

  it('renders the full home DOM for role b', async () => {
    const { container } = await renderHome('b');
    expect(container).toMatchSnapshot();
  });

  it('renders empty states when the room has no content', async () => {
    const { container } = await renderHome('a', {
      metDate: '',
      anniversaryDate: '',
      songsForHer: [],
      songsForHim: [],
      dates: [],
      photos: [],
    });
    expect(container).toMatchSnapshot();
  });

  it('saves the met and anniversary dates', async () => {
    const { container } = await renderHome('a');
    const [met, anniv] = Array.from(
      container.querySelectorAll<HTMLInputElement>('input[type="date"]'),
    );
    fireEvent.change(met, { target: { value: '2023-02-03' } });
    expect(met).toHaveValue('2023-02-03');
    expect(anniv).toHaveValue('2024-06-01');

    fireEvent.click(screen.getByRole('button', { name: 'Guardar fechas' }));
    await waitFor(() => expect(mockedUpdateRoom).toHaveBeenCalledTimes(1));
    expect(mockedUpdateRoom).toHaveBeenCalledWith('123456', {
      ...SAMPLE,
      metDate: '2023-02-03',
      anniversaryDate: '2024-06-01',
    });
  });

  it('adds a song with Enter into my list (role a → songsForHer)', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(5555);
    await renderHome('a');
    const input = screen.getByPlaceholderText('Nombre de la canción');
    fireEvent.change(input, { target: { value: '  New song  ' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    await waitFor(() => expect(mockedUpdateRoom).toHaveBeenCalledTimes(1));
    expect(mockedUpdateRoom).toHaveBeenCalledWith('123456', {
      ...SAMPLE,
      songsForHer: [...SAMPLE.songsForHer, { text: 'New song', id: 5555 }],
    });
    await waitFor(() => expect(input).toHaveValue(''));
    expect(screen.getByText('New song')).toBeInTheDocument();
  });

  it('adds a song with the + button into my list (role b → songsForHim)', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(6666);
    await renderHome('b');
    fireEvent.change(screen.getByPlaceholderText('Nombre de la canción'), {
      target: { value: 'Other song' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar canción' }));

    await waitFor(() => expect(mockedUpdateRoom).toHaveBeenCalledTimes(1));
    expect(mockedUpdateRoom).toHaveBeenCalledWith('123456', {
      ...SAMPLE,
      songsForHim: [...SAMPLE.songsForHim, { text: 'Other song', id: 6666 }],
    });
  });

  it('ignores blank songs', async () => {
    await renderHome('a');
    fireEvent.change(screen.getByPlaceholderText('Nombre de la canción'), {
      target: { value: '   ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar canción' }));
    await act(async () => {});
    expect(mockedUpdateRoom).not.toHaveBeenCalled();
  });

  it('removes one of my songs', async () => {
    await renderHome('a');
    fireEvent.click(screen.getByRole('button', { name: 'Quitar canción' }));
    await waitFor(() => expect(mockedUpdateRoom).toHaveBeenCalledTimes(1));
    expect(mockedUpdateRoom).toHaveBeenCalledWith('123456', { ...SAMPLE, songsForHer: [] });
    await waitFor(() =>
      expect(screen.getByText('Aún no has agregado canciones')).toBeInTheDocument(),
    );
  });

  it('adds a date only when place and datetime are filled', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(7777);
    const { container } = await renderHome('a');
    fireEvent.change(screen.getByPlaceholderText('Lugar de la cita'), {
      target: { value: ' Park ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar cita' }));
    await act(async () => {});
    expect(mockedUpdateRoom).not.toHaveBeenCalled();

    const datetime = container.querySelector<HTMLInputElement>('input[type="datetime-local"]')!;
    fireEvent.change(datetime, { target: { value: '2027-02-02T10:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar cita' }));

    await waitFor(() => expect(mockedUpdateRoom).toHaveBeenCalledTimes(1));
    expect(mockedUpdateRoom).toHaveBeenCalledWith('123456', {
      ...SAMPLE,
      dates: [...SAMPLE.dates, { place: 'Park', datetime: '2027-02-02T10:00', id: 7777 }],
    });
    await waitFor(() => expect(screen.getByPlaceholderText('Lugar de la cita')).toHaveValue(''));
    expect(datetime).toHaveValue('');
  });

  it('removes a date (first rendered is the soonest)', async () => {
    await renderHome('a');
    fireEvent.click(screen.getAllByRole('button', { name: 'quitar' })[0]);
    await waitFor(() => expect(mockedUpdateRoom).toHaveBeenCalledTimes(1));
    expect(mockedUpdateRoom).toHaveBeenCalledWith('123456', {
      ...SAMPLE,
      dates: [SAMPLE.dates[0]],
    });
  });
});

describe('<App /> characterization: gallery and lightbox', () => {
  function fileInput(container: HTMLElement) {
    return container.querySelector<HTMLInputElement>('input[type="file"]')!;
  }

  it('uploads image files and prepends them to the stored photos', async () => {
    const { container } = await renderHome('a');
    const uploaded = { id: 300, path: '123456/up.jpg', uploadedBy: 'a' as const };
    mockedUploadPhoto.mockResolvedValue(uploaded);
    const file = new File(['x'], 'up.jpg', { type: 'image/jpeg' });

    fireEvent.change(fileInput(container), { target: { files: [file] } });

    await waitFor(() => expect(mockedUpdateRoom).toHaveBeenCalledTimes(1));
    expect(mockedUploadPhoto).toHaveBeenCalledWith(file, '123456', 'a');
    expect(mockedUpdateRoom).toHaveBeenCalledWith('123456', {
      ...SAMPLE,
      photos: [uploaded, ...SAMPLE.photos],
    });
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Ver foto' })).toHaveLength(3));
    expect(screen.queryByText(/Algunas fotos/)).not.toBeInTheDocument();
  });

  it('shows the generic error for non-image files and the size error for big files', async () => {
    const { container } = await renderHome('a');
    const notImage = new File(['x'], 'doc.txt', { type: 'text/plain' });
    fireEvent.change(fileInput(container), { target: { files: [notImage] } });
    expect(
      await screen.findByText('Algunas fotos no se pudieron subir. Revisá tu conexión.'),
    ).toHaveClass('photo-error');

    const big = new File(['x'], 'big.jpg', { type: 'image/jpeg' });
    Object.defineProperty(big, 'size', { value: 10 * 1024 * 1024 + 1 });
    fireEvent.change(fileInput(container), { target: { files: [big] } });
    expect(await screen.findByText('Cada foto debe pesar menos de 10 MB.')).toBeInTheDocument();
    expect(mockedUploadPhoto).not.toHaveBeenCalled();
    expect(mockedUpdateRoom).not.toHaveBeenCalled();
  });

  it("opens the partner's photo without a delete button and closes with Escape", async () => {
    const { container } = await renderHome('a');
    // Photos render newest first: new.jpg (uploaded by b) is the first tile.
    fireEvent.click(screen.getAllByRole('button', { name: 'Ver foto' })[0]);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toMatchSnapshot();
    expect(screen.getByText('Subida por tu pareja 💗')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
    expect(container.querySelector('.lightbox')).toBeNull();
  });

  it('closes the lightbox with the close button and backdrop, not with image clicks', async () => {
    await renderHome('a');
    fireEvent.click(screen.getAllByRole('button', { name: 'Ver foto' })[0]);
    fireEvent.click(screen.getByRole('dialog').querySelector('.lightbox-img')!);
    fireEvent.click(screen.getByRole('dialog').querySelector('.lightbox-footer')!);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: 'Ver foto' })[0]);
    fireEvent.click(screen.getByRole('dialog'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('deletes my own photo from the lightbox', async () => {
    await renderHome('a');
    fireEvent.click(screen.getAllByRole('button', { name: 'Ver foto' })[1]);
    expect(screen.getByRole('dialog')).toMatchSnapshot();
    expect(screen.getByText('Subida por vos 💗')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(mockedDeletePhoto).toHaveBeenCalledWith('room/old.jpg');
    expect(mockedUpdateRoom).toHaveBeenCalledWith('123456', {
      ...SAMPLE,
      photos: [SAMPLE.photos[1]],
    });
    expect(document.body.style.overflow).toBe('');
  });
});
