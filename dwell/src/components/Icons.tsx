import type {ReactNode} from 'react';

// Small line icons used across Home, Auth and Account. They take the text colour of their parent.
function Svg({children, className = 'h-6 w-6'}: {children: ReactNode; className?: string}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {children}
    </svg>
  );
}

type P = {className?: string};

export const IconSearch = ({className}: P) => (
  <Svg className={className}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></Svg>
);
export const IconHome = ({className}: P) => (
  <Svg className={className}><path d="M3 11 12 4l9 7" /><path d="M5 10v10h14V10" /><path d="M10 20v-5h4v5" /></Svg>
);
export const IconKey = ({className}: P) => (
  <Svg className={className}><circle cx="7.5" cy="15.5" r="4.5" /><path d="m10.7 12.3 9.3-9.3M17 6l3 3M14 9l2 2" /></Svg>
);
export const IconShield = ({className}: P) => (
  <Svg className={className}><path d="M12 3 4 6v6c0 4.5 3.2 8 8 9 4.8-1 8-4.5 8-9V6l-8-3Z" /><path d="m9 12 2 2 4-4" /></Svg>
);
export const IconCheck = ({className}: P) => (
  <Svg className={className}><path d="m5 12 5 5 9-10" /></Svg>
);
