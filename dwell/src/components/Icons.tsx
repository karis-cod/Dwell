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
export const IconMap = ({className}: P) => (
  <Svg className={className}><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z" /><path d="M9 4v14M15 6v14" /></Svg>
);
export const IconChat = ({className}: P) => (
  <Svg className={className}><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z" /></Svg>
);
export const IconVideo = ({className}: P) => (
  <Svg className={className}><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3" /></Svg>
);
export const IconUsers = ({className}: P) => (
  <Svg className={className}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a6.5 6.5 0 0 1 3.5 6" /></Svg>
);
export const IconClip = ({className}: P) => (
  <Svg className={className}><path d="m21 11-8.6 8.6a5 5 0 0 1-7-7L14 4a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4L15 7" /></Svg>
);
export const IconMic = ({className}: P) => (
  <Svg className={className}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></Svg>
);
export const IconSend = ({className}: P) => (
  <Svg className={className}><path d="M21 3 10 14M21 3l-7 18-4-7-7-4z" /></Svg>
);
export const IconLock = ({className}: P) => (
  <Svg className={className}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></Svg>
);
export const IconFile = ({className}: P) => (
  <Svg className={className}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /></Svg>
);
