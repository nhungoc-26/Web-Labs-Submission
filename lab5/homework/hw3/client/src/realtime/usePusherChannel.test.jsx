import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StrictMode, useState } from 'react';
import { render, act, cleanup } from '@testing-library/react';

// ── Fake pusher-js: counts sockets, subscriptions and listeners ──
const stats = vi.hoisted(() => ({ sockets: 0, subscribe: 0, unsubscribe: 0, bound: 0, unbound: 0, channels: new Map() }));
vi.mock('pusher-js', () => {
  class FakeChannel {
    constructor(name) {
      this.name = name;
      this.listeners = new Map();
    }
    bind(evt, fn) {
      stats.bound++;
      (this.listeners.get(evt) ?? this.listeners.set(evt, new Set()).get(evt)).add(fn);
    }
    unbind(evt, fn) {
      stats.unbound++;
      this.listeners.get(evt)?.delete(fn);
    }
    emit(evt, data) {
      this.listeners.get(evt)?.forEach(fn => fn(data));
    }
  }
  return {
    default: class FakePusher {
      constructor() {
        stats.sockets++;
        this.connection = { state: 'connected', bind() {}, unbind() {} };
      }
      subscribe(name) {
        stats.subscribe++;
        if (!stats.channels.has(name)) stats.channels.set(name, new FakeChannel(name));
        return stats.channels.get(name);
      }
      channel(name) {
        return stats.channels.get(name);
      }
      unsubscribe(name) {
        stats.unsubscribe++;
        stats.channels.delete(name);
      }
      disconnect() {}
    }
  };
});

const { usePusherChannel } = await import('./usePusherChannel.js');
const { pusherStats } = await import('./pusherClient.js');

function Room({ channel }) {
  const [msgs, setMsgs] = useState([]);
  // A brand-new handler closure on EVERY render — the classic leak trigger.
  usePusherChannel(channel, 'message:new', m => setMsgs(list => [...list, m]));
  return <p data-testid="count">{msgs.length}</p>;
}

describe('usePusherChannel', () => {
  beforeEach(() => cleanup());

  it('keeps exactly 1 WebSocket and 1 listener across 25 messages, and cleans up fully', () => {
    const { getAllByTestId, unmount } = render(
      <StrictMode>
        <Room channel="private-room-community-appeal-hub" />
        <Room channel="private-room-community-appeal-hub" />
      </StrictMode>
    );
    const ch = stats.channels.get('private-room-community-appeal-hub');
    expect(ch.listeners.get('message:new').size).toBe(2); // one per mounted consumer

    const boundBefore = stats.bound;
    act(() => {
      for (let i = 0; i < 25; i++) ch.emit('message:new', { _id: String(i) });
    });
    expect(getAllByTestId('count').map(n => n.textContent)).toEqual(['25', '25']);
    expect(stats.bound).toBe(boundBefore); // 25 re-renders → zero rebinds
    expect(stats.sockets).toBe(1); // singleton: one connection
    expect(pusherStats().instancesCreated).toBe(1);
    expect(pusherStats().subscriptions['private-room-community-appeal-hub']).toBe(2); // ref-counted

    unmount();
    expect(stats.bound).toBe(stats.unbound); // every listener removed
    expect(pusherStats().subscriptions).toEqual({});
    expect(stats.channels.size).toBe(0); // channel unsubscribed after last consumer
  });

  it('switching rooms moves the subscription without opening a new socket', () => {
    const { rerender, unmount } = render(<Room channel="private-room-community-appeal-hub" />);
    rerender(<Room channel="private-room-hen-ho-nhung-khong-yeu" />);
    expect(pusherStats().subscriptions).toEqual({ 'private-room-hen-ho-nhung-khong-yeu': 1 });
    expect(stats.sockets).toBe(1);
    unmount();
    expect(stats.bound).toBe(stats.unbound);
  });
});
