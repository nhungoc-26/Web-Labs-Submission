import type { Post } from './lib/schemas';

export type { Post };

/** Sprint 1 – strictly typed props for a feed post. */
export interface PostProps {
  post: Post;
  currentUid: string | null;
  canVerify: boolean;
  onToggleLike: (postId: string) => void;
  onToggleVerify: (postId: string) => void;
  onShare: (post: Post) => void;
}

export type StoryKind = 'incident-log' | 'clip' | 'moderator-note';

export interface Story {
  id: string;
  title: string;
  kind: StoryKind;
  createdAt: string;
  seen: boolean;
}

/** Sprint 1 – strictly typed props for one item in the Stories strip. */
export interface StoryProps {
  story: Story;
  onOpen: (storyId: string) => void;
}

/** Real-time payload pushed by the API on the `feed` channel. */
export type PostDelta =
  | { type: 'post.created'; post: Post }
  | { type: 'post.updated'; post: Post }
  | { type: 'post.deleted'; postId: string };
