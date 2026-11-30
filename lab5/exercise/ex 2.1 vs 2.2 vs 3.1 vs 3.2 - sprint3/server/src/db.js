import mongoose from 'mongoose';

// Mongoose 8: không callback, không cờ cũ (useNewUrlParser, useUnifiedTopology…)
export async function connectDB(uri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log(`✅ MongoDB connected: ${mongoose.connection.name}`);
  mongoose.connection.on('error', (err) => console.error('MongoDB error:', err));
}

export function disconnectDB() {
  return mongoose.disconnect();
}
