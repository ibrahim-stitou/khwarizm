/**
 * The Khwarizm mark: an eight-pointed star (two interlaced squares, a classic
 * motif of Arabic geometry) holding a tiny tree. An algorithm unfolding into a
 * data structure. Plain data so the header, the share images and the favicon
 * all draw the same thing.
 */
export const MARK = {
  viewBox: "0 0 24 24",
  square: "M6.5 6.5 H17.5 V17.5 H6.5 Z",
  diamond: "M12 4.22 L19.78 12 L12 19.78 L4.22 12 Z",
  edges: "M12 9.3 L9.4 14.2 M12 9.3 L14.6 14.2",
  nodes: [
    { cx: 12, cy: 9.3, fill: "#F59E0B" },
    { cx: 9.4, cy: 14.2, fill: "#10B981" },
    { cx: 14.6, cy: 14.2, fill: "#3B82F6" },
  ],
  r: 1.45,
  from: "#3B82F6",
  to: "#A855F7",
} as const;
