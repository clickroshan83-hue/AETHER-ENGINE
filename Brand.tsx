/** AETHER ENGINE logo mark + wordmark. */
export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="brand">
      <svg className="brand__mark" viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id="brand-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8b6dff" />
            <stop offset="1" stopColor="#3da9ff" />
          </linearGradient>
        </defs>
        <path
          d="M32 7 54 19.5v25L32 57 10 44.5v-25z"
          fill="none"
          stroke="url(#brand-g)"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path d="M32 7v50M10 19.5l44 25M54 19.5l-44 25" stroke="url(#brand-g)" strokeWidth="1.6" opacity=".5" />
      </svg>
      {!compact && (
        <span className="brand__text">
          <span className="brand__name">AETHER</span>
          <span className="brand__sub">ENGINE</span>
        </span>
      )}
    </div>
  );
}
