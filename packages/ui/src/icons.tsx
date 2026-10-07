import { suppliedIcon } from './design-assets';
import {
  faArrowLeft,
  faArrowRight,
  faArrowUp,
  faBars,
  faXmark,
  faMagnifyingGlass,
  faCalendarDays,
  faComments,
  faEye,
  faLock,
  faUser,
  faShieldHalved,
  faHeadset,
  faWallet,
  faBookOpen,
  faBuilding,
  faTableCellsLarge,
  faWandMagicSparkles,
  faPhone,
  faServer,
  faBell,
  faChevronDown,
  faChevronLeft,
  faChevronRight,
  faClock,
  faVideo,
  faCheck,
  faHeart,
  faStar,
  faGlobe,
  faEllipsis,
  faCircleQuestion,
  faLeaf,
  faEnvelope,
  faArrowRightFromBracket,
  faSliders,
  faDownload,
  faCirclePlay,
  faBookmark,
  faSun,
  faMoon,
  faLink,
  faShareNodes,
} from '@fortawesome/free-solid-svg-icons';
const icons = {
  arrow: faArrowLeft,
  right: faArrowRight,
  up: faArrowUp,
  menu: faBars,
  close: faXmark,
  search: faMagnifyingGlass,
  calendar: faCalendarDays,
  comments: faComments,
  eye: faEye,
  lock: faLock,
  user: faUser,
  shield: faShieldHalved,
  headset: faHeadset,
  wallet: faWallet,
  book: faBookOpen,
  building: faBuilding,
  grid: faTableCellsLarge,
  sparkles: faWandMagicSparkles,
  phone: faPhone,
  server: faServer,
  bell: faBell,
  down: faChevronDown,
  chevron: faChevronLeft,
  next: faChevronRight,
  clock: faClock,
  video: faVideo,
  check: faCheck,
  heart: faHeart,
  star: faStar,
  globe: faGlobe,
  more: faEllipsis,
  help: faCircleQuestion,
  leaf: faLeaf,
  mail: faEnvelope,
  exit: faArrowRightFromBracket,
  filter: faSliders,
  download: faDownload,
  play: faCirclePlay,
  bookmark: faBookmark,
  sun: faSun,
  moon: faMoon,
  link: faLink,
  share: faShareNodes,
};
const artwork: Partial<Record<keyof typeof icons, number>> = {
  search: 37,
  calendar: 3,
  comments: 9,
  eye: 26,
  lock: 33,
  user: 78,
  shield: 27,
  headset: 10,
  wallet: 28,
  book: 17,
  building: 41,
  grid: 59,
  sparkles: 47,
  phone: 85,
  bell: 31,
  clock: 4,
  video: 73,
  check: 34,
  heart: 61,
  star: 88,
  globe: 22,
  help: 15,
  leaf: 48,
  mail: 32,
  filter: 39,
  download: 93,
  play: 72,
  bookmark: 54,
  moon: 46,
  link: 66,
  share: 65,
};
export type IconName = keyof typeof icons;
export function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  const supplied = artwork[name];
  if (supplied)
    return (
      <img
        className={`icon artwork-icon ${className}`}
        src={suppliedIcon(supplied)}
        width={24}
        height={24}
        alt=""
        aria-hidden="true"
        loading="lazy"
      />
    );
  const [width, height, , , data] = icons[name].icon;
  return (
    <svg
      className={`icon ${className}`}
      viewBox={`0 0 ${width} ${height}`}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {(Array.isArray(data) ? data : [data]).map((d, i) => (
        <path d={d} key={i} />
      ))}
    </svg>
  );
}
