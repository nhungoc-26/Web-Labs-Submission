import { useId, useState, type FormEvent } from 'react';
import { z } from 'zod';

const CaptionSchema = z.string().trim().min(1, 'Hãy mô tả bằng chứng').max(2000, 'Tối đa 2000 ký tự');

export interface EvidenceInput {
  caption: string;
  mediaUrl: string | null;
}

interface EvidenceUploadFormProps {
  /** true when the user may post (signed in, or offline demo mode). */
  canPost: boolean;
  onSubmit: (input: EvidenceInput) => Promise<void>;
  onRequireSignIn: () => void;
}

/**
 * Sprint 1 – evidence upload form SHELL: caption + native form handling.
 * The signed media upload (<ImageUpload />) is added in Sprint 2.
 */
export function EvidenceUploadForm({ canPost, onSubmit, onRequireSignIn }: EvidenceUploadFormProps) {
  const captionId = useId();
  const errorId = useId();
  const hintId = useId();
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
      await onSubmit({ caption: caption.data, mediaUrl: null });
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
          aria-describedby={error ? `${errorId} ${hintId}` : hintId}
        />
        <p id={hintId} className="hint">
          Đính kèm ảnh/clip qua signed upload sẽ có ở Sprint 2.
        </p>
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
