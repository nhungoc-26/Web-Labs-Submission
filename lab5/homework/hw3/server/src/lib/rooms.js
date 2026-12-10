/** Fixed room registry (the two rooms the assignment requires). */
export const ROOMS = [
  {
    slug: 'community-appeal-hub',
    name: 'Community Appeal Hub',
    tag: '#JusticeForHimassTanVuu',
    description: 'Xác minh bằng chứng: chia sẻ clip, đối chiếu timeline và nguồn tin.'
  },
  {
    slug: 'hen-ho-nhung-khong-yeu',
    name: 'Hen Ho Nhung Khong Yeu',
    tag: 'Khiem & Huong Giang',
    description: 'Phòng chiến thuật — bàn luận và lên kế hoạch.'
  }
];

export const ROOM_SLUGS = ROOMS.map(r => r.slug);
export const isRoom = slug => ROOM_SLUGS.includes(slug);
export const channelFor = slug => `private-room-${slug}`;
export const NEW_MESSAGE_EVENT = 'message:new';
