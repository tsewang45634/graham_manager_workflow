const PATHS = {
  home: "M3 11 12 4l9 7M6 9.5V20h12V9.5M10 20v-6h4v6",
  setup: "M4 21V7l8-4 8 4v14M9 21v-5h6v5M9 9h.01M15 9h.01M9 12.5h.01M15 12.5h.01",
  offer: "M4 12v8h16v-8M3 8h18v4H3zM12 8v12M12 8C9 8 7 7 7 5.300c0-3 5-2 5 2.700M12 8c3 0 5-1 5-2.700 0-3-5-2-5 2.700",
  ads: "M4 10v5h3l9 5V5L7 10zM19.500 9.500a4 4 0 0 1 0 6M8 15l1 5h3",
  phone: "M8 2.500h8a1.500 1.500 0 0 1 1.500 1.500v16a1.500 1.500 0 0 1-1.500 1.500H8A1.500 1.500 0 0 1 6.500 20V4A1.500 1.500 0 0 1 8 2.500M11 18.500h2",
  people: "M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2.500.800 3.500 2.800 3.500 5.500",
  calendar: "M4 6h16v15H4zM4 10.500h16M8 3v5M16 3v5M9 15.500l2 2 4-4",
  message: "M4 4h16v12H10l-5 4.500V16H4zM8 8.500h8M8 12h5",
  chart: "M4 4v16h16M8.500 16v-4M13 16V8M17.500 16V5.500",
  menu: "M4 6.500h16M4 12h16M4 17.500h16",
  call: "M5 3.500h4l2 5-2.500 2a12 12 0 0 0 5 5l2-2.500 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5.500a2 2 0 0 1 2-2",
  check: "M5 12.500 10 17.500 19.500 7",
  next: "M5 12h14M13 6l6 6-6 6",
  back: "M19 12H5M11 6l-6 6 6 6",
  edit: "M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM14 6.500l3.500 3.500",
  play: "M7 4.500v15l12-7.500z",
  stop: "M6 6h12v12H6z",
  close: "M6 6l12 12M18 6 6 18",
  down: "M6 9l6 6 6-6",
  download: "M12 4v11M7 11l5 5 5-5M4 20h16",
  plus: "M12 5v14M5 12h14",
  link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 11v5.500M12 7.500h.01",
  again: "M4 12a8 8 0 1 0 2.500-5.800M4 4v4.500h4.500",
} as const;

export type IconName = keyof typeof PATHS;
export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
);
