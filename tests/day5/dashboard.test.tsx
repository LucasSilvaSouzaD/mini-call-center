// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CallCenter } from '../../web/call-center.js';

/** Um servidor de mentira que guarda as conexões abertas. / A fake server that keeps the open connections. */
class FakeSocket {
  static open: FakeSocket[] = [];
  onopen?: () => void;
  onmessage?: (message: { data: string }) => void;
  onclose?: () => void;
  constructor() {
    FakeSocket.open.push(this);
  }
  close() {
    FakeSocket.open = FakeSocket.open.filter((socket) => socket !== this);
    this.onclose?.();
  }
}

beforeEach(() => {
  FakeSocket.open = [];
  vi.stubGlobal('WebSocket', FakeSocket);
  vi.stubGlobal('fetch', async () => ({ ok: false }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const serverSends = (event: object) =>
  act(async () => FakeSocket.open.forEach((socket) => socket.onmessage?.({ data: JSON.stringify(event) })));

describe('5.6 live dashboard', () => {
  it('mostra cada aviso uma vez só, também no StrictMode | shows each event only once, also in StrictMode', async () => {
    render(<CallCenter />, { wrapper: StrictMode });
    await serverSends({ type: 'call.answered', callId: 'abc12345' });
    expect(screen.getAllByText(/abc12345/), 'linhas na tela / lines on the screen').toHaveLength(1);
  });

  it('sair da tela fecha a conexão | leaving the screen closes the connection', async () => {
    const { unmount } = render(<CallCenter />, { wrapper: StrictMode });
    unmount();
    expect(FakeSocket.open.length, 'conexões abertas / open connections').toBe(0);
  });
});
