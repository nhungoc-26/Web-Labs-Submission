import type { PostProps } from '../types';

const timeFmt = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' });

/**
 * Exercise 0.2 / Sprint 1 – every interactive action is a real <button> with aria-pressed
 * and an explicit aria-label (the legacy <div className="post__option"> is gone).
 */
export function PostCard({ post, currentUid, canVerify, onToggleLike, onToggleVerify, onShare }: PostProps) {
  const liked = currentUid !== null && post.likes.includes(currentUid);
  const verifiedByMe = currentUid !== null && post.verifiedBy.includes(currentUid);
  const verified = post.verifiedBy.length > 0;

  return (
    <article className="post card" aria-labelledby={`post-${post._id}-author`}>
      <header className="post__header">
        <h3 id={`post-${post._id}-author`}>{post.authorName}</h3>
        <time dateTime={post.createdAt}>{timeFmt.format(new Date(post.createdAt))}</time>
        {verified && (
          <span className="badge" title={`Đã được ${post.verifiedBy.length} moderator xác minh`}>
            ✓ Đã xác minh
          </span>
        )}
      </header>

      <p className="post__caption">{post.caption}</p>
      {post.mediaUrl && <img className="post__media" src={post.mediaUrl} alt={`Ảnh bằng chứng: ${post.caption.slice(0, 80)}`} loading="lazy" />}

      <footer className="post__actions">
        <button
          type="button"
          aria-pressed={liked}
          aria-label={`${liked ? 'Bỏ thích' : 'Thích'} bài của ${post.authorName} (${post.likes.length} lượt thích)`}
          onClick={() => onToggleLike(post._id)}
        >
          {liked ? '♥' : '♡'} {post.likes.length}
        </button>
        {canVerify && (
          <button
            type="button"
            aria-pressed={verifiedByMe}
            aria-label={`${verifiedByMe ? 'Huỷ xác minh' : 'Xác minh'} bằng chứng của ${post.authorName}`}
            onClick={() => onToggleVerify(post._id)}
          >
            {verifiedByMe ? '✓ Đã xác minh' : 'Xác minh'}
          </button>
        )}
        <button type="button" aria-label={`Chia sẻ bài của ${post.authorName}`} onClick={() => onShare(post)}>
          Chia sẻ
        </button>
      </footer>
    </article>
  );
}
