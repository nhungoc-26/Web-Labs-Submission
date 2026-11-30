// Trùng với server/src/rooms.js (server là nơi kiểm tra cuối cùng).
export const ROOMS = [
  { id: 'justice-himass', name: '#justice-himass', topic: 'Bằng chứng & kiến nghị cho Himass' },
  { id: 'justice-tanvuu', name: '#justice-tanvuu', topic: 'Bằng chứng & kiến nghị cho TanVuu' },
  { id: 'support', name: '#support', topic: 'Hỗ trợ chung, kênh agent được phép đăng' },
];

export const ROOM_IDS = ROOMS.map((r) => r.id);
