// Danh sách phòng hợp lệ (allowlist). Client và agent chỉ được gửi vào các phòng này.
export const ROOMS = [
  { id: 'justice-himass', name: '#justice-himass', topic: 'Bằng chứng & kiến nghị cho Himass' },
  { id: 'justice-tanvuu', name: '#justice-tanvuu', topic: 'Bằng chứng & kiến nghị cho TanVuu' },
  { id: 'support', name: '#support', topic: 'Hỗ trợ chung, kênh agent được phép đăng' },
];

export const ROOM_IDS = ROOMS.map((r) => r.id);
