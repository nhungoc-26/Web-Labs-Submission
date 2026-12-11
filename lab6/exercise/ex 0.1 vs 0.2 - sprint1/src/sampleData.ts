import type { Post } from './types';

/**
 * Offline sample data – used only when the API is unreachable, so the feed shell can be
 * demonstrated without MongoDB. Content is neutral placeholder text; real evidence is
 * submitted by the community and verified by moderators.
 */
export const SAMPLE_POSTS: Post[] = [
  {
    _id: 'sample-3',
    authorUid: 'sample-mod',
    authorName: 'community_mod',
    caption: 'Bài mẫu: quy trình gửi bằng chứng – ghi rõ trận, thời điểm (timestamp) và đính kèm clip hoặc ảnh gốc.',
    mediaUrl: null,
    likes: ['sample-u1', 'sample-u2', 'sample-u3'],
    verifiedBy: ['sample-mod'],
    createdAt: '2026-12-10T09:00:00.000Z',
  },
  {
    _id: 'sample-2',
    authorUid: 'sample-u1',
    authorName: 'viewer_01',
    caption: 'Bài mẫu: clip góc nhìn trận 1, phút 12:30 – đang chờ moderator xác minh.',
    mediaUrl: null,
    likes: ['sample-u2'],
    verifiedBy: [],
    createdAt: '2026-12-10T08:15:00.000Z',
  },
  {
    _id: 'sample-1',
    authorUid: 'sample-u2',
    authorName: 'viewer_02',
    caption: 'Bài mẫu: tổng hợp mốc thời gian từ các nguồn công khai, kèm link gốc để mọi người tự kiểm tra.',
    mediaUrl: null,
    likes: [],
    verifiedBy: [],
    createdAt: '2026-12-09T20:40:00.000Z',
  },
];
