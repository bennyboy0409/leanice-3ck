export function Icon({ name, size = 18, ...props }) {
  const paths = {
    down: <><path d="M12 4v15" /><path d="m6 13 6 6 6-6" /></>,
    up: <><path d="M12 20V5" /><path d="m6 11 6-6 6 6" /></>,
    "chevron-left": <path d="m15 4-8 8 8 8" />,
    "chevron-right": <path d="m9 4 8 8-8 8" />,
    diagonal: <><path d="M6 18 18 6" /><path d="M7 6h11v11" /></>,
    orbit: <><path d="M16.5 7.2c3.2.7 5.5 2 5.5 3.5 0 2.5-4.5 4.4-10 4.4S2 13.2 2 10.7c0-1.5 2.3-2.8 5.5-3.5" /><path d="m9 11.9 3 3.2-3 3.2" /></>,
    instagram: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" strokeWidth="2.5" /></>,
  };

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      {paths[name]}
    </svg>
  );
}

export function Crown({ size = 30, ...props }) {
  return (
    <svg width={size} height={size * 0.74} viewBox="0 0 34 25" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="m2 5 8 5 7-8 7 8 8-5-3.6 13H5.6L2 5Z" />
      <path d="M7 23h20" />
    </svg>
  );
}

export function Brand() {
  return (
    <a className="brand" href="#start" aria-label="LEANICE, nach oben">
      <Crown />
      <span>LEANICE</span>
    </a>
  );
}
