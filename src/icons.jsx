import {
  Compass as CompassIcon, BookOpen as BookOpenIcon, Sparkles as SparklesIcon,
  Settings as SettingsIcon, ArrowRight as ArrowRightIcon, ArrowLeft as ArrowLeftIcon,
  RotateCw as RotateCwIcon, Check as CheckIcon, X as XIcon, Plus as PlusIcon,
  Camera as CameraIcon, Download as DownloadIcon, Upload as UploadIcon,
  Trash2 as Trash2Icon, Share2 as Share2Icon, Home as HomeIcon,
  Footprints as FootprintsIcon, Clock as ClockIcon, Users as UsersIcon,
  Leaf as LeafIcon, Search as SearchIcon, AudioLines as AudioLinesIcon,
  ScanEye as ScanEyeIcon, Palette as PaletteIcon, Archive as ArchiveIcon,
  FlaskConical as FlaskConicalIcon, CloudSun as CloudSunIcon, ChevronRight as ChevronRightIcon,
  BatteryLow as BatteryLowIcon, BatteryMedium as BatteryMediumIcon,
  BatteryFull as BatteryFullIcon, Grid3X3 as Grid3X3Icon, WifiOff as WifiOffIcon, Heart as HeartIcon, Layers as LayersIcon, Flame as FlameIcon, UserRound as UserRoundIcon,
} from 'lucide-react';

// Icons supplement visible labels or explicitly named buttons. Hiding these
// decorative SVGs keeps screen readers from announcing duplicate content.
const decorative = Component => function DecorativeIcon(props) {
  return <Component aria-hidden="true" focusable="false" {...props}/>;
};

export const Compass = decorative(CompassIcon);
export const BookOpen = decorative(BookOpenIcon);
export const Sparkles = decorative(SparklesIcon);
export const Settings = decorative(SettingsIcon);
export const ArrowRight = decorative(ArrowRightIcon);
export const ArrowLeft = decorative(ArrowLeftIcon);
export const RotateCw = decorative(RotateCwIcon);
export const Check = decorative(CheckIcon);
export const X = decorative(XIcon);
export const Plus = decorative(PlusIcon);
export const Camera = decorative(CameraIcon);
export const Download = decorative(DownloadIcon);
export const Upload = decorative(UploadIcon);
export const Trash2 = decorative(Trash2Icon);
export const Share2 = decorative(Share2Icon);
export const Home = decorative(HomeIcon);
export const Footprints = decorative(FootprintsIcon);
export const Clock = decorative(ClockIcon);
export const Users = decorative(UsersIcon);
export const Leaf = decorative(LeafIcon);
export const Search = decorative(SearchIcon);
export const AudioLines = decorative(AudioLinesIcon);
export const ScanEye = decorative(ScanEyeIcon);
export const Palette = decorative(PaletteIcon);
export const Archive = decorative(ArchiveIcon);
export const FlaskConical = decorative(FlaskConicalIcon);
export const CloudSun = decorative(CloudSunIcon);
export const ChevronRight = decorative(ChevronRightIcon);
export const BatteryLow = decorative(BatteryLowIcon);
export const BatteryMedium = decorative(BatteryMediumIcon);
export const BatteryFull = decorative(BatteryFullIcon);
export const Grid3X3 = decorative(Grid3X3Icon);
export const WifiOff = decorative(WifiOffIcon);
export const Heart = decorative(HeartIcon);
export const Layers = decorative(LayersIcon);
export const Flame = decorative(FlameIcon);
export const UserRound = decorative(UserRoundIcon);
