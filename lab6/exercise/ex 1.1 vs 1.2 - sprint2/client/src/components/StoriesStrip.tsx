import type { Story, StoryProps } from '../types';

const KIND_LABEL: Record<Story['kind'], string> = {
  'incident-log': 'Nhật ký sự việc',
  clip: 'Clip',
  'moderator-note': 'Ghi chú moderator',
};

function StoryItem({ story, onOpen }: StoryProps) {
  return (
    <li>
      <button
        type="button"
        className={`story ${story.seen ? 'story--seen' : ''}`}
        onClick={() => onOpen(story.id)}
        aria-label={`${KIND_LABEL[story.kind]}: ${story.title}${story.seen ? ' (đã xem)' : ''}`}
      >
        <span className="story__ring" aria-hidden="true">
          {story.title.slice(0, 1).toUpperCase()}
        </span>
        <span className="story__title">{story.title}</span>
      </button>
    </li>
  );
}

interface StoriesStripProps {
  stories: readonly Story[];
  onOpen: (storyId: string) => void;
}

/** Sprint 1 – high-density horizontal strip of real-time incident logs. */
export function StoriesStrip({ stories, onOpen }: StoriesStripProps) {
  return (
    <nav aria-label="Stories – nhật ký sự việc" className="stories">
      <ul>
        {stories.map((s) => (
          <StoryItem key={s.id} story={s} onOpen={onOpen} />
        ))}
      </ul>
    </nav>
  );
}
