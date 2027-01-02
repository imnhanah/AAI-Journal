// Sidebar icons: one rounded fine-line set, drawn for the sidebar only.
const PATHS = {
  dashboard: <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-4v-6h-5v6h-4A1.5 1.5 0 0 1 4 19z"/>,
  markups: <><rect x="8.5" y="2.5" width="7" height="4" rx="1.2"/><path d="M15.5 4.5h2a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2h2M12 11h4M12 16h4M8.5 11h.01M8.5 16h.01"/></>,
  tradelog: <><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 9h8M8 12h8M8 15h5"/></>,
  reviews: <><circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.2l2.4 2.4 4.6-5.1"/></>,
  analytics: <><rect x="4" y="11" width="4" height="9" rx="2"/><rect x="10" y="5" width="4" height="15" rx="2"/><rect x="16" y="13" width="4" height="7" rx="2"/></>,
  calendar: <><rect x="4" y="5.5" width="16" height="14.5" rx="3.5"/><path d="M4 10h16M9 3.5v4M15 3.5v4"/></>,
  psychology: <><circle cx="12" cy="12" r="8.5"/><path d="M9 10h.01M15 10h.01M8.5 14.5c1 1.2 2.1 1.8 3.5 1.8s2.5-.6 3.5-1.8"/></>,
  news: <><rect x="4" y="5" width="13" height="14" rx="3"/><path d="M17 9h2a1 1 0 0 1 1 1v7a2 2 0 0 1-2 2M8 9h5M8 12h5M8 15h3"/></>,
  'case-studies': <path d="M12 6.5C10 5 7 4.5 4.5 5v13c2.5-.5 5.5 0 7.5 1.5 2-1.5 5-2 7.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13"/>,
  goals: <><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/></>,
  challenge: <path d="M8 4.5h8V10a4 4 0 0 1-8 0zM16 6h2.5v1.5A3 3 0 0 1 16 10.4M8 6H5.5v1.5A3 3 0 0 0 8 10.4M12 14v3.5M8.5 20h7"/>,
  finance: <><rect x="3.5" y="6" width="17" height="13" rx="3.5"/><path d="M3.5 9.5h17M16 14h.01"/></>,
  backtest: <path d="M9.5 3.5h5M10 3.5v5.2L5.4 17a2 2 0 0 0 1.7 3h9.8a2 2 0 0 0 1.7-3L14 8.7V3.5M7.5 14h9"/>,
  management: <><path d="M5 7h9M18 7h1M5 17h3M12 17h7"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.5M12 18v2.5M5.99 5.99l1.77 1.77M16.24 16.24l1.77 1.77M3.5 12H6M18 12h2.5M5.99 18.01l1.77-1.77M16.24 7.76l1.77-1.77"/></>,
};

export const SIDEBAR_GLYPH_IDS = Object.keys(PATHS);

// <i> (not <span>) so the rail's "hide the label span" rule never hides the icon.
export default function SidebarGlyph({ id }) {
  const path = PATHS[id] || PATHS.dashboard;
  return <i className="tj-nav-glyph" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{path}</svg></i>;
}
