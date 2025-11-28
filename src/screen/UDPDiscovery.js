import {useEffect, useRef, useCallback} from 'react';

let dgram;
try {
  dgram = require('react-native-udp');
} catch (e) {
  console.warn('react-native-udp not found.`');
  dgram = null;
}

const DEFAULT_PORT = 7777;
const BROADCAST_ADDR = '255.255.255.255';

export function useUDPDiscovery({
  port = DEFAULT_PORT,
  onMessage = () => {},
} = {}) {
  const socketRef = useRef(null);
  const announceIntervalRef = useRef(null);

  const startListening = useCallback(() => {
    if (!dgram) throw new Error('react-native-udp is required');
    if (socketRef.current) return;

    const socket = dgram.createSocket('udp4');
    socketRef.current = socket;
    socket.bind(port);

    try {
      socket.setBroadcast(true);
    } catch (err) {
      console.warn('setBroadcast not supported', err);
    }

    socket.on('message', (msg, rinfo) => {
      const text = msg.toString();
      try {
        const obj = JSON.parse(text);
        onMessage({data: obj, rinfo});
      } catch (e) {
        console.warn('Received non-json UDP packet', text);
      }
    });

    socket.on('error', err => console.warn('UDP socket error', err));
    socket.on('listening', () =>
      console.log('UDP listening on', socket.address()),
    );
  }, [port, onMessage]);

  const stopListening = useCallback(() => {
    if (!socketRef.current) return;
    try {
      socketRef.current.close();
    } catch {}
    socketRef.current = null;
  }, []);

  const startAnnouncing = useCallback(
    ({name = 'Player', data = {}, intervalMs = 2000} = {}) => {
      if (!socketRef.current)
        throw new Error('Socket not started. call startListening() first.');
      if (announceIntervalRef.current)
        clearInterval(announceIntervalRef.current);

      const payload = {type: 'announce', name, data};
      const buf = Buffer.from(JSON.stringify(payload));

      const sendOnce = () => {
        try {
          socketRef.current.send(buf, 0, buf.length, port, BROADCAST_ADDR);
        } catch (e) {
          console.warn('UDP send exception', e);
        }
      };

      sendOnce();
      announceIntervalRef.current = setInterval(sendOnce, intervalMs);
    },
    [port],
  );

  const stopAnnouncing = useCallback(() => {
    if (announceIntervalRef.current) clearInterval(announceIntervalRef.current);
    announceIntervalRef.current = null;
  }, []);

  const sendMessage = useCallback(
    obj => {
      if (!socketRef.current) throw new Error('Socket not started.');
      const buf = Buffer.from(JSON.stringify(obj));
      socketRef.current.send(buf, 0, buf.length, port, BROADCAST_ADDR, err => {
        if (err) console.warn('UDP send error', err);
      });
    },
    [port],
  );

  const destroy = useCallback(() => {
    stopAnnouncing();
    stopListening();
  }, [stopAnnouncing, stopListening]);

  useEffect(() => () => destroy(), [destroy]);

  return {
    startListening,
    stopListening,
    startAnnouncing,
    stopAnnouncing,
    sendMessage,
    destroy,
  };
}
