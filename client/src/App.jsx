import { useEffect, useState } from 'react';
import { ReelFeed } from './components/ReelFeed.jsx';
import { PlaybackMonitor } from './components/PlaybackMonitor.jsx';
import { StressTestPanel } from './components/StressTestPanel.jsx';
import { SAMPLE_REELS } from './data/reels.js';
import { API_URL, fetchReels } from './lib/api.js';

export default function App() {
  const [reels, setReels] = useState(API_URL ? [] : SAMPLE_REELS);
  const [source, setSource] = useState(API_URL ? 'loading' : 'sample');

  // Effect đồng bộ với hệ thống ngoài (network), có AbortController
  // để huỷ request khi unmount (StrictMode mount 2 lần cũng không leak).
  useEffect(() => {
    if (!API_URL) return;
    const controller = new AbortController();
    fetchReels(controller.signal)
      .then((data) => {
        if (Array.isArray(data) && data.length) {
          setReels(data);
          setSource('api');
        } else {
          setReels(SAMPLE_REELS);
          setSource('empty');
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          console.warn('Không gọi được API, dùng dữ liệu mẫu.', err);
          setReels(SAMPLE_REELS);
          setSource('offline');
        }
      });
    return () => controller.abort();
  }, []);

  return (
    <>
      <ReelFeed reels={reels} source={source} />
      <PlaybackMonitor />
      {source === 'api' && <StressTestPanel reels={reels} />}
    </>
  );
}
