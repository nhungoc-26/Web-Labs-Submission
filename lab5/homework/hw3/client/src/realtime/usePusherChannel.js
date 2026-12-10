import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { acquireChannel, getPusher, releaseChannel } from './pusherClient.js';

/**
 * Leak-free subscription hook.
 *  - The handler is kept in a ref, so a new handler on every render
 *    (e.g. after each of 20+ messages) does NOT rebind or resubscribe.
 *  - The effect depends only on (channelName, eventName, enabled), and its
 *    cleanup unbinds exactly the listener it bound and releases the channel.
 */
export function usePusherChannel(channelName, eventName, handler, { enabled = true } = {}) {
  const handlerRef = useRef(handler);
  useLayoutEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    if (!enabled || !channelName) return;
    const channel = acquireChannel(channelName);
    const listener = data => handlerRef.current(data);
    channel.bind(eventName, listener);
    return () => {
      channel.unbind(eventName, listener);
      releaseChannel(channelName);
    };
  }, [channelName, eventName, enabled]);
}

/** Connection state of the singleton socket (for the status chip). */
export function useConnectionState(enabled = true) {
  const [state, setState] = useState('initialized');
  useEffect(() => {
    if (!enabled) return;
    const conn = getPusher().connection;
    setState(conn.state);
    const onChange = ({ current }) => setState(current);
    conn.bind('state_change', onChange);
    return () => conn.unbind('state_change', onChange);
  }, [enabled]);
  return state;
}
