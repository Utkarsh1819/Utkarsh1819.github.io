/** Minimal stroke icon set (24×24). */
const paths = {
  cube: 'M12 2 3 7v10l9 5 9-5V7l-9-5Zm0 0v20M3 7l9 5 9-5',
  chart: 'M3 3v18h18M7 15l4-4 3 3 5-6',
  wrench: 'M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.3-.6-.6-2.3 2.5-2.7Z',
  compass: 'M12 3v3m0 0-6 15m6-15 6 15M8.5 14h7M12 6a1.5 1.5 0 1 0 0-.01',
  code: 'm8 6-6 6 6 6m8-12 6 6-6 6M14 4l-4 16',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm13 10v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  mail: 'M3 5h18v14H3V5Zm0 0 9 7 9-7',
  phone: 'M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z',
  pin: 'M12 22s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12Zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  linkedin: 'M4 9h4v12H4V9Zm2-6a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm6 6h4v2a4.5 4.5 0 0 1 8 2.5V21h-4v-6.5a2 2 0 0 0-4 0V21h-4V9Z',
  download: 'M12 3v12m0 0-5-5m5 5 5-5M4 21h16',
  arrow: 'M5 12h14m0 0-6-6m6 6-6 6',
  close: 'M6 6l12 12M18 6 6 18',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 1v2m0 18v2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4M1 12h2m18 0h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z',
  menu: 'M3 6h18M3 12h18M3 18h18',
  copy: 'M9 9h11v11H9V9Zm-5 6V4h11',
  check: 'm5 12 5 5L20 7',
  grad: 'M2 9l10-5 10 5-10 5L2 9Zm4 2v5c0 1 3 3 6 3s6-2 6-3v-5M22 9v6',
  whatsapp: 'M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Zm-3.1 5c.2 0 .5 0 .7.5l.9 2c.1.3 0 .5-.2.7l-.5.6c-.1.2-.2.3 0 .6a7 7 0 0 0 3.3 2.9c.3.1.5.1.6-.1l.7-.8c.2-.2.4-.3.7-.2l1.9.9c.3.2.4.3.4.5 0 .9-.6 1.8-1.7 2-2.4.5-6.6-2-7.7-5.4-.5-1.8.2-3.1.9-3.7.3-.3.6-.4.9-.4Z',
  image: 'M3 5h18v14H3V5Zm0 11 5-5 4 4 3-3 6 6M15 9.5a1.5 1.5 0 1 0 0-.01',
}

export default function Icon({ name, className = 'h-4 w-4', strokeWidth = 1.7, filled = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[name]} fillRule={filled ? 'evenodd' : undefined} />
    </svg>
  )
}
