import { useId, useState, type FormEvent } from 'react';
import { z } from 'zod';
import { ImageUpload } from './ImageUpload';

const CaptionSchema = z.string().trim().min(1, 'Hãy mô tả bằng chứng').max(2000, 'Tối đa 2000 ký tự');

export interface EvidenceInput {
  caption: string;
  mediaUrl: string | null;
}

interface EvidenceUploadFormProps {
  /** true when the user may post (signed in, or offline demo mode). */
  canPost: boolean;
  /** Signed upload needs a Firebase token and the API – disabled in offline mode. */
  canUpload: boolean;
  getToken: () => Promise<string | null>;
  onSubmit: (input: EvidenceInput) => Promise<void>;
  onRequireSignIn: () => void;
}

/** Sprint 2 – caption + signed direct media upload, then the CDN URL is persisted via POST /api/v2/posts. */
export function EvidenceUploadForm({ canPost, canUpload, getToken, onSubmit, onRequireSignIn }: EvidenceUploadFormProps) {
  const captionId = useId();
  const errorId = useId();
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [formKey, setFormKey] = useState(0);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canPost) return onRequireSignIn();

    const caption = CaptionSchema.safeParse(new FormData(e.currentTarget).get('caption'));
    if (!caption.success) return setError(caption.error.issues[0]?.message ?? 'Caption không hợp lệ');

    setPending(true);
    setError(null);
    try {
      await onSubmit({ caption: caption.data, mediaUrl });
      setMediaUrl(null);
      setFormKey((k) => k + 1); // reset uncontrolled inputs
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không gửi được bài');
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-labelledby={`${captionId}-heading`} className="card">
      <h2 id={`${captionId}-heading`}>Gửi bằng chứng</h2>
      <form key={formKey} onSubmit={handleSubmit} noValidate>
        <label htmlFor={captionId}>Mô tả</label>
        <textarea
          id={captionId}
          name="caption"
          rows={3}
          placeholder="Trận nào, thời điểm nào, bằng chứng cho thấy điều gì?"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        />
        <ImageUpload getToken={getToken} onUploaded={setMediaUrl} disabled={!canUpload || pending} />
        {error && (
          <p id={errorId} className="field-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={pending}>
          {canPost ? (pending ? 'Đang gửi…' : 'Đăng bằng chứng') : 'Đăng nhập để gửi'}
        </button>
      </form>
    </section>
  );
}
