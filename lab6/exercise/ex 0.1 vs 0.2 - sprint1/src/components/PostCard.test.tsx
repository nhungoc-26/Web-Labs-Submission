import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Post } from '../types';
import { PostCard } from './PostCard';

const base: Post = {
  _id: 'p1',
  authorUid: 'u2',
  authorName: 'reporter',
  caption: 'Clip góc nhìn trận 1',
  mediaUrl: null,
  likes: ['me'],
  verifiedBy: [],
  createdAt: '2026-12-11T00:00:00.000Z',
};

describe('<PostCard /> accessibility contract', () => {
  it('renders actions as <button> with aria-pressed reflecting state', () => {
    render(<PostCard post={base} currentUid="me" canVerify onToggleLike={vi.fn()} onToggleVerify={vi.fn()} onShare={vi.fn()} />);
    expect(screen.getByRole('button', { name: /bỏ thích/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /^xác minh/i })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: /chia sẻ/i })).toBeInTheDocument();
  });

  it('hides the Verify action for non-moderators', () => {
    render(<PostCard post={base} currentUid="me" canVerify={false} onToggleLike={vi.fn()} onToggleVerify={vi.fn()} onShare={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /^xác minh/i })).toBeNull();
  });

  it('is keyboard operable', async () => {
    const onToggleLike = vi.fn();
    render(<PostCard post={base} currentUid="me" canVerify={false} onToggleLike={onToggleLike} onToggleVerify={vi.fn()} onShare={vi.fn()} />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(onToggleLike).toHaveBeenCalledWith('p1');
  });
});
