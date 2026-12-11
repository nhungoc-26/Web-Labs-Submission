import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './auth/AuthProvider';
import { AuthDialog } from './components/AuthDialog';
import { EvidenceUploadForm, type EvidenceInput } from './components/EvidenceUploadForm';
import { PostStream } from './components/PostStream';
import { StoriesStrip } from './components/StoriesStrip';
import { mergePostDelta } from './hooks/mergePostDelta';
import { usePusherDelta, type PusherStatus } from './hooks/usePusherDelta';
import { createPost, listPosts, toggleLike, toggleVerify } from './lib/api';
import { SAMPLE_POSTS } from './sampleData';
import type { Post, Story } from './types';

// Placeholder stories for the shell. Real incident logs come from moderators; nothing here
// asserts facts about any player.
const DEMO_STORIES: Story[] = [
  { id: 's1', title: 'Mốc thời gian', kind: 'incident-log', createdAt: '2026-12-01T10:00:00Z', seen: false },
  { id: 's2', title: 'Clip trận 1', kind: 'clip', createdAt: '2026-12-01T11:00:00Z', seen: false },
  { id: 's3', title: 'Quy trình xác minh', kind: 'moderator-note', createdAt: '2026-12-02T08:00:00Z', seen: true },
];

const OFFLINE_UID = 'offline-you';

const toggleIn = (list: string[], uid: string) => (list.includes(uid) ? list.filter((x) => x !== uid) : [...list, uid]);

export function App() {
  const { user, ready, logout, getIdToken } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  // uid whose ID token carries the `moderator` custom claim (derived, never stale across sign-outs)
  const [moderatorUid, setModeratorUid] = useState<string | null>(null);
  const isModerator = user !== null && moderatorUid === user.uid;
  const [stories, setStories] = useState(DEMO_STORIES);
  const [liveStatus, setLiveStatus] = useState<PusherStatus>('disabled');
  const [toast, setToast] = useState<string | null>(null);

  usePusherDelta(setPosts, { onStatus: setLiveStatus });

  // Load the feed; if the API is unreachable fall back to local sample data (offline demo).
  useEffect(() => {
    const controller = new AbortController();
    listPosts()
      .then(({ posts }) => !controller.signal.aborted && setPosts(posts))
      .catch(() => {
        if (controller.signal.aborted) return;
        setOffline(true);
        setPosts(SAMPLE_POSTS);
      })
      .finally(() => !controller.signal.aborted && setLoading(false));
    return () => controller.abort();
  }, []);

  // Moderator badge permission comes from a Firebase custom claim, set server-side.
  useEffect(() => {
    if (!user) return;
    let alive = true;
    user
      .getIdTokenResult()
      .then((r) => alive && setModeratorUid(r.claims.moderator === true ? user.uid : null))
      .catch(() => alive && setModeratorUid(null));
    return () => {
      alive = false;
    };
  }, [user]);

  const currentUid = user?.uid ?? (offline ? OFFLINE_UID : null);

  const withToken = useCallback(
    async (fn: (token: string) => Promise<{ post: Post }>) => {
      const token = await getIdToken();
      if (!token) return setAuthOpen(true);
      try {
        const { post } = await fn(token);
        setPosts((prev) => mergePostDelta(prev, { type: 'post.updated', post }));
      } catch (err) {
        setToast(err instanceof Error ? err.message : 'Thao tác thất bại');
      }
    },
    [getIdToken],
  );

  const updateLocal = useCallback((id: string, field: 'likes' | 'verifiedBy', uid: string) => {
    setPosts((prev) => {
      const target = prev.find((p) => p._id === id);
      return target ? mergePostDelta(prev, { type: 'post.updated', post: { ...target, [field]: toggleIn(target[field], uid) } }) : prev;
    });
  }, []);

  const handleCreate = useCallback(
    async (input: EvidenceInput) => {
      if (offline) {
        const post: Post = {
          _id: `local-${Date.now()}`,
          authorUid: currentUid ?? OFFLINE_UID,
          authorName: user?.displayName ?? 'Bạn (offline)',
          caption: input.caption,
          mediaUrl: input.mediaUrl,
          likes: [],
          verifiedBy: [],
          createdAt: new Date().toISOString(),
        };
        setPosts((prev) => mergePostDelta(prev, { type: 'post.created', post }));
        return;
      }
      const token = await getIdToken();
      if (!token) return setAuthOpen(true);
      const { post } = await createPost(token, input);
      setPosts((prev) => mergePostDelta(prev, { type: 'post.created', post }));
    },
    [offline, currentUid, user, getIdToken],
  );

  const handleShare = useCallback(async (post: Post) => {
    const url = `${location.origin}/#post-${post._id}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Bằng chứng #JusticeForHimassTanVuu', text: post.caption, url });
      else {
        await navigator.clipboard.writeText(url);
        setToast('Đã sao chép liên kết');
      }
    } catch {
      /* user cancelled share sheet */
    }
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">
        Bỏ qua tới nội dung
      </a>
      <header className="topbar">
        <h1>#JusticeForHimassTanVuu</h1>
        <p className="subtitle">Bảng tin bằng chứng cộng đồng · minh bạch, có moderator xác minh</p>
        <div className="topbar__right">
          <span className={`live live--${liveStatus}`} aria-live="polite">
            {liveStatus === 'connected' ? 'Live' : liveStatus === 'disabled' ? 'Offline mode' : 'Đang kết nối…'}
          </span>
          {ready &&
            (user ? (
              <button type="button" onClick={() => void logout()}>
                Đăng xuất ({user.displayName ?? user.email})
              </button>
            ) : (
              <button type="button" onClick={() => setAuthOpen(true)}>
                Đăng nhập
              </button>
            ))}
        </div>
      </header>

      <main id="main" className="layout">
        {offline && (
          <p className="notice" role="status">
            Chưa kết nối được API – đang hiển thị dữ liệu mẫu. Thích, xác minh và đăng bài chỉ lưu tạm trên trình duyệt này.
          </p>
        )}
        <StoriesStrip stories={stories} onOpen={(id) => setStories((s) => s.map((x) => (x.id === id ? { ...x, seen: true } : x)))} />
        <EvidenceUploadForm canPost={offline || Boolean(user)} canUpload={Boolean(user) && !offline} getToken={getIdToken} onSubmit={handleCreate} onRequireSignIn={() => setAuthOpen(true)} />
        <PostStream
          posts={posts}
          loading={loading}
          error={null}
          currentUid={currentUid}
          canVerify={isModerator || offline}
          onToggleLike={(id) => (offline ? updateLocal(id, 'likes', currentUid ?? OFFLINE_UID) : void withToken((t) => toggleLike(t, id)))}
          onToggleVerify={(id) => (offline ? updateLocal(id, 'verifiedBy', currentUid ?? OFFLINE_UID) : void withToken((t) => toggleVerify(t, id)))}
          onShare={(p) => void handleShare(p)}
        />
      </main>

      <div role="status" aria-live="polite" className={toast ? 'toast toast--show' : 'toast'} onAnimationEnd={() => setToast(null)}>
        {toast}
      </div>

      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  );
}
