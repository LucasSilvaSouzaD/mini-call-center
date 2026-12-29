import { useEffect, useRef, useState } from 'react';

export interface LiveEvent {
  type: string;
  callId: string;
}

/**
 * Um hook: abre o WebSocket e entrega cada aviso do servidor para `onEvent`.
 * A hook: opens the WebSocket and hands every server event to `onEvent`.
 */
export function useLiveCalls(onEvent: (event: LiveEvent) => void): boolean {
  const [connected, setConnected] = useState(false);
  const latest = useRef(onEvent);
  useEffect(() => {
    latest.current = onEvent;
  });

  useEffect(() => {
    let wait = 1_000;

    function connect() {
      const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
      const socket = new WebSocket(`${protocol}://${location.host}/live`);
      socket.onopen = () => {
        wait = 1_000;
        setConnected(true);
      };
      socket.onmessage = ({ data }) => latest.current(JSON.parse(data) as LiveEvent);
      // O navegador não reconecta sozinho. / The browser does not reconnect by itself.
      socket.onclose = () => {
        setConnected(false);
        setTimeout(connect, wait);
        wait = Math.min(wait * 2, 15_000);
      };
    }
    connect();
  }, []);

  return connected;
}
