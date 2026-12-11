import type { Post, PostProps } from '../types';
import { PostCard } from './PostCard';

type PostStreamProps = Omit<PostProps, 'post'> & {
  posts: readonly Post[];
  loading: boolean;
  error: string | null;
};

/** Sprint 1 – interactive post stream. Stable `key={post._id}` (legacy p.23 had none). */
export function PostStream({ posts, loading, error, ...handlers }: PostStreamProps) {
  if (error)
    return (
      <p className="form-error" role="alert">
        Không tải được bảng tin: {error}
      </p>
    );
  if (loading) return <p aria-busy="true">Đang tải bảng tin…</p>;
  if (posts.length === 0) return <p>Chưa có bằng chứng nào. Hãy là người đầu tiên gửi.</p>;

  return (
    <section aria-label="Bảng tin bằng chứng" className="post-stream" aria-live="polite">
      {posts.map((post) => (
        <PostCard key={post._id} post={post} {...handlers} />
      ))}
    </section>
  );
}
