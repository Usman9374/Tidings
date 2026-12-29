// Tidings — the shop's little pictures: thick outlines, flat colour and a
// highlight, like stickers. The plain line marks in social/bits.jsx are for
// small controls; these are for places.

const L = { stroke: '#3b1226', strokeWidth: 2.2, strokeLinejoin: 'round', strokeLinecap: 'round' };

const PICTURES = {
  write: (
    <g {...L}>
      <path d="M8 31.500 10.400 23 26.500 6.900a3.300 3.300 0 0 1 4.700 0l1.900 1.900a3.300 3.300 0 0 1 0 4.700L17 29.600z" fill="#ffd866" />
      <path d="M8 31.500 10.400 23l6.600 6.600z" fill="#fff7ec" />
      <path d="m23.200 10.200 6.600 6.600 3.300-3.300a3.300 3.300 0 0 0 0-4.700l-1.900-1.900a3.300 3.300 0 0 0-4.700 0z" fill="#f58aa6" />
      <path d="M8 31.500l3.200-.9-2.300-2.300z" fill="#3b1226" />
    </g>
  ),
  wall: (
    <g {...L}>
      <rect x="4" y="6" width="32" height="28" rx="4" fill="#e2b37c" />
      <rect x="9" y="12.500" width="10" height="13" rx="1" fill="#fff7ec" transform="rotate(-6 14 19)" />
      <rect x="21.500" y="14" width="10" height="9" rx="1" fill="#8fd3ea" transform="rotate(7 26 18)" />
      <circle cx="14" cy="11.500" r="2.600" fill="#e5355f" />
      <circle cx="27.200" cy="13" r="2.600" fill="#8cc46a" />
      <path d="M22 28.500h9" />
    </g>
  ),
  letters: (
    <g {...L}>
      <rect x="4" y="9" width="32" height="23" rx="3" fill="#fff7ec" />
      <path d="M5 11.500 18.200 22a3 3 0 0 0 3.600 0L35 11.500" fill="#f9c3d2" />
      <path d="M20 27.200c-3.600-2.600-5.200-4.300-5.200-6.400a2.700 2.700 0 0 1 5.200-1 2.700 2.700 0 0 1 5.200 1c0 2.100-1.600 3.800-5.200 6.400z" fill="#e5355f" />
    </g>
  ),
  profile: (
    <g {...L}>
      <path d="M5.500 34c.6-7.200 6-11 14.500-11s13.900 3.800 14.500 11z" fill="#c9b3ec" />
      <circle cx="20" cy="14.500" r="8" fill="#ffe3c9" />
      <path d="M12 14c-.8-6.400 3.300-9.400 8-9.400s8.800 3 8 9.400c-3-.6-4.700-2-6-4.400-2 2.700-5.600 4.200-10 4.400z" fill="#a35a3a" />
      <path d="M17.500 24.500 20 27l2.500-2.500" fill="none" />
    </g>
  ),
};

export const Icon = ({ name, size = 32 }) => <svg className="icon" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">{PICTURES[name]}</svg>;
