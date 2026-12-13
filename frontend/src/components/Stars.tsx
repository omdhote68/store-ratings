/** Read-only average, or "Not rated" when there are no ratings. */
export function Average({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined) return <span className="muted">Not rated</span>;
  return (
    <span className="average">
      <span aria-hidden="true">★</span> {value.toFixed(1)}
    </span>
  );
}

export function RatingInput({ value, label, busy, onRate }: { value: number | null; label: string; busy: boolean; onRate: (v: number) => void }) {
  return (
    <div className="rating-input">
      <div role="group" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            disabled={busy}
            className={value !== null && n <= value ? 'star on' : 'star'}
            aria-label={`Rate ${n} out of 5`}
            aria-pressed={value === n}
            onClick={() => n !== value && onRate(n)}
          >
            ★
          </button>
        ))}
      </div>
      <small className="muted">{value === null ? 'Select to submit' : `You rated ${value}. Select to change`}</small>
    </div>
  );
}
