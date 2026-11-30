// ============================================================
// RESILIENT EVENT STREAMING
// - Theo dõi Change Stream của collection messages, chỉ lấy sự kiện insert.
// - Phát qua Pusher kèm _id đầy đủ -> client dùng làm React key ổn định
//   và loại trùng (tin vừa POST cũng về qua realtime).
// - Lưu resume token sau mỗi sự kiện; stream lỗi (mất mạng, failover)
//   thì mở lại với resumeAfter để KHÔNG bỏ sót tin, có backoff tăng dần.
// ============================================================
export function startMessageStream({ Message, pusher, logger = console }) {
  let stream = null;
  let resumeToken = null;
  let retries = 0;
  let stopped = false;
  let retryTimer = null;

  function open() {
    const options = resumeToken ? { resumeAfter: resumeToken } : {};
    const messageStream = Message.watch([{ $match: { operationType: 'insert' } }], options);
    stream = messageStream;

    messageStream.on('change', async (change) => {
      resumeToken = change._id;
      retries = 0;
      const doc = change.fullDocument;

      try {
        await pusher.trigger(`room-${doc.roomId}`, 'chat-message', {
          _id: doc._id.toString(),
          roomId: doc.roomId,
          text: doc.text,
          senderUid: doc.senderUid,
          senderName: doc.senderName,
          role: doc.role,
          origin: doc.origin,
          createdAt: doc.createdAt,
        });
      } catch (err) {
        logger.error('Pusher trigger failed:', err.message);
      }
    });

    messageStream.on('error', (err) => {
      logger.error('Change stream error:', err.message);
      messageStream.close().catch(() => {});
      if (stopped) return;
      const delay = Math.min(30_000, 1000 * 2 ** retries++);
      logger.warn(`Mở lại change stream sau ${delay}ms (resume: ${Boolean(resumeToken)})`);
      retryTimer = setTimeout(open, delay);
    });

    logger.log('👂 Change stream: đang theo dõi messages (insert)');
  }

  open();

  return async function stop() {
    stopped = true;
    clearTimeout(retryTimer);
    await stream?.close();
  };
}
