import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { requestUploadSignature, uploadToStorage } from '../lib/api';
import { ALLOWED_MIME, MAX_UPLOAD_BYTES, type AllowedMime } from '../lib/schemas';

interface ImageUploadProps {
  getToken: () => Promise<string | null>;
  onUploaded: (mediaUrl: string | null) => void;
  disabled?: boolean;
}

type Status = { kind: 'idle' } | { kind: 'uploading'; pct: number } | { kind: 'done'; url: string } | { kind: 'error'; message: string };

const isAllowedMime = (t: string): t is AllowedMime => (ALLOWED_MIME as readonly string[]).includes(t);

/** Sprint 2 – sign → direct PUT/POST to R2 or Cloudinary with an animated progress bar. */
export function ImageUpload({ getToken, onUploaded, disabled }: ImageUploadProps) {
  const inputId = useId();
  const hintId = useId();
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [preview, setPreview] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  async function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    onUploaded(null);
    if (!file) return setStatus({ kind: 'idle' });

    // Client-side checks are UX only – the API enforces the same rules (400 on violation).
    if (!isAllowedMime(file.type)) return setStatus({ kind: 'error', message: 'Chỉ chấp nhận JPEG, PNG hoặc WebP.' });
    if (file.size > MAX_UPLOAD_BYTES) return setStatus({ kind: 'error', message: 'Ảnh vượt quá 5MB.' });

    setPreview(URL.createObjectURL(file));
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const token = await getToken();
      if (!token) throw new Error('Bạn cần đăng nhập để tải ảnh.');
      setStatus({ kind: 'uploading', pct: 0 });
      const sig = await requestUploadSignature(token, { contentType: file.type, size: file.size });
      const url = await uploadToStorage(sig, file, (pct) => setStatus({ kind: 'uploading', pct }), controller.signal);
      setStatus({ kind: 'done', url });
      onUploaded(url);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setStatus({ kind: 'error', message: err instanceof Error ? err.message : 'Upload thất bại' });
    }
  }

  return (
    <div className="image-upload">
      <label htmlFor={inputId}>Ảnh bằng chứng (tuỳ chọn)</label>
      <input
        id={inputId}
        type="file"
        accept={ALLOWED_MIME.join(',')}
        onChange={handleChange}
        disabled={disabled || status.kind === 'uploading'}
        aria-describedby={hintId}
      />
      <p id={hintId} className="hint">
        JPEG / PNG / WebP, tối đa 5MB. Ảnh được tải thẳng lên kho lưu trữ, không đi qua server.
      </p>

      {status.kind === 'uploading' && (
        <div className="progress" role="progressbar" aria-label="Tiến độ tải ảnh" aria-valuemin={0} aria-valuemax={100} aria-valuenow={status.pct}>
          <div className="progress__bar" style={{ width: `${status.pct}%` }} />
        </div>
      )}
      {status.kind === 'error' && (
        <p className="field-error" role="alert">
          {status.message}
        </p>
      )}
      {preview && status.kind !== 'error' && <img className="upload-preview" src={preview} alt="Xem trước ảnh đã chọn" />}
      <p aria-live="polite" className="sr-only">
        {status.kind === 'done' ? 'Tải ảnh hoàn tất' : status.kind === 'uploading' ? `Đang tải ${status.pct}%` : ''}
      </p>
    </div>
  );
}
