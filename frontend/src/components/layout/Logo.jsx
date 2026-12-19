// Piggy-bank-with-arrow mark from the brand logo: navy outline, gold growth arrow.
export default function Logo({ size = 34, withName = true }) {
  return (
    <span className="brand">
      <svg className="brand__mark" width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path
          d="M16 22.5 14.6 15c-.2-.9.8-1.5 1.5-1l5.6 4.4c3-1.4 6.6-2.2 10.6-2.2 8.4 0 15.3 3.2 18.3 8 3.4.6 5.1 3.3 5.1 7 0 3.8-1.7 6.7-4.6 8.4-.5 2.5-1.8 4.8-3.7 6.5V49c0 .7-.6 1.2-1.2 1.2h-4.3c-.7 0-1.2-.6-1.2-1.2v-2.4c-2 .6-4.1.8-6.2.8-2.2 0-4.3-.3-6.3-.8V49c0 .7-.6 1.2-1.2 1.2h-4.3c-.7 0-1.2-.6-1.2-1.2v-3.6c-4.4-2.7-7-7-7-11.8 0-3.6 1.4-6.8 3.8-9.1z"
          stroke="var(--navy)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle cx="20.5" cy="29" r="1.6" fill="var(--navy)" />
        <path d="M27 20.5h10" stroke="var(--navy)" strokeWidth="2.6" strokeLinecap="round" />
        <path d="m22 42 9-9 6.5 4.5L50 18" stroke="var(--gold)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M42 17h8.5v8.5" stroke="var(--gold)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {withName && <span className="brand__name">Khutrukey</span>}
    </span>
  )
}
