import mongoose from 'mongoose';

// FIX: bỏ các cờ đã lỗi thời của driver cũ:
//   useNewUrlParser, useUnifiedTopology, useCreateIndex, useFindAndModify
// Mongoose 8 (MongoDB driver 6) không còn hỗ trợ, truyền vào sẽ báo lỗi / cảnh báo.
// FIX: dùng async/await thay cho callback (Mongoose 7+ đã BỎ callback API,
//      mongoose.connect(uri, cb) sẽ ném lỗi "no longer accepts a callback").
export async function connectDB(uri) {
  if (!uri) throw new Error('Thiếu biến môi trường MONGODB_URI');

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log(`✅ MongoDB connected: ${mongoose.connection.name}`);

  mongoose.connection.on('error', (err) => console.error('MongoDB error:', err));
  mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
