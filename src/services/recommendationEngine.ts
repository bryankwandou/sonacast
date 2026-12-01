import { ARTISTS_DIRECTORY, type IndexedArtist } from '../data/artists800';
import type {
  EqPreset,
  LyricLine,
  MoodPreset,
  MusicFlagDimension,
  RepeatMode,
  Track,
  TrackMusicFlags,
  UserPlaylist
} from '../types';

const STORAGE_KEY = 'sonacast_rec_engine_v1';

export interface RecommendationState {
  likedTracks: Track[];
  recentTracks: Track[];
  playlists: UserPlaylist[];
  artistAffinity: Record<string, number>;
  genreAffinity: Record<string, number>;
  skippedAtByTrackId: Record<string, number>;
  shuffle: boolean;
  repeatMode: RepeatMode;
  autoplayDefaultApplied?: boolean;
  playbackRate: number;
  eqPreset: EqPreset;
  crossfadeSeconds: number;
}

export const DEFAULT_RECOMMENDATION_STATE: RecommendationState = {
  likedTracks: [],
  recentTracks: [],
  playlists: [],
  artistAffinity: {},
  genreAffinity: {},
  skippedAtByTrackId: {},
  shuffle: false,
  repeatMode: 'off',
  autoplayDefaultApplied: true,
  playbackRate: 1,
  eqPreset: 'flat',
  crossfadeSeconds: 2
};

export type MoodLabelKey =
  | 'moodAll'
  | 'moodFocus'
  | 'moodChill'
  | 'moodUpbeat'
  | 'moodWorkout'
  | 'moodLateNight'
  | 'moodParty'
  | 'moodRomance'
  | 'moodSleep'
  | 'moodIndonesian'
  | 'moodClassic'
  | 'moodAcoustic';

export const MOOD_PRESETS: {
  id: MoodPreset;
  labelKey: MoodLabelKey;
  bpmRange: [number, number];
  searchQuery: string;
}[] = [
  { id: 'all', labelKey: 'moodAll', bpmRange: [60, 180], searchQuery: 'Top Hits' },
  { id: 'focus', labelKey: 'moodFocus', bpmRange: [60, 108], searchQuery: 'Deep Focus Instrumental' },
  { id: 'chill', labelKey: 'moodChill', bpmRange: [65, 105], searchQuery: 'Chill Vibes' },
  { id: 'upbeat', labelKey: 'moodUpbeat', bpmRange: [110, 145], searchQuery: 'Happy Hits Pop' },
  { id: 'workout', labelKey: 'moodWorkout', bpmRange: [120, 178], searchQuery: 'Workout Energy' },
  { id: 'lateNight', labelKey: 'moodLateNight', bpmRange: [62, 108], searchQuery: 'Late Night R&B' },
  { id: 'party', labelKey: 'moodParty', bpmRange: [118, 165], searchQuery: 'Party Dance Hits' },
  { id: 'romance', labelKey: 'moodRomance', bpmRange: [65, 110], searchQuery: 'Love Songs Ballads' },
  { id: 'sleep', labelKey: 'moodSleep', bpmRange: [50, 92], searchQuery: 'Sleep Piano Ambient' },
  { id: 'indonesian', labelKey: 'moodIndonesian', bpmRange: [70, 130], searchQuery: 'Musik Indonesia Hits' },
  { id: 'classic', labelKey: 'moodClassic', bpmRange: [75, 140], searchQuery: 'Classic Greatest Hits' },
  { id: 'acoustic', labelKey: 'moodAcoustic', bpmRange: [62, 114], searchQuery: 'Acoustic Session' }
];

export function getMoodLabel(
  mood: MoodPreset,
  translations: Record<MoodLabelKey, string>
): string {
  const preset = MOOD_PRESETS.find((item) => item.id === mood);
  return preset ? translations[preset.labelKey] : translations.moodAll;
}

export function getMoodSearchQuery(mood: MoodPreset): string {
  const preset = MOOD_PRESETS.find((item) => item.id === mood);
  return preset ? preset.searchQuery : 'Top Hits';
}

type GenreFamily =
  | 'pop'
  | 'rock'
  | 'hiphop'
  | 'electronic'
  | 'rnb'
  | 'kpop'
  | 'jpop'
  | 'cpop'
  | 'indonesian'
  | 'indian'
  | 'arabic'
  | 'latin'
  | 'french'
  | 'german'
  | 'italian'
  | 'turkish'
  | 'brazilian'
  | 'european'
  | 'sea'
  | 'country'
  | 'afrobeats'
  | 'worship'
  | 'nasheed'
  | 'holiday'
  | 'kids'
  | 'acoustic'
  | 'jazz'
  | 'classical'
  | 'global';

export type SonicClassId =
  | 'piano_neoclassical'
  | 'soundtrack_epic'
  | 'sacred_christian_worship'
  | 'islamic_nasheed_spiritual'
  | 'holiday_seasonal'
  | 'kids_family_nursery'
  | 'indo_timur_hits'
  | 'indo_pop_ballad'
  | 'indo_band_rock'
  | 'indo_indie_folk'
  | 'indo_koplo_dangdut'
  | 'indian_south_asian'
  | 'arabic_middle_east'
  | 'cpop_mandopop'
  | 'euro_french_pop'
  | 'euro_german_pop'
  | 'euro_italian_pop'
  | 'euro_other_regional'
  | 'turkish_anatolian'
  | 'brazil_lusophone'
  | 'sea_thai_viet_opm'
  | 'rnb_late_soul'
  | 'classic_global_legend'
  | 'modern_chart_pop'
  | 'country_americana'
  | 'reggae_afrobeats_dancehall'
  | 'kpop_idol'
  | 'jpop_city_anime'
  | 'alt_indie_rock'
  | 'heavy_metal_hard'
  | 'electronic_dance_synth'
  | 'hiphop_rap_trap'
  | 'jazz_blues_acoustic'
  | 'latin_global';

export interface SonicClassProfile {
  classId: SonicClassId;
  classLabel: string;
  isInstrumental: boolean;
  compatibleClasses: SonicClassId[];
  peerArtists: string[];
  keywords: string[];
}

export const SONIC_CLASS_PROFILES: Record<SonicClassId, SonicClassProfile> = {
  piano_neoclassical: {
    classId: 'piano_neoclassical',
    classLabel: 'Piano & Neoclassical',
    isInstrumental: true,
    compatibleClasses: ['soundtrack_epic', 'jazz_blues_acoustic'],
    peerArtists: ['Yiruma', 'Ludovico Einaudi', 'Max Richter', 'Joe Hisaishi', 'Frederic Chopin', 'Ryuichi Sakamoto'],
    keywords: ['chopin', 'debussy', 'mozart', 'beethoven', 'yiruma', 'ludovico einaudi', 'max richter', 'ryuichi sakamoto', 'joe hisaishi', 'lang lang', 'yo-yo ma', '2cellos']
  },
  soundtrack_epic: {
    classId: 'soundtrack_epic',
    classLabel: 'Film Score & Orchestral',
    isInstrumental: true,
    compatibleClasses: ['piano_neoclassical'],
    peerArtists: ['Hans Zimmer', 'John Williams', 'Ramin Djawadi', 'Howard Shore', 'Ennio Morricone', 'Ludwig Goransson'],
    keywords: ['hans zimmer', 'john williams', 'ramin djawadi', 'howard shore', 'ennio morricone', 'thomas bergersen', 'two steps from hell', 'hiroyuki sawano', 'kensuke ushio']
  },
  sacred_christian_worship: {
    classId: 'sacred_christian_worship',
    classLabel: 'Christian, Catholic & Liturgical Worship',
    isInstrumental: false,
    compatibleClasses: [],
    peerArtists: ['Hillsong United', 'Elevation Worship', 'Lauren Daigle', 'Chris Tomlin', 'Phil Wickham', 'Matt Maher', 'Bethel Music', 'JPCC Worship'],
    keywords: [
      'hillsong united', 'hillsong worship', 'hillsong young & free', 'hillsong', 'elevation worship',
      'bethel music', 'maverick city music', 'lauren daigle', 'chris tomlin', 'phil wickham',
      'brandon lake', 'matt maher', 'matt redman', 'michael w. smith', 'casting crowns', 'mercyme',
      'for king & country', 'for king and country', 'tobymac', 'zach williams', 'anne wilson',
      'tauren wells', 'cece winans', 'kirk franklin', 'tasha cobbs', 'sinach', 'don moen',
      'darlene zschech', 'kari jobe', 'cody carnes', 'cory asbury', 'jeremy camp', 'matthew west',
      'crowder', 'we the kingdom', 'jesus culture', 'upperroom', 'keith & kristyn getty',
      'audrey assad', 'dan schutte', 'marty haugen', 'john michael talbot', 'taize', 'taizé',
      'the priests', 'benedictines of mary', 'gregorian', 'jpcc worship', 'true worshippers',
      'symphony worship', 'ndc worship', 'gms live', 'natashia nikita', 'maria shandi', 'franky sihombing',
      'sari simorangkir', 'jacqlien celosse', 'sidney mohede', 'jonathan prawira', 'welyar kauntu',
      'madah bakti', 'puji syukur', 'kidung jemaat', 'gereja katolik', 'koor gereja'
    ]
  },
  islamic_nasheed_spiritual: {
    classId: 'islamic_nasheed_spiritual',
    classLabel: 'Islamic Nasheed, Sholawat & Spiritual',
    isInstrumental: false,
    compatibleClasses: [],
    peerArtists: ['Maher Zain', 'Sami Yusuf', 'Harris J', 'Mesut Kurtis', 'Opick', 'Haddad Alwi', 'Sabyan Gambus'],
    keywords: [
      'maher zain', 'sami yusuf', 'mesut kurtis', 'harris j', 'humood alkhudher', 'opick',
      'haddad alwi', 'sulis', 'nissa sabyan', 'sabyan gambus', 'ai khodijah', 'veve zulfikar',
      'raihan', 'rabbani', 'debu', 'mishary rashid'
    ]
  },
  holiday_seasonal: {
    classId: 'holiday_seasonal',
    classLabel: 'Holiday & Seasonal Classics',
    isInstrumental: false,
    compatibleClasses: [],
    peerArtists: ['Michael Buble', 'Bing Crosby', 'Brenda Lee', 'Bobby Helms', 'Nat King Cole', 'Andy Williams'],
    keywords: ['bing crosby', 'brenda lee', 'bobby helms', 'burl ives', 'pentatonix holiday', 'trans-siberian orchestra']
  },
  kids_family_nursery: {
    classId: 'kids_family_nursery',
    classLabel: 'Kids, Family & Nursery',
    isInstrumental: false,
    compatibleClasses: [],
    peerArtists: ['Pinkfong', 'Cocomelon', 'Super Simple Songs', 'The Wiggles', 'BabyBus', 'Little Baby Bum'],
    keywords: ['pinkfong', 'cocomelon', 'super simple songs', 'the wiggles', 'babybus', 'little baby bum', 'kidz bop', 'raffi']
  },
  indian_south_asian: {
    classId: 'indian_south_asian',
    classLabel: 'Indian & Bollywood Hits',
    isInstrumental: false,
    compatibleClasses: [],
    peerArtists: ['Arijit Singh', 'Shreya Ghoshal', 'A.R. Rahman', 'Atif Aslam', 'Pritam', 'Diljit Dosanjh', 'AP Dhillon', 'Anirudh Ravichander'],
    keywords: [
      'arijit singh', 'shreya ghoshal', 'a.r. rahman', 'ar rahman', 'atif aslam', 'pritam',
      'vishal-shekhar', 'vishal mishra', 'badshah', 'diljit dosanjh', 'ap dhillon', 'shubh',
      'sidhu moose wala', 'siddhu moose wala', 'sanjay leela bhansali', 'sonu nigam',
      'alka yagnik', 'udit narayan', 'lata mangeshkar', 'kishore kumar', 'asha bhosle',
      'mohammed rafi', 'mahendra kapoor', 'mahendra sharma', 'shankar mahadevan',
      'armaan malik', 'jubin nautiyal', 'darshan raval', 'neha kakkar', 'tony kakkar',
      'sunidhi chauhan', 'kumar sanu', 'kavita krishnamurthy', 'mohit chauhan', 'shaan',
      'rahat fateh ali khan', 'nusrat fateh ali khan', 'ali sethi', 'shae gill',
      'anirudh ravichander', 'ilayaraja', 'ilaiyaraaja', 'yuvan shankar raja', 'sid sriram',
      'mani sharma', 'devi sri prasad', 'thaman', 'm.m. keeravani', 'anuv jain',
      'jasleen royal', 'b praak', 'akhil sachdeva', 'tulsi kumar', 'palak muchhal',
      'sachet tandon', 'parampara tandon', 'amit trivedi', 'mithoon', 'tanishk bagchi',
      'sachin-jigar', 'salim-sulaiman', 'himesh reshammiya', 'yo yo honey singh',
      'honey singh', 'guru randhawa', 'karan aujla', 'panjabi mc', 'sukhwinder singh',
      'rekha bhardwaj', 'kailash kher', 'daler mehndi', 'mika singh', 'shilpa rao',
      'jonita gandhi', 'asees kaur', 'neeti mohan', 'monali thakur', 'benny dayal',
      'nakash aziz', 'dhanush', 'rahul sipligunj', 'osman mir', 'vaishali made',
      'siddharth-garima', 'jaswinder singh', 'shiraz uppal', 'jai uttal', 't-series',
      'zee music', 'saregama', 'tips official', 'yash raj', 'sony music india', 'aditya music'
    ]
  },
  arabic_middle_east: {
    classId: 'arabic_middle_east',
    classLabel: 'Arabic & Middle East',
    isInstrumental: false,
    compatibleClasses: [],
    peerArtists: ['Amr Diab', 'Nancy Ajram', 'Elissa', 'Fairuz', 'Maher Zain', 'Sami Yusuf'],
    keywords: [
      'amr diab', 'nancy ajram', 'elissa', 'fairuz', 'maher zain', 'sami yusuf',
      'mesut kurtis', 'harris j', 'humood alkhudher', 'oum', 'didine canon 16',
      'saad lamjarred', 'mohamed ramadan', 'sherine', 'tamer hosny', 'wael kfoury',
      'kadim al sahir', 'myriam fares', 'assala', 'hussain al jassmi', 'cheb khaled', 'soolking'
    ]
  },
  indo_timur_hits: {
    classId: 'indo_timur_hits',
    classLabel: 'Indo Timur & Eastern Pop',
    isInstrumental: false,
    compatibleClasses: ['indo_pop_ballad', 'indo_indie_folk'],
    peerArtists: [
      'Dian Sorowea', 'Dandy Barakati', 'Silet Open Up', 'Juan Reza',
      'Wizz Baker', 'Fresly Nikijuluw', 'Toton Caribo', 'Mace Purba', 'Jacson Zeran',
      'Justy Aldrin', 'Vicky Salamor', 'Mario G Klau', 'Gihon Marel', 'Ecko Show',
      'Raim Laode', 'Chesylino', 'Gery Gany', 'Shine Of Black', 'Glen Sebastian',
      'Faris Adam', 'Doddie Latuharhary', 'Mitha Talahatu', 'Putry Pasanea', 'Kapthenpurek'
    ],
    keywords: [
      'near', 'dian sorowea', 'dandy barakati', 'dante nababan', 'silet open up', 'juan reza',
      'wizz baker', 'fresly nikijuluw', 'toton caribo', 'mace purba', 'jacson zeran',
      'jacson seran', 'jecson zeran', 'justy aldrin', 'vicky salamor', 'mario g klau', 'gihon marel',
      'ecko show', 'raim laode', 'chesylino', 'gery gany', 'shine of black',
      'ona hetharua', 'mitha talahatu', 'glen sebastian', 'glenn sebastian', 'doddie latuharhary',
      'yochen amos', 'whllyano', 'nyong franco', 'marvey kaya',
      'faris adam', 'diva aurel', 'tenxi', 'naykilla', 'jemsii', 'm.a.c', 'mor m.a.c', 'mac papua',
      'nino minggo', 'ichad bless', 'kapthenpurek', 'putry pasanea', 'putri pasanea',
      'mona latumahina', 'willy sopacua', 'chaken supusepa', 'ryo domara', 'piche kota',
      'novia bachmid', 'yopie latul', 'loela drakel', 'eno smaper', 'chelz'
    ]
  },
  indo_pop_ballad: {
    classId: 'indo_pop_ballad',
    classLabel: 'Indo Pop & Ballad Soul',
    isInstrumental: false,
    compatibleClasses: ['indo_timur_hits', 'indo_band_rock', 'indo_indie_folk'],
    peerArtists: ['Tulus', 'Raisa', 'Mahalini', 'Bernadya', 'Tiara Andini', 'Nadin Amizah', 'Andmesh', 'Afgan', 'Judika', 'Lyodra'],
    keywords: [
      'tulus', 'raisa', 'afgan', 'afgansyah reza', 'glenn fredly', 'judika', 'mahalini',
      'tiara andini', 'lyodra', 'ziva magnolya', 'bernadya', 'nadin amizah', 'pamungkas',
      'rizky febian', 'juicy luicy', 'virgoun', 'budi doremi', 'rossa', 'bunga citra lestari',
      'isyana sarasvati', 'yura yunita', 'sal priadi', 'siti nurhaliza',
      'andmesh', 'jaz', 'cakra khan', 'fabio asher', 'anggi marito',
      'keisya levronka', 'nyoman paul', 'rony parulian', 'aziz hedra', 'brisia jodie',
      'stevan pasaribu', 'mahen', 'anji', 'marcell', 'krisdayanti', 'melly goeslaw',
      'nadhif basalamah', 'batas senja', 'the lantis', 'ghea indrawari', 'ari lasso',
      'fadhilah intan', 'awdella', 'salma salsabil', 'nabila taqiyyah', 'meiska',
      'ardhito pramono', 'rendy pandugo', 'vidi aldiano', 'kaleb j', 'arash buana',
      'gangga', 'adrian khalif', 'tri suaka', 'nabila maharani', 'raffa affar', 'arief',
      'thomas arya', 'ipank', 'fauzana', 'rayola', 'david iztambul', 'gloria jessica',
      'ade govinda', 'yovie widianto', 'andi rianto', 'ruth sahanaya', 'titi dj',
      'vina panduwinata', 'gita gutawa', 'sherina', 'marion jola', 'arsy widianto',
      'nike ardilla', 'sandhy sondoro', 'tompi', 'maudy ayunda', 'agnez mo',
      'cinta laura', 'diskoria', 'laleilmanino', 'ara johari', 'aisha retno', 'andra respati'
    ]
  },
  indo_band_rock: {
    classId: 'indo_band_rock',
    classLabel: 'Indo Band & Pop Rock',
    isInstrumental: false,
    compatibleClasses: ['indo_pop_ballad', 'indo_indie_folk', 'indo_timur_hits'],
    peerArtists: ['Sheila On 7', 'Dewa 19', 'Noah', 'Padi', 'Peterpan', 'Gigi', 'Ada Band', 'Chrisye', 'Nidji'],
    keywords: [
      'dewa 19', 'sheila on 7', 'noah', 'peterpan', 'padi', 'padi reborn', 'gigi',
      'ada band', 'chrisye', 'ungu', 'nidji', 'd\'masiv', 'letto', 'slank', 'armada',
      'seventeen', 'kahitna', 'yovie', 'vierratale', 'vierra', 'geisha', 'for revenge',
      'last child', 'samsons', 'kotak', 'kerispatih', 'naff', 'drive', 'ran', 'hivi', 'maliq',
      'wali', 'kangen band', 'st12', 'andra & the backbone', 'ratu', 'duo maia', 'repvblik',
      'setia band', 'd\'bagindas', 'hijau daun', 'vagetoz', 'dadali', 'radja', 'element',
      'kla project', 'koes plus', 'once mekel', 'cokelat', 'j-rocks', 'bondan prakoso',
      'tipe-x', 'jamrud', 'the changcuters', 'naif', 'ebiet g. ade', 'superman is dead',
      'the adams'
    ]
  },
  indo_indie_folk: {
    classId: 'indo_indie_folk',
    classLabel: 'Indo Indie & Folk',
    isInstrumental: false,
    compatibleClasses: ['indo_pop_ballad', 'indo_band_rock', 'indo_timur_hits'],
    peerArtists: ['Hindia', 'Payung Teduh', 'Fourtwnty', 'Efek Rumah Kaca', 'Reality Club', 'Banda Neira', 'Feby Putri', 'Kunto Aji'],
    keywords: [
      'hindia', 'baskara putra', 'feast', '.feast', 'efek rumah kaca', 'payung teduh',
      'fourtwnty', 'banda neira', 'reality club', 'barasuara', 'feby putri', 'kunto aji',
      'fiersa besari', 'dere', 'idgitaf', 'iwan fals', 'danilla', 'dialog dini hari',
      'stars and rabbit', 'soegi bornean', 'perunggu', 'lomba sihir', 'bilal indrajaya',
      'coldiac', 'oslo ibrahim', 'teddy adhitya', 'mocca', 'sore', 'float',
      'endah n rhesa', 'adhitia sofyan', 'jason ranti', 'iksan skuter', 'nosstress',
      'silampukau', 'ari lesmana', 'enau'
    ]
  },
  indo_koplo_dangdut: {
    classId: 'indo_koplo_dangdut',
    classLabel: 'Indo Dangdut & Koplo',
    isInstrumental: false,
    compatibleClasses: ['indo_band_rock', 'indo_timur_hits'],
    peerArtists: ['Denny Caknan', 'Happy Asmara', 'Guyon Waton', 'NDX A.K.A.', 'Didi Kempot', 'Gilga Sahid', 'Ndarboy Genk', 'Aftershine', 'Lesti Kejora'],
    keywords: [
      'denny caknan', 'happy asmara', 'ndx a.k.a.', 'ndx a.k.a', 'ndx', 'guyon waton',
      'didi kempot', 'rhoma irama', 'muslih fvnky', 'masdddho', 'ndarboy genk', 'ndarboy',
      'aftershine', 'wahyu', 'lesti kejora', 'lesti', 'gilga sahid', 'via vallen',
      'nella kharisma', 'yeni inka', 'niken salindry', 'siti badriah', 'ayu ting ting',
      'dewi perssik', 'elvy sukaesih', 'farel prayoga', 'woro widowati', 'difarina indra',
      'arlida putri', 'shinta arsinta', 'esa risty', 'gildcoustic', 'omwawes', 'pendhoza',
      'dory harsa', 'abah lala', 'evan loss', 'hendra kumbara'
    ]
  },
  rnb_late_soul: {
    classId: 'rnb_late_soul',
    classLabel: 'R&B & Late-Night Soul',
    isInstrumental: false,
    compatibleClasses: ['modern_chart_pop', 'hiphop_rap_trap', 'jazz_blues_acoustic'],
    peerArtists: ['Frank Ocean', 'The Weeknd', 'SZA', 'Daniel Caesar', 'Giveon', 'Brent Faiyaz', 'Joji', 'NIKI', 'Khalid'],
    keywords: ['the weeknd', 'frank ocean', 'sza', 'daniel caesar', 'giveon', 'brent faiyaz', 'joji', 'niki', 'khalid', 'h.e.r.', 'summer walker', 'usher', 'alicia keys', 'john legend', 'miguel', 'anderson .paak', 'steve lacy', 'kali uchis', 'keshi', 'sade']
  },
  classic_global_legend: {
    classId: 'classic_global_legend',
    classLabel: 'Classic Global Anthem',
    isInstrumental: false,
    compatibleClasses: ['alt_indie_rock', 'jazz_blues_acoustic', 'modern_chart_pop'],
    peerArtists: ['Queen', 'The Beatles', 'Michael Jackson', 'Fleetwood Mac', 'Elton John', 'Whitney Houston', 'Eagles', 'ABBA'],
    keywords: ['queen', 'the beatles', 'beatles', 'michael jackson', 'whitney houston', 'elton john', 'fleetwood mac', 'eagles', 'abba', 'billy joel', 'stevie wonder', 'prince', 'george michael', 'celine dion', 'mariah carey', 'pink floyd', 'led zeppelin', 'rolling stones', 'phil collins']
  },
  cpop_mandopop: {
    classId: 'cpop_mandopop',
    classLabel: 'Chinese Mandopop & Cantopop',
    isInstrumental: false,
    compatibleClasses: [],
    peerArtists: ['Jay Chou', 'JJ Lin', 'G.E.M.', 'Eason Chan', 'Eric Chou', 'Mayday', 'Joker Xue', 'Faye Wong'],
    keywords: [
      'jay chou', 'jj lin', 'eason chan', 'eric chou', 'mayday', 'faye wong', 'teresa teng',
      'wang leehom', 'jolin tsai', 'joker xue', 'ronghao li', 'li ronghao', 'hebe tien',
      'jacky cheung', 'andy lau', 'leslie cheung', 'zhou shen', 'mao buyi', 'hua chenyu',
      'wang sulong', 'silence wang', 'ren ran', 'accusefive', 'sodagreen', 'yoga lin',
      'jam hsiao', 'crowd lu', 'tanya chua', 'wakin chau', 'richie jen', 'yu wenwen',
      'kelly yu', 'angela zhang', 'cyndi wang', 'stefanie sun', 'fish leong', 'rene liu',
      'david tao', 'khalil fong', 'hins cheung', 'zhang bichen', 'liu yuning', 'phoenix legend'
    ]
  },
  euro_french_pop: {
    classId: 'euro_french_pop',
    classLabel: 'French Pop & Chanson',
    isInstrumental: false,
    compatibleClasses: [],
    peerArtists: ['Stromae', 'Indila', 'Aya Nakamura', 'Gims', 'Angele', 'Louane', 'Vianney', 'Slimane'],
    keywords: [
      'stromae', 'indila', 'aya nakamura', 'maitre gims', 'gims', 'angele', 'angèle', 'louane',
      'vianney', 'slimane', 'zaz', 'kendji girac', 'christine and the queens', 'mylène farmer',
      'mylene farmer', 'johnny hallyday', 'edith piaf', 'édith piaf', 'charles aznavour',
      'julien doré', 'julien dore', 'clara luciani', 'camille', 'pomme', 'dadju', 'ninho', 'jul',
      'pnL', 'lomepal', 'orelsan', 'jain', 'videoclub', 'françoise hardy', 'francoise hardy',
      'joe dassin', 'renaud', 'jean-jacques goldman', 'serge gainsbourg', 'soprano', 'vitaa'
    ]
  },
  euro_german_pop: {
    classId: 'euro_german_pop',
    classLabel: 'German Pop, Rap & Schlager',
    isInstrumental: false,
    compatibleClasses: [],
    peerArtists: ['Nena', 'Apache 207', 'Mark Forster', 'CRO', 'AnnenMayKantereit', 'Silbermond', 'Ayliva', 'Peter Fox'],
    keywords: [
      'nena', 'apache 207', 'mark forster', 'annenmaykantereit', 'silbermond', 'ayliva', 'peter fox',
      'seeed', 'helene fischer', 'herbert grönemeyer', 'herbert gronemeyer', 'die toten hosen',
      'die ärzte', 'die arzte', 'kraftklub', 'alligatoah', 'bonez mc', 'raf camora', 'luciano',
      'shirin david', 'nina chuba', 'kontra k', 'sido', 'kool savas', 'udo lindenberg',
      'roland kaiser', 'andrea berg', 'sarah connor', 'tim bendzko', 'max giesinger', 'wincent weiss',
      'rammstein', 'till lindemann', 'tokio hotel', 'falco', 'xavier naidoo', 'silbermond', 'cro'
    ]
  },
  euro_italian_pop: {
    classId: 'euro_italian_pop',
    classLabel: 'Italian Pop & Canzone',
    isInstrumental: false,
    compatibleClasses: [],
    peerArtists: ['Laura Pausini', 'Eros Ramazzotti', 'Mahmood', 'Ultimo', 'Tiziano Ferro', 'Annalisa', 'Marco Mengoni'],
    keywords: [
      'laura pausini', 'eros ramazzotti', 'mahmood', 'ultimo', 'tiziano ferro', 'annalisa',
      'marco mengoni', 'pinguini tattici nucleari', 'giorgia', 'elisa', 'andrea bocelli',
      'vasco rossi', 'ligabue', 'jovanotti', 'cesare cremonini', 'zucchero', 'irama', 'lazza',
      'geolier', 'sfera ebbasta', 'ghali', 'fedez', 'adriano celentano', 'ricchi e poveri',
      'gigliola cinquetti', 'domenico modugno', 'toto cutugno', 'al bano', 'angelina mango',
      'elodie', 'rose villain', 'tananai', 'pinguini tattici'
    ]
  },
  euro_other_regional: {
    classId: 'euro_other_regional',
    classLabel: 'European Regional Pop',
    isInstrumental: false,
    compatibleClasses: [],
    peerArtists: ['Suzan & Freek', 'Snelle', 'Sanah', 'Dawid Podsiadlo', 'Veronica Maggio', 'O-Zone', 'Inna', 'Miyagi'],
    keywords: [
      'suzan & freek', 'suzan en freek', 'snelle', 'flemming', 'roxy dekker', 'marco borsato',
      'andre hazes', 'andré hazes', 'bløf', 'blof', 'acda en de munnik', 'antoon', 'maarten',
      'sanah', 'dawid podsiadlo', 'dawid podsiadło', 'taco hemingway', 'vito bambino',
      'sylwia grzeszczak', 'veronica maggio', 'hakan hellstrom', 'håkan hellström',
      'rasmus seebach', 'karpe', 'gilli', 'o-zone', 'ozone', 'haiducii', 'carla\'s dreams',
      'irina rimes', 'the motans', 'smiley', 'parazitii', 'bug mafia',
      'miyagi', 'andy panda', 'zemfira', 'kino', 'basta', 'morgenshtern', 'anna asti', 'macan'
    ]
  },
  turkish_anatolian: {
    classId: 'turkish_anatolian',
    classLabel: 'Turkish Pop & Anatolian',
    isInstrumental: false,
    compatibleClasses: [],
    peerArtists: ['Tarkan', 'Sezen Aksu', 'Semicenk', 'Mabel Matiz', 'Duman', 'Simge', 'Zeynep Bastik'],
    keywords: [
      'tarkan', 'sezen aksu', 'semicenk', 'mabel matiz', 'duman', 'simge', 'zeynep bastik',
      'zeynep bastık', 'gulsen', 'gülşen', 'kenan dogulu', 'sertab erener', 'baris manco',
      'barış manço', 'mustafa sandal', 'murat boz', 'aleyna tilki', 'ezhel', 'ceza', 'sagopa kajmer',
      'yildiz tilbe', 'yıldız tilbe', 'hadise', 'hande yener', 'manga', 'teoman', 'mor ve otesi',
      'athena', 'cem adrian', 'kalben', 'yalin', 'yalın', 'emre aydin', 'madrigal', 'dedubluman'
    ]
  },
  brazil_lusophone: {
    classId: 'brazil_lusophone',
    classLabel: 'Brazilian & Lusophone Pop',
    isInstrumental: false,
    compatibleClasses: [],
    peerArtists: ['Gusttavo Lima', 'Marilia Mendonca', 'Jorge & Mateus', 'Henrique & Juliano', 'Seu Jorge', 'Luan Santana'],
    keywords: [
      'gusttavo lima', 'marilia mendonca', 'marília mendonça', 'jorge & mateus', 'jorge e mateus',
      'henrique & juliano', 'henrique e juliano', 'seu jorge', 'luan santana', 'alok', 'ivete sangalo',
      'wesley safadao', 'michel telo', 'michel teló', 'djavan', 'caetano veloso', 'gilberto gil',
      'chico buarque', 'elis regina', 'legiao urbana', 'charlie brown jr', 'luisa sonza',
      'ludmilla', 'pabllo vittar', 'matue', 'matuê', 'mc kevinho', 'mc hariel', 'zeneto e cristiano',
      'ze neto & cristiano', 'ana castela', 'joao gomes', 'jão', 'salvador sobral', 'mariza'
    ]
  },
  sea_thai_viet_opm: {
    classId: 'sea_thai_viet_opm',
    classLabel: 'Thai, Vietnamese & OPM Hits',
    isInstrumental: false,
    compatibleClasses: [],
    peerArtists: ['Jeff Satur', 'BOWKYLION', 'Son Tung M-TP', 'Hoang Thuy Linh', 'Ben&Ben', 'Moira Dela Torre', 'BINI'],
    keywords: [
      'jeff satur', 'bowkylion', 'three man down', 'tilly birds', 'ink waruntorn', 'bodyslam',
      'nont tanont', '4eve', 'pp krit', 'billkin', 'polycat', 'palmy',
      'son tung m-tp', 'sơn tùng m-tp', 'hoang thuy linh', 'hoàng thùy linh', 'den vau', 'đen vâu',
      'amee', 'mono', 'my tam', 'mỹ tâm', 'ha anh tuan', 'bich phuong', 'duc phuc',
      'ben&ben', 'moira dela torre', 'bini', 'sb19', 'zack tabudlo', 'juan karlos', 'arthur nery',
      'cup of joe', 'tj monterde', 'parokya ni edgar', 'eraserheads', 'silent sanctuary',
      'sarah geronimo', 'regine velasquez'
    ]
  },
  country_americana: {
    classId: 'country_americana',
    classLabel: 'Country & Americana',
    isInstrumental: false,
    compatibleClasses: ['jazz_blues_acoustic'],
    peerArtists: ['Luke Combs', 'Morgan Wallen', 'Chris Stapleton', 'Zach Bryan', 'Lainey Wilson', 'Dolly Parton'],
    keywords: [
      'luke combs', 'morgan wallen', 'chris stapleton', 'zach bryan', 'lainey wilson', 'dolly parton',
      'johnny cash', 'willie nelson', 'george strait', 'alan jackson', 'tim mcgraw', 'faith hill',
      'shania twain', 'carrie underwood', 'miranda lambert', 'kenny chesney', 'blake shelton',
      'keith urban', 'eric church', 'jason aldean', 'kane brown', 'jelly roll', 'shaboozey',
      'tyler childers', 'sturgill simpson', 'garth brooks', 'brooks & dunn', 'zac brown band',
      'bailey zimmerman', 'megan moroney', 'riley green', 'cody johnson', 'ella langley'
    ]
  },
  reggae_afrobeats_dancehall: {
    classId: 'reggae_afrobeats_dancehall',
    classLabel: 'Afrobeats, Reggae & Dancehall',
    isInstrumental: false,
    compatibleClasses: ['rnb_late_soul', 'modern_chart_pop'],
    peerArtists: ['Burna Boy', 'Wizkid', 'Rema', 'Tems', 'Ayra Starr', 'Bob Marley', 'Davido', 'Asake'],
    keywords: [
      'burna boy', 'wizkid', 'rema', 'tems', 'ayra starr', 'davido', 'asake', 'omah lay',
      'ckay', 'fireboy dml', 'kizz daniel', 'victony', 'rugby', 'ruger', 'tyla', 'bob marley',
      'damian marley', 'stephen marley', 'ziggy marley', 'ub40', 'shaggy', 'sean paul',
      'buju banton', 'koffee', 'chronixx', 'protoje', 'popcaan', 'vybz kartel', 'vybz'
    ]
  },
  modern_chart_pop: {
    classId: 'modern_chart_pop',
    classLabel: 'Modern Global Pop',
    isInstrumental: false,
    compatibleClasses: ['rnb_late_soul', 'electronic_dance_synth', 'classic_global_legend'],
    peerArtists: ['Taylor Swift', 'Dua Lipa', 'Ariana Grande', 'Billie Eilish', 'Bruno Mars', 'Ed Sheeran', 'Harry Styles', 'Sabrina Carpenter', 'Olivia Rodrigo'],
    keywords: ['taylor swift', 'dua lipa', 'ariana grande', 'billie eilish', 'olivia rodrigo', 'sabrina carpenter', 'harry styles', 'bruno mars', 'ed sheeran', 'justin bieber', 'shawn mendes', 'charlie puth', 'benson boone', 'teddy swims', 'chappell roan', 'adele', 'sam smith', 'maroon 5', 'lady gaga', 'rihanna', 'katy perry', 'tate mcrae', 'charli xcx', 'gracie abrams', 'troye sivan', 'clairo', 'lana del rey']
  },
  kpop_idol: {
    classId: 'kpop_idol',
    classLabel: 'K-Pop Studio Hits',
    isInstrumental: false,
    compatibleClasses: [],
    peerArtists: ['BTS', 'BLACKPINK', 'NewJeans', 'SEVENTEEN', 'TWICE', 'Stray Kids', 'aespa', 'IVE', 'LE SSERAFIM', 'IU'],
    keywords: ['bts', 'blackpink', 'newjeans', 'seventeen', 'stray kids', 'twice', 'aespa', 'ive', 'le sserafim', 'iu', 'jungkook', 'jennie', 'rose', 'lisa', 'exo', 'nct', 'txt', 'enhypen', 'red velvet', 'itzy', 'babymonster']
  },
  jpop_city_anime: {
    classId: 'jpop_city_anime',
    classLabel: 'J-Pop, Anime & City Pop',
    isInstrumental: false,
    compatibleClasses: [],
    peerArtists: ['YOASOBI', 'Kenshi Yonezu', 'Fujii Kaze', 'Official HIGE DANDism', 'Ado', 'Vaundy', 'Yorushika', 'Aimer'],
    keywords: ['yoasobi', 'kenshi yonezu', 'fujii kaze', 'ado', 'official hige', 'king gnu', 'yorushika', 'vaundy', 'mrs. green apple', 'one ok rock', 'radwimps', 'lisa', 'aimer', 'mariya takeuchi', 'miki matsubara', 'tatsuro yamashita', 'hikaru utada', 'creepy nuts', 'imase']
  },
  alt_indie_rock: {
    classId: 'alt_indie_rock',
    classLabel: 'Alternative & Indie Rock',
    isInstrumental: false,
    compatibleClasses: ['classic_global_legend'],
    peerArtists: ['Coldplay', 'Arctic Monkeys', 'Radiohead', 'Muse', 'Oasis', 'Imagine Dragons', 'OneRepublic', 'Linkin Park'],
    keywords: ['coldplay', 'arctic monkeys', 'radiohead', 'muse', 'oasis', 'imagine dragons', 'onerepublic', 'linkin park', 'nirvana', 'foo fighters', 'green day', 'red hot chili peppers', 'the killers', 'vampire weekend', 'the clash', 'paramore', 'evanescence']
  },
  heavy_metal_hard: {
    classId: 'heavy_metal_hard',
    classLabel: 'Hard Rock & Metal',
    isInstrumental: false,
    compatibleClasses: ['alt_indie_rock'],
    peerArtists: ['Metallica', 'AC/DC', 'Iron Maiden', 'Slipknot', 'Bring Me The Horizon', 'Avenged Sevenfold', 'Guns N\' Roses'],
    keywords: ['metallica', 'iron maiden', 'megadeth', 'slayer', 'slipknot', 'system of a down', 'deftones', 'tool', 'avenged sevenfold', 'bring me the horizon', 'ac/dc', 'guns n\' roses', 'black sabbath', 'burgerkill', 'seringai']
  },
  electronic_dance_synth: {
    classId: 'electronic_dance_synth',
    classLabel: 'Synth-Pop, Electronic & Indie Dance',
    isInstrumental: false,
    compatibleClasses: ['modern_chart_pop', 'rnb_late_soul'],
    peerArtists: ['Tame Impala', 'Daft Punk', 'Calvin Harris', 'Kygo', 'Avicii', 'Fred again..', 'Disclosure', 'The 1975', 'MGMT'],
    keywords: ['tame impala', 'daft punk', 'calvin harris', 'david guetta', 'avicii', 'martin garrix', 'kygo', 'zedd', 'alan walker', 'fred again', 'disclosure', 'peggy gou', 'odesza', 'flume', 'm83', 'skrillex', 'the chainsmokers', 'marshmello', 'tiesto', 'armin van buuren', 'deadmau5', 'justice', 'kavinsky', 'the 1975', 'foster the people', 'mgmt', 'empire of the sun', 'phoenix', 'the neighbourhood', 'cigarettes after sex', 'mac demarco']
  },
  hiphop_rap_trap: {
    classId: 'hiphop_rap_trap',
    classLabel: 'Hip-Hop, Rap & Melodic Trap',
    isInstrumental: false,
    compatibleClasses: ['rnb_late_soul'],
    peerArtists: ['Kendrick Lamar', 'Drake', 'Travis Scott', 'Eminem', 'J. Cole', 'Post Malone', 'Tyler, The Creator', 'Rich Brian'],
    keywords: ['eminem', 'drake', 'kendrick lamar', 'post malone', 'travis scott', 'kanye west', 'jay-z', 'nas', 'tupac', 'notorious', 'snoop dogg', 'j. cole', 'tyler, the creator', 'future', '21 savage', 'metro boomin', 'juice wrld', 'central cee', 'rich brian', 'nf']
  },
  jazz_blues_acoustic: {
    classId: 'jazz_blues_acoustic',
    classLabel: 'Jazz, Acoustic & Warm Vocals',
    isInstrumental: false,
    compatibleClasses: ['rnb_late_soul', 'country_americana', 'classic_global_legend'],
    peerArtists: ['Laufey', 'Norah Jones', 'Frank Sinatra', 'John Mayer', 'Amy Winehouse', 'Miles Davis', 'Chet Baker', 'Bon Iver'],
    keywords: ['laufey', 'norah jones', 'frank sinatra', 'nat king cole', 'chet baker', 'miles davis', 'john coltrane', 'amy winehouse', 'billie holiday', 'ella fitzgerald', 'nina simone', 'john mayer', 'bon iver', 'hozier', 'noah kahan', 'jason mraz', 'passenger']
  },
  latin_global: {
    classId: 'latin_global',
    classLabel: 'Latin & Urbano Rhythms',
    isInstrumental: false,
    compatibleClasses: [],
    peerArtists: ['Bad Bunny', 'Shakira', 'Karol G', 'J Balvin', 'Rosalia', 'Feid', 'Rauw Alejandro', 'Daddy Yankee'],
    keywords: ['bad bunny', 'karol g', 'j balvin', 'maluma', 'ozuna', 'feid', 'rauw alejandro', 'rosalia', 'daddy yankee', 'luis fonsi', 'peso pluma', 'nicki nicole', 'bizarrap', 'bzrp', 'myke towers']
  }
};

export type TrackLanguageRegion =
  | 'id'
  | 'zh'
  | 'ko'
  | 'ja'
  | 'fr'
  | 'de'
  | 'it'
  | 'es'
  | 'pt'
  | 'nl'
  | 'ru'
  | 'tr'
  | 'pl'
  | 'ro'
  | 'nordic'
  | 'th'
  | 'vi'
  | 'tl'
  | 'hi'
  | 'ar'
  | 'other'
  | 'en'
  | 'instrumental';

export interface AudioFeatureVector {
  energy: number;
  valence: number;
  danceability: number;
  acousticness: number;
  instrumentalness: number;
  tempoNorm: number;
}

const INDONESIAN_CLASS_IDS: SonicClassId[] = [
  'indo_timur_hits',
  'indo_pop_ballad',
  'indo_band_rock',
  'indo_indie_folk',
  'indo_koplo_dangdut'
];

const ISOLATED_DOMAIN_CLASSES = new Set<SonicClassId>([
  'sacred_christian_worship',
  'islamic_nasheed_spiritual',
  'holiday_seasonal',
  'kids_family_nursery',
  'indian_south_asian',
  'arabic_middle_east'
]);

const ENGLISH_SUBGENRE_CONSTRAST_CLASSES = new Set<SonicClassId>([
  'heavy_metal_hard',
  'country_americana',
  'hiphop_rap_trap'
]);

// Single-word/short Indonesian artist names that collide with foreign/Indian/K-Pop/European artists
// and therefore require exact primary-artist match + non-foreign sanity checks.
const AMBIGUOUS_INDONESIAN_HOMONYMS = new Set([
  'noah', 'gigi', 'near', 'letto', 'wali', 'padi', 'drive', 'armada', 'ran',
  'jaz', 'anji', 'rossa', 'raisa', 'dere', 'mahen', 'seventeen', 'feast',
  'm.a.c', 'kotak', 'ungu', 'naff', 'slank', 'vierra', 'wahyu', 'arief', 'lesti',
  'sore', 'float', 'mocca', 'naif', 'ratu', 'radja', 'element', 'enau'
]);

const INDIC_SCRIPT_RE = /[\u0900-\u0D7F]/;
const ARABIC_SCRIPT_RE = /[\u0600-\u06FF\u0750-\u077F]/;
const HANGUL_SCRIPT_RE = /[\uAC00-\uD7AF]/;
const JAPANESE_KANA_RE = /[\u3040-\u309F\u30A0-\u30FF\uFF65-\uFF9F]/;
const HANZI_SCRIPT_RE = /[\u4E00-\u9FAF]/;
const CYRILLIC_SCRIPT_RE = /[\u0400-\u04FF]/;
const THAI_SCRIPT_RE = /[\u0E00-\u0E7F]/;
const VIETNAMESE_UNIQUE_RE =
  /[ăđơưĂĐƠƯảãạắằẳẵặấầẩẫậẻẽẹếềểễệỉĩịỏõọốồổỗộởỡợủũụứừửữựỷỹỵ]/;
const TURKISH_UNIQUE_RE = /[ğşıİŞĞŞ]/;
const POLISH_UNIQUE_RE = /[ąćęłńśźżĄĆĘŁŃŚŹŻ]/;
const NORDIC_UNIQUE_RE = /[æøåÆØÅ]/;
const SPANISH_UNIQUE_RE = /[ñ¿¡]/;
const PORTUGUESE_UNIQUE_RE = /[ãõçÃÕ]/;
const GREEK_HEBREW_SCRIPT_RE = /[\u0370-\u03FF\u0590-\u05FF]/;

const SACRED_CHRISTIAN_GENRE_RE =
  /\b(christian|gospel|worship|ccm|praise\s*&\s*worship|praise\s+and\s+worship|catholic|katolik|liturgical|liturgi|gregorian|chant|hymn|kidung|rohani)\b/i;

const SACRED_CHRISTIAN_TITLE_RE =
  /\b(ave maria|agnus dei|kyrie eleison|gloria in excelsis|sanctus|salve regina|pater noster|tantum ergo|o magnum mysterium|panis angelicus|anima christi|magnificat|stabat mater|requiem aeternam|miserere mei|venite adoremus|adeste fideles|o come all ye faithful|taize|taizé|gregorian chant|psalm 23|psalm 91|madah bakti|puji syukur|kidung jemaat|what a beautiful name|oceans \(where feet may fail\)|where feet may fail|who you say i am|10,?000 reasons|goodness of god|way maker|how great is our god|in christ alone|amazing grace|blessed assurance|here i am to worship|great are you lord|build my life|holy spirit you are welcome|reckless love|king of kings|living hope|firm foundation|praise the lord|trust in god|graves into gardens|jireh|tuhan yesus|lagu rohani|rohani kristen|rohani katolik|pujian penyembahan|kasih setiamu|kemenangan terjadi di sini|bagai rajawali|bapa yang kekal|bapa sentuh hatiku|mujizat itu nyata|glory to god|holy night of prayer|hosanna in the highest|mighty to save|cornerstone worship)\b/i;

const SECULAR_RELIGIOUS_PHRASE_TRAPS_RE =
  /\b(take me to church|personal jesus|god'?s plan|oh my god|thank god|pray for me|jesus of suburbia|tuhan beta mau dia|like a prayer|jesus walks|god is a woman|losing my religion|stairway to heaven|heaven is a place|knockin'? on heaven|tears in heaven|just like heaven)\b/i;

const SECULAR_TRAP_ARTISTS = new Set([
  'hozier', 'depeche mode', 'johnny cash', 'drake', 'adele', 'the weeknd', 'green day',
  'vicky salamor', 'madonna', 'kanye west', 'ariana grande', 'r.e.m.', 'led zeppelin',
  'eric clapton', 'the cure', 'seafret', 'martin garrix', 'frank ocean', 'jeff buckley',
  'leonard cohen', 'rufus wainwright', 'alexandra burke'
]);

const ISLAMIC_SPIRITUAL_GENRE_TITLE_RE =
  /\b(nasheed|nasyid|sholawat|salawat|qasidah|marhaban ya ramadhan|ya nabi salam|assalamu alayka|rahmatun lil'?alameen|insha allah|mawlaya|tala al badru|hasbi rabbi|subhanallah|alhamdulillah|allah hu akbar|bismillah|ramadan kareem|debu cinta ilahi|tombo ati)\b/i;

const HOLIDAY_SEASONAL_GENRE_RE = /\b(christmas|holiday|seasonal|xmas)\b/i;
const HOLIDAY_SEASONAL_TITLE_RE =
  /\b(all i want for christmas|last christmas|jingle bells|jingle bell rock|silent night|malam kudus|feliz navidad|rockin'? around the christmas|it'?s beginning to look a lot like christmas|santa tell me|white christmas|winter wonderland|sleigh ride|rudolph the red-nosed|o holy night|frosty the snowman|let it snow|merry christmas|merry xmas|happy xmas|happy new year|christmas tree|the christmas song|underneath the tree|do they know it'?s christmas|natal di hati|slamat hari natal)\b/i;

const KIDS_FAMILY_GENRE_RE = /\b(children'?s|kids music|nursery|lullaby|lagu anak)\b/i;
const KIDS_FAMILY_TITLE_RE =
  /\b(baby shark|twinkle twinkle little star|wheels on the bus|old macdonald had a farm|baa baa black sheep|itsy bitsy spider|head shoulders knees and toes|if you'?re happy and you know it|abc song|alphabet song|cicak di dinding|balonku ada lima|pelangi pelangi|naik delman|bintang kecil|potong bebek angsa)\b/i;

const CHINESE_GENRE_RE = /\b(mandopop|cantopop|c-pop|cpop|chinese|taiwanese|hokkien)\b/i;
const CHINESE_ROMANIZED_TITLE_RE =
  /\b(gao bai qi qiu|qing hua ci|qi li xiang|ting ma ma de hua|ye qu|dao xiang|tong hua|yue liang dai biao wo de xin|tian mi mi|hai kuo tian kong|ni hai hao ma|yi hou bie zuo peng you|bu wei shei er zuo de ge|ke xi mei ru guo|yan yuan|ni yao de bu shi wo|wo huai nian de|xiao xing yun|guang nian zhi wai|pao mo|hong dou)\b/i;
const CHINESE_ROMANIZED_WORD_RE =
  /\b(wo men|ni de|wo de|ai ni|xiang ni|bu yao|mei you|wei shen me|ru guo|hui yi|tian kong|xing fu|yan lei|jue de|yi qi)\b/gi;

const FRENCH_GENRE_RE = /\b(french|chanson|francophone|variete francaise|variété française|rap francais|rap français)\b/i;
const FRENCH_STRONG_TITLE_RE =
  /\b(papaoutai|alors on danse|tous les mêmes|dernière danse|derniere danse|tourner dans le vide|je t'aime|pour que tu m'aimes|la vie en rose|ne me quitte pas|tu répondais|vois sur ton chemin|le horla|ça ira|sous le ciel de paris|balance ton quoi|tout oublier|djadja|pookie|copines|bella ciao french|parlez-moi d'amour|mon amour|c'est la vie|avec toi|sans toi|je veux|pour toujours|demain matin)\b/i;
const FRENCH_WORD_RE =
  /\b(je|tu|nous|vous|ils|elles|est|sont|dans|avec|sans|pour|mais|comme|tout|tous|une|des|les|mon|ton|son|cette|chez|rien|quand|pourquoi|toujours|jamais|coeur|vie)\b/gi;

const GERMAN_GENRE_RE = /\b(german|deutschpop|deutschrap|schlager|neue deutsche)\b/i;
const GERMAN_STRONG_TITLE_RE =
  /\b(99 luftballons|luftballon|durch den monsun|atemlos durch die nacht|atemlos|du hast|sonne rammstein|ich will|mein herz brennt|engel rammstein|komet|au revoir deutsch|vorbei|gelöscht|geloscht|tage wie diese|ich liebe dich|guten tag|einmal um die welt|alles neu|wunder gibt es immer wieder|kleiner teufel|liebe auf distanz)\b/i;
const GERMAN_WORD_RE =
  /\b(ich|dich|mich|euch|und|der|das|ein|eine|einen|nicht|kein|keine|mein|dein|sein|mit|für|fur|auf|über|uber|aus|von|nach|bei|seit|noch|schon|nur|wenn|weil|aber|oder|doch|warum|heute|liebe|herz|welt|nacht|engel|sonne|schmerz)\b/gi;

const ITALIAN_GENRE_RE = /\b(italian|italiana|italo|canzone|sanremo)\b/i;
const ITALIAN_STRONG_TITLE_RE =
  /\b(la solitudine|più bella cosa|piu bella cosa|vivo per lei|volare|nel blu dipinto|l'italiano|felicità|felicita|ti amo|brividi|due vite|la noia|tuta gold|sinceramente|sere nere|bellissima|cenere|zitti e buoni|torna a casa|vent'anni|le parole lontane|coraline|paracetamolo|ricordami|per sempre|senza fine)\b/i;
const ITALIAN_WORD_RE =
  /\b(che|non|perché|perche|sempre|ancora|questo|questa|quello|quella|tutto|tutti|niente|nulla|amore|cuore|vita|mondo|notte|cielo|giorno|tempo|parole|occhi|mani|anima|dove|quando|senza|dentro|verso|sono|siamo|mio|mia|tuo|tua|suo|sua|nostro|voglio|posso|devo|anche)\b/gi;

const PORTUGUESE_GENRE_RE = /\b(brazilian|sertanejo|mpb|bossa nova|funk carioca|pagode|forro|forró|axe|axé|lusophone|portuguese|brasil)\b/i;
const PORTUGUESE_STRONG_TITLE_RE =
  /\b(ai se eu te pego|evidências|evidencias|garota de ipanema|águas de março|aguas de marco|balada boa|tcherere|infiel|leão|leao|meu abrigo|tá ok|ta ok|vai malandra|show das poderosas|envolver remix|meio pá|meio pa|ei levante|mergulho|cheguei|saudade|coração|coracao|paixão|paixao|você|voce|não|então)\b/i;
const PORTUGUESE_WORD_RE =
  /\b(não|nao|você|voce|vocês|tudo|muito|mais|agora|hoje|sempre|nunca|ninguém|alguém|coração|saudade|paixão|meu|minha|seu|sua|comigo|contigo|pra|pelo|pela|ainda|então|assim|porque|quando|onde|quem|qual|fazer|dizer|querer|saber|ficar|estou|está|estão|somos|vai|vou|vamos|tenho|tinha|será)\b/gi;

const SPANISH_GENRE_RE = /\b(latin|reggaeton|bachata|salsa|cumbia|mariachi|banda|corridos|urbano latino|trap latino|spanish|español|espanol)\b/i;
const SPANISH_STRONG_TITLE_RE =
  /\b(despacito|bailando|la camisa negra|la bicicleta|hawái|dakiti|tití me preguntó|titi me pregunto|mi gente|vivir mi vida|malas decisiones|nada de ti|me adora|gasolina|danza kuduro|bésame mucho|besame mucho|la tortura|ojalá|ojala|corazón|corazon|te quiero|te amo tanto)\b/i;
const SPANISH_WORD_RE =
  /\b(quiero|quieres|siempre|contigo|conmigo|también|tambien|nunca|nadie|todos|noche|vida|amor|besos|olvido|lágrimas|llorar|soledad|caminos|mañana|manana|ayer|corazón|corazon|nada|sobre|todo)\b/gi;

const TURKISH_GENRE_RE = /\b(turkish|türkçe|turkce|arabesk|anatolian)\b/i;
const TURKISH_WORD_RE =
  /\b(şarkı|sarki|aşk|ask|kalbim|sevgi|gözlerin|gozlerin|hayat|dünya|yalnız|yalniz|gece|sabah|beni|seni|sana|bana|benim|senin|değil|degil|gibi|kadar|neden|nasıl|nasil|şimdi|simdi|yarın|bugün|olmaz|yoksun|gitme|gelme|unutma|özledim|ozledim|affet|öpücem|şımart|simarik|kuzu kuzu)\b/gi;

const DUTCH_GENRE_RE = /\b(dutch|nederpop|nederlandstalig)\b/i;
const DUTCH_WORD_RE =
  /\b(liefde|hart|altijd|nooit|misschien|vandaag|morgen|zonder|samen|alleen|blijven|komen|gaan|kijken|weten|zeggen|waarom|wanneer|omdat|jij|jouw|mijn|zijn|haar|ons|onze|vanavond|gisteren|leven|dromen|sterren|wereld|regen|licht|donker|als het avond is)\b/gi;

const POLISH_GENRE_RE = /\b(polish|polski|disco polo)\b/i;
const POLISH_WORD_RE =
  /\b(nie|jesteś|jestem|może|tylko|wszystko|nigdy|zawsze|miłość|serce|dzień|ciebie|mnie|twój|mój|gdzie|kiedy|dlaczego)\b/gi;

const NORDIC_GENRE_RE = /\b(swedish|svensk|norwegian|norsk|danish|dansk|finnish|suomi|nordic)\b/i;
const NORDIC_WORD_RE =
  /\b(och|jag|dig|mig|min|din|kärlek|natt|himmel|stjärnor|sommar|hjärta|ikke|jeg|deg|meg|elsker|hjerte|føler|kjærlighet|tænd|taend|rakastan|sinua|sydän)\b/gi;

const RUSSIAN_GENRE_RE = /\b(russian|russkiy|russkii)\b/i;
const THAI_GENRE_RE = /\b(thai|t-pop|luk thung)\b/i;
const VIETNAMESE_GENRE_RE = /\b(v-pop|vpop|vietnamese|vietnam)\b/i;
const TAGALOG_GENRE_RE = /\b(opm|tagalog|pinoy|filipino|p-pop|ppop)\b/i;
const TAGALOG_STRONG_TITLE_RE =
  /\b(mahal kita|ikaw lamang|kathang isip|paubaya|binibini|paraluman|pasilyo|pantropiko|tadhana|kung di rin lang ikaw|puso ko)\b/i;
const TAGALOG_WORD_RE =
  /\b(ikaw|mahal|tadhana|hanggang|ngayon|bukas|kahapon|sinta|puso|hindi|naman|talaga|huwag|paalam|ako|iyo)\b/gi;

const ROMANIAN_GENRE_RE = /\b(romanian|moldovan|manele|balkan)\b/i;
const ROMANIAN_UNIQUE_RE = /[ăîșțĂÎȘȚ]/;
const ROMANIAN_STRONG_TITLE_RE =
  /\b(dragostea din tei|ma-ia-hii|numa numa|vrei sa pleci|sub pielea mea|eroina|strada ta|unde esti|in ochii tai|inima mea|fara tine|pentru tine)\b/i;
const ROMANIAN_WORD_RE =
  /\b(dragostea|dragoste|iubire|inima|pleci|tine|mine|tei|vrei|lumea|fara|pentru|unde|ochii|noapte|zile|sunt|esti|cand|daca|niciodata)\b/gi;

const BILINGUAL_ARTIST_LANGUAGE_HINTS: Record<string, {
  frenchTitleRe?: RegExp;
  italianTitleRe?: RegExp;
  spanishTitleRe?: RegExp;
  portugueseTitleRe?: RegExp;
}> = {
  'celine dion': {
    frenchTitleRe: /\b(pour que tu m'aimes|s'il suffisait|je sais pas|on ne change pas|d'eux|sous le vent|zora sourit|j'irai ou tu iras|j'irai où tu iras|encore un soir|l'amour existe encore)\b/i
  },
  'céline dion': {
    frenchTitleRe: /\b(pour que tu m'aimes|s'il suffisait|je sais pas|on ne change pas|d'eux|sous le vent|zora sourit|j'irai ou tu iras|j'irai où tu iras|encore un soir|l'amour existe encore)\b/i
  },
  'maneskin': {
    italianTitleRe: /\b(zitti e buoni|torna a casa|coraline|vent'anni|le parole lontane|morirò da re|moriro da re|l'altra dimensione|la paura del buio|mark chapman|la fine|il dono della vita)\b/i
  },
  'måneskin': {
    italianTitleRe: /\b(zitti e buoni|torna a casa|coraline|vent'anni|le parole lontane|morirò da re|moriro da re|l'altra dimensione|la paura del buio|mark chapman|la fine|il dono della vita)\b/i
  },
  'shakira': {
    spanishTitleRe: /\b(la tortura|suerte|ojos así|ojos asi|la bicicleta|chantaje|bzrp|monotonía|monotonia|te felicito|acróstico|acrostico|las mujeres ya no lloran|antología|antologia|estoy aquí|estoy aqui|pies descalzos|día de enero|dia de enero|cielo rojo|soltera)\b/i
  },
  'enrique iglesias': {
    spanishTitleRe: /\b(bailando|el perdón|el perdon|súbeme la radio|subeme la radio|héroe|nunca te olvidaré|cuando me enamoro|loko|duele el corazón|duele el corazon)\b/i
  },
  'anitta': {
    portugueseTitleRe: /\b(vai malandra|show das poderosas|bang|sua cara|deixa ele sofrer|zen|combatchy|bola rebola|onda diferente|funk rave|grip|joga pra lua|menina má|prepara)\b/i,
    spanishTitleRe: /\b(envolver|bellaquita|downtown|machika|medellín|veneno)\b/i
  }
};

const INDIAN_GENRE_RE =
  /\b(bollywood|hindi|indian|indipop|punjabi|tamil|telugu|malayalam|kannada|marathi|gujarati|bhojpuri|bhangra|tollywood|kollywood|filmi|desi|qawwali|hindustani|carnatic|devotional|bhajan|ghazal|sufi)\b/i;

const INDIAN_TITLE_ALBUM_STRONG_RE =
  /\b(tum hi ho|dil diya|dilbar|ishq|pyaar|pyar|mohabbat|zindagi|tere bin|tere naam|tera ban jaunga|meri jaan|mera dil|humdard|yaar|jaan nisaar|sanam re|khuda|nagada sang dhol|deewani mastani|pinga|neele gagan|channa mereya|kesariya|raanjhanaa|saathiya|pasoori|naatu naatu|kolaveri|chaiyya chaiyya|bole chudiyan|kuch kuch hota hai|kal ho naa ho|tujhe dekha|kabhi khushi|kabhi alvida|heeriye|ve kamleya|apna bana le|chaleya|jhoome jo|satranga|pehle bhi main|tauba tauba|aayi nai|gerua|zaalima|bulleya|ae dil hai mushkil|agar tum saath ho|kun faya kun|tum se hi|pehla nasha|lag ja gale|teri mitti|chahun main ya naa|bawa boli|adhuri|hijr|padi padi leche|leche manasu|goliyon ki raasleela|ram-leela|hamraaz|aashiqui|brahmastra|kabir singh|baahubali|bhajan|aarti|chalisa|hanuman|mahadev|namah|guruji|jai ho|husn|raataan lambiyan|shayad|khairiyat|kalank|bekhayali|ghungroo|malhari|garmi|koka|lahore|patiala|jatt|yaari|ranjha|mann mera|pehli nazar|tera hone laga|kaho naa pyaar|suraj hua maddham|tujh mein rab|rab ne bana|deewana|mastani|bajirao|padmaavat|gangubai|devdas|pathaan|jawan|pushpa)\b/i;

const HINDI_COMMON_WORD_RE =
  /\b(tum|hum|aap|dil|tera|teri|tere|mera|meri|mere|main|mein|hai|hain|nahi|nahin|kya|kyun|yaar|jaan|pyar|pyaar|ishq|khuda|rab|sanam|saath|dene|vada|karo|gagan|tale|sang|dhol|naa|ho|ka|ki|ke|se|ko|par|bhi|ab|jab|kab|yeh|woh|tu|tujhe|tujh|mujhe|mujh|khushi|gham|duniya|sapna|raat|din|baat|chaahat|bewafa|aankhon|khwab|dhadkan|manasu|kanna|thangam|vaathi|ennavale|munbe|nenjukkul)\b/gi;

const ARABIC_GENRE_TITLE_RE =
  /\b(arabic|nasheed|maghreb|habibi|qalbi|albi|ya nabi|salam alayka|baraka allahu|rahmatun|alhamdulillah|subhanallah|assalamu|ramadan|madinah|fil madinah|dima maghreb)\b/i;

const FOREIGN_NON_ID_TITLE_RE =
  /(?:[æøåßçñ¿¡üöäßéèêëàâîïôùûãõ]|\b(tu répondais|repondais|tænd|taend|vois sur|ca ira|ça ira|geloscht|gelöscht|vorbei|meio pa|meio pá|le horla|ei levante|mergulho|malas decisiones|nada de ti|me adora|quiero|corazon|corazón|je t'aime|pourquoi|toujours|jamais|nicht|ich bin|você|voce|saudade|nao|não|coração|luftballon|bilder)\b)/i;

const TIMUR_TITLE_CUES =
  /\b(karna su sayang|tabola bale|mode pesawat|bale pulang|sa stop|sa sayang|sa tra|sa lelah|sa cinta|sa suka|sa kecewa|sa sunyi|sa menyerah|sa harus|sa janji|sa mau|sa rindu|sa pu|sa su|sa bilang|sa tunggu|sa jaga|sa pergi|sa pigi|sa pulang|sa sendiri|sa sandiri|sa bosan|ko tra|ko su|ko pu|ko tenang|ko biasa|ko bukan|ko siapa|ko bilang|ko pigi|ko lupa|ko tau|trada|jang ganggu|jang main|jang balikan|kaka main salah|aduh mamae|nona ambon|nona papua|nona kupang|nona manado|nona timur|nyong timur|ste cu|stecu|pica pica|garam dan madu|garam & madu|par ale|rumah par ale|deng dia|so bilang|su tunggu|su tra|su kalah|su bosan|beta rindu|beta sayang|beta salah|beta mau|beta janji|ale pung|orang pung|tamang pung|beta pung|pung sayang|pung kisah|pigi jo|sejak se pigi|se pigi|bintang trada|mama su tunggu|hits timur|lagu timur|rindu timur|orang timur|jaga orang pu jodoh|pu jodoh|pu hati|cuma saya|orang baru lebe gacor|lebe gacor|ubur ubur ikan lele|ngapain repot|ora urus|baju hitam|se dimana|se yang paksa|cinta beda agama|cinta sakota|cinta seng pakai spasi|orang ketiga|orang katiga|tuhan beta mau dia|paleng bae|rindu rumah|janji putih|ambon manise|gandong|taguling|gogoriso|so tanta|ta lipa|body pata|salting gila|masih sandiri|luka kanapa|bilang sa|mungkin ale|kalah harta|ujung taong|baku sayang|baku jaga|hitung hitung|babak terakhir|lesung pipi|komang|iqro)\b/i;

const TIMUR_PARTY_VIRAL_TITLE_RE =
  /\b(tabola bale|mode pesawat|pica pica 2|pica pica|stecu|ste cu|ngapain repot|orang baru lebe gacor|lebe gacor|gacor|orang timur|ora urus|taguling-guling|taguling guling|taguling|ubur ubur ikan lele|garam & madu|garam dan madu|sakit dadaku|karna su sayang|jang ganggu|ambon manise|kaka main salah|cuma saya|nona ambon|nona timur|nyong timur|bale pulang ii|bale pulang 2|bale pulang|aduh mamae|sio ado|jaga orang pu jodoh|salting gila|body pata|joget timur)\b/i;

const TIMUR_GALAU_AMBON_TITLE_RE =
  /\b(tamang pung kisah|rindu rumah|rumah par ale|sa lelah|sejak se pigi|se yang paksa|cinta beda agama|cinta seng pakai spasi|orang ketiga|orang katiga|tuhan beta mau dia|janji putih|cinta sakota|beta salah apa|beta janji|paleng bae|semata karenamu|rusuk|gagal berjuang|sa menyerah|lesung pipi|komang|rindu mama|sa rindu|seng bisa jauh|bukan takdirku|sa sunyi|sa harus sendiri|sayang)\b/i;

const VIRAL_TIMUR_SIGNATURE_TITLE_RE =
  /\b(tabola bale|mode pesawat|pica pica 2|pica pica|stecu|ste cu|ngapain repot|orang baru lebe gacor|orang timur|ora urus|taguling-guling|taguling guling|taguling|ubur ubur ikan lele|garam & madu|garam dan madu|sakit dadaku|karna su sayang|bale pulang ii|bale pulang 2|bale pulang|jang ganggu|ambon manise|kaka main salah|cuma saya|jaga orang pu jodoh|nona ambon|aduh mamae|sio ado|tamang pung kisah|rindu rumah|rumah par ale|sa lelah|sejak se pigi|se yang paksa|cinta beda agama|cinta seng pakai spasi|orang ketiga|orang katiga|tuhan beta mau dia|janji putih|cinta sakota|beta salah apa|paleng bae|semata karenamu|rusuk|gagal berjuang|sa menyerah|lesung pipi)\b/i;

const NON_ORIGINAL_REMIX_COVER_RE =
  /\b(mix\s+mf|remake|remix|bootleg|mashup|jedag\s*jedug|slowed|sped\s*up|reverb|dj\s+\w+|breakbeat|funkot|koplo\s+version|versi\s+(?:koplo|dangdut|dj|remix|acoustic|akustik|regae|reggae)|cover|karaoke|minus\s+one|instrumental\s+version|acoustic\s+version|live\s+(?:at|version|performance|concert|session)|unplugged)\b/i;

const KOPLO_CROSSOVER_ARTIST_RE =
  /\b(arlida putri|difarina indra|happy asmara|denny caknan|yeni inka|niken salindry|shinta arsinta|esa risty|via vallen|nella kharisma|vita alvia)\b/i;

const NON_POP_TIMUR_SUBGENRE_RE =
  /\b(rohani|pujian|penyembahan|worship|gospel|haleluya|halleluja|yesus|tuhan\s+yesus|kristus|gereja|natal|christmas|mazmur|kidung|paduan\s+suara|choir|koor|hosana|lagu\s+daerah|tradisional|traditional|folk\s+song|tari\s+\w+|tifa|sasando|kolintang|gondang|tortor|batak|trio\s+ambisi|trio\s+elexis|osen\s+hutasoit|vicky\s+sianipar|campursari|keroncong|qasidah|sholawat|yospan|sajojo|yamko\s+rambe|apuse|rasa\s+sayange|ayo\s+mama|buka\s+pintu|hela\s+rotane|lampu1comedy|comedy|komedi|parodi|parody|ngakak|prank|nonstop|medley|full\s+album|kumpulan\s+lagu|organ\s+tunggal|electone|elekton|horeg|bass\s+glerr|full\s+bass|cek\s+sound|check\s+sound|rap\s+cypher|freestyle\s+battle)\b/i;

export type TimurSubcluster = 'timur_party_viral' | 'timur_ambon_galau' | 'timur_regional_niche';

export function isExcludedNonPopTimur(
  track: Pick<Track, 'title' | 'artist'> & Partial<Pick<Track, 'album' | 'genre'>>
): boolean {
  const titleLower = String(track.title || '').toLowerCase();
  const artistLower = String(track.artist || '').toLowerCase();
  const albumLower = String(track.album || '').toLowerCase();
  const genreLower = String(track.genre || '').toLowerCase();
  const titleAlbum = `${titleLower} ${albumLower}`;
  const fullText = `${titleLower} ${artistLower} ${albumLower} ${genreLower}`;
  return (
    NON_POP_TIMUR_SUBGENRE_RE.test(fullText) ||
    NON_ORIGINAL_REMIX_COVER_RE.test(titleAlbum) ||
    KOPLO_CROSSOVER_ARTIST_RE.test(artistLower)
  );
}

export function isQualifiedPopTimurHit(
  track: Pick<Track, 'title' | 'artist' | 'genre' | 'bpm'> &
    Partial<Pick<Track, 'album' | 'lyrics' | 'popularityRank' | 'youtubeViews' | 'streamSource'>>
): boolean {
  if (classifyTrackTier(track).classId !== 'indo_timur_hits') return false;
  if (isExcludedNonPopTimur(track)) return false;
  const titleLower = String(track.title || '').toLowerCase();
  const dzRank = Number(track.popularityRank) || 0;
  const ytViews = Number(track.youtubeViews) || 0;
  return (
    VIRAL_TIMUR_SIGNATURE_TITLE_RE.test(titleLower) ||
    dzRank >= 300_000 ||
    ytViews >= 2_500_000
  );
}

export function getTimurSubcluster(
  track: Pick<Track, 'title' | 'artist' | 'genre' | 'bpm'> &
    Partial<Pick<Track, 'album' | 'lyrics' | 'popularityRank' | 'youtubeViews' | 'streamSource'>>
): TimurSubcluster {
  if (!isQualifiedPopTimurHit(track)) {
    return 'timur_regional_niche';
  }
  const titleLower = String(track.title || '').toLowerCase();
  if (TIMUR_GALAU_AMBON_TITLE_RE.test(titleLower) && !TIMUR_PARTY_VIRAL_TITLE_RE.test(titleLower)) {
    return 'timur_ambon_galau';
  }
  if (TIMUR_PARTY_VIRAL_TITLE_RE.test(titleLower)) {
    return 'timur_party_viral';
  }
  const bpm = track.bpm > 40 ? track.bpm : 112;
  return bpm <= 104 ? 'timur_ambon_galau' : 'timur_party_viral';
}

const TIMUR_DIALECT_PAIR_RE =
  /\b(?:sa|ko|beta|ale|katong|kitorang|ngana|torang|dorang)\s+(?:(?:su|tra|pu)\s+[a-z]{3,}|pung|trada|lelah|cinta|suka|sayang|rindu|kecewa|sunyi|menyerah|harus|janji|mau|bilang|tunggu|jaga|pergi|pigi|pulang|bale|sendiri|sandiri|tetap|percaya|masih|takut|rasa|coba|lupa|minta|stop|bosan|bukan|siapa|biasa|tenang|tau|tahu|kasih|salah|kalah|paksa|hati|hilang|setia|sakit|sedih|bahagia|manis|gila|main|dapat|punya)\b/i;

const PURE_ENGLISH_TITLE_WORD_RE =
  /\b(i|we|he|she|they|it|was|were|is|are|am|been|be|have|has|had|do|does|did|will|would|could|should|can|cant|dont|wont|the|with|your|you|my|me|from|into|love|night|dream|stay|back|turn|life|slow|dancing|dark|lights?|stuck|nobody|gets|lost|lose|losing|found|skyline|window|crack|rock|twenties|snooze|years?|tryna|never|always|forever|every|where|when|what|who|why|how|heart|baby|girl|boy|time|fire|rain|home|alone|away|still|just|only|even|down|out|off|tonight|without|holding|falling|running|waiting|thinking|feeling|missing|broken|better|beautiful|crazy|wild|sweet|sorry|goodbye|hello|world|stars?|moon|sun|sky|ocean|water|blood|tears?|smile|eyes|hands|mind|soul|body|kiss|touch|hold|walk|run|fly|die|live|cry|laugh|wait|want|need|know|feel|make|take|give|come|go|see|say|tell|leave|left|keep|let|stop|play|sing|dance|sleep|wake|remember|forget|believe|call|hurt|burn|save|fake|real|nothing|something|everything|someone|everyone)\b/gi;

function hasPureEnglishTitleWithoutIndoSignal(title: string): boolean {
  const lower = String(title || '').toLowerCase();
  if (!lower) return false;
  if (
    TIMUR_TITLE_CUES.test(lower) ||
    TIMUR_DIALECT_PAIR_RE.test(lower) ||
    INDONESIAN_STRONG_TITLE_CUES.test(lower) ||
    countUniqueRegexMatches(lower, INDONESIAN_STRUCTURAL_WORD_RE) >= 1
  ) {
    return false;
  }
  const engHits = countUniqueRegexMatches(lower, PURE_ENGLISH_TITLE_WORD_RE);
  if (engHits >= 2) return true;
  const words = lower.replace(/[^a-z\s]/g, ' ').trim().split(/\s+/).filter((w) => w.length >= 2);
  return words.length >= 1 && words.length <= 2 && engHits === words.length;
}

const INDONESIAN_STRONG_TITLE_CUES =
  /\b(sayang|sayangku|sayangmu|cinta|cintaku|cintamu|rindu|rinduku|rindumu|hati|hatiku|hatimu|kenangan|kisah|tertawan|trakan|mendua|dirimu|diriku|sialnya|sempurna|kasih|separuh|monokrom|tujuh belas|berdua|bertahan|menunggu|selamanya|karena|jangan|terlalu|karna|jang|komang|tak segampang|sisa rasa|hilang tanpa bilang|tak ingin usai|pesan terakhir|penjaga hati|semata karenamu|berhenti berharap|seluruh nafas|cukup tahu|dan\.\.\.|kangen|negoro|angin|mendung|rungkad|ojo|lali|pulang|pesawat|bale|tabola|trada|nona|mamae|selow|laskar|pelangi|menangis|sial|satu bulan|mati-matian|berjalan|terlintas|bintang|senja|pelukan|bunga maaf|lampu merah|lampu kuning|teruntuk|ambang rindu|jiwa yang bersedih|asmalibrasi|teman tapi mesra|hampa|dawai|kejora|begadang|syantik|bertaut|sorai|cincin|mangu|runtuh|duka|akad|tampar|teramini|seumur hidup|kulepas|ikhlas|benci kusangka|emas hantaran|haruskah aku mati|perasaanku|berpisah|berbeza|mengerti|tungkek|mambaok|rabah|palaminan|padiah|bana|ciinan|takicuah|cundamani|kalih welasku|kartonyono|medot janji|pamer bojo|banyu langit|sewu kutho|stasiun balapan|klebus|wirang|sanes|nemen|pingal|dumes|satru|cidro|ambyar|tresno|bojo|layang kangen|lungiting asmoro|terluka|tersakiti|bersedih|kecewa|melupakan|meninggalkan|bertemu|terbelah|lesung pipi|teh hijau|jatuh suka|adu rayu|percuma|bawa dia kembali|anugerah terindah|bisa tanpamu|kumau dia|hanya rindu|jikalau kau cinta|bukan dia tapi aku|mama papa larang|rahasia hati|hapus aku|sumpah dan cinta|bila aku jatuh cinta|mau dibawa kemana|asal kau bahagia|pergi pagi pulang pagi|apa kabar sayang|dilema cinta|cinta dalam hati|demi waktu|pelan pelan saja|masih cinta|tanah airku|ruang rindu|sebelum cahaya|sandaran hati|permintaan hati|terlalu manis|ku tak bisa|andai aku bisa|untukku|kala cinta menggoda|seperti yang kau minta|lilin lilin kecil|haruskah ku mati|manusia bodoh|surga cinta|setengah hati|putri iklan|cari pacar lagi|cinta tak harus memiliki|betapa ku cinta|bukan cinta biasa|purnama merindu|mistikus cinta|risalah hati|aku milikmu|pupus|sephia|seberapa pantas|hari bersamanya|pemuja rahasia|walau habis terang|ada apa denganmu|mimpi yang sempurna|menghapus jejakmu|separuh aku|hidup untukmu|yang terdalam|tak lagi sama|semua tak sama|begitu indah|kasih tak sampai|mahadewi|kepastian yang ku tunggu|11 januari|nakal|bidadari tak bersayap|kekasih terhebat|teman bahagia|bersamamu|dari mata|pandangan pertama|dekat di hati|melepasmu|bersama bintang|kau masih kekasihku|terendap laraku|akhirnya ku menemukanmu|pura pura lupa|seamin tak seiman|luka yang kurindu|jodoh pasti bertemu|panah asmara|apalah arti menunggu|mantan terindah|tak berharap lagi|tak sanggup lagi|jangan hilangkan dia|aku baik saja|rumah ke rumah|evakuasi|evaluasi|secukupnya|berdansalah|usahakan lagi|seperti ini|belum sekarang|menantu sinting|kota ini tak sama|tanpamu|bergema|tiba-tiba jumat|cari jodoh|baik baik sayang|nenekku pahlawanku|bang toyib|ada gajah dibalik batu|emang dasar|tetap bertahan|kepingan hati|salam terakhir|putih putih melati|cinta bukan harta|kekasih bayangan|harus terpisah|seluruh cinta|bukan jodohnya|menjaga jodoh|sesi potret|dunia yang nanti|bersenja gurau|sebelah mata|puisi alam|kursi goyang|mari bercerita|buat aku tersenyum|sang penghibur|tunggu aku di jakarta|sesuatu yang indah|aku cinta dia|janji setia|cinta satukan kita|bertahan pergi|cari aku di bandung|hilang tapi ada|awal kisah)\b/i;

const INDONESIAN_STRUCTURAL_WORD_RE =
  /\b(aku|kamu|kau|kita|yang|tidak|tak|dengan|untuk|dari|pada|dalam|saat|jika|kalau|bila|lagi|sudah|belum|akan|harus|bisa|masih|pernah|selalu|hanya|cuma|tentang|tanpa|kembali|pergi|datang|hidup|mati|dunia|malam|pagi|hari|waktu|bulan|tahun|mata|jiwa|luka|rasa|kata|nama|wajah|suara|senyum|mimpi|janji|setia|teman|sahabat|kekasih|wanita|perempuan|lelaki|tuhan|surga|langit|bumi|hujan|laut|kota|rumah|jalan|lampu|bunga|matahari|cahaya|gelap|terang|sepi|sunyi|indah|cantik|manis|pahit|pedih|perih|sakit|hilang|hadir|tinggal|lepas|peluk|tangis|tawa|salah|jujur|bohong|percaya|ragu|takut|kuat|lelah|tenang|damai|benci|marah|cemburu|egois|sabar|rela|tega|bodoh|gila|mesra|seperti|begini|begitu|kenapa|mengapa|bagaimana|dimana|kemana|siapa|apa|semua|seluruh|setiap|seorang|sebuah|satu|dua|tiga|tujuh|seribu|sekali|terakhir|pertama|terbaik|terindah|terdalam|kini|nanti|dulu|baru|lama|esok|kemarin|sampai|hingga|walau|meski|namun|tapi|atau|dan|demi|biar|biarlah|semoga|tolong|mohon|usahakan|tinggalkan|lupakan|maafkan|lepaskan|mengerti|pahami|ingat|lupa|tahu|tau|mau|ingin|butuh|suka|harap|punya|milik|orang|lain|bukan|jadi|buat|sama|ini|itu|sini|sana|nya|ora|iso|kowe|wes|wis|nganti|wengi|tanpo|udan|dalan|liyane|indak|ndak|denai|uda|adiak|rancak|lamak|beta|ale|trada|pung|pigi|bale|sampe|sandiri|kanapa|tamang|gandong|lebe|jang|deng|katong|ngana|torang|taong)\b/gi;

const WORD_BOUNDARY_CACHE = new Map<string, RegExp>();

const RECOGNIZED_ARTIST_SET: Set<string> = (() => {
  const set = new Set<string>();
  for (const entry of ARTISTS_DIRECTORY) {
    const clean = entry.name.toLowerCase().trim();
    if (clean) set.add(clean);
  }
  for (const profile of Object.values(SONIC_CLASS_PROFILES)) {
    for (const p of profile.peerArtists) set.add(p.toLowerCase().trim());
    for (const kw of profile.keywords) {
      if (!AMBIGUOUS_INDONESIAN_HOMONYMS.has(kw.toLowerCase().trim())) {
        set.add(kw.toLowerCase().trim());
      }
    }
  }
  return set;
})();

export function isRecognizedCatalogArtist(
  track: Pick<Track, 'artist'>
): boolean {
  const primary = extractPrimaryArtist(track.artist);
  if (!primary) return false;
  if (RECOGNIZED_ARTIST_SET.has(primary)) return true;
  if (AMBIGUOUS_INDONESIAN_HOMONYMS.has(primary)) return true;
  for (const known of RECOGNIZED_ARTIST_SET) {
    if (known.length >= 4 && isWordBoundaryMatch(primary, known)) {
      return true;
    }
  }
  return false;
}

function isWordBoundaryMatch(haystack: string, keyword: string): boolean {
  if (!keyword || !haystack) return false;
  const key = keyword.toLowerCase().trim();
  if (!key) return false;
  let re = WORD_BOUNDARY_CACHE.get(key);
  if (!re) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    re = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
    WORD_BOUNDARY_CACHE.set(key, re);
  }
  return re.test(haystack);
}

function getTrackLyricSample(track: Partial<Pick<Track, 'lyrics'>>): string {
  if (!Array.isArray(track.lyrics) || track.lyrics.length === 0) return '';
  return track.lyrics
    .slice(0, 14)
    .map((line) => line?.text || '')
    .join(' ')
    .toLowerCase();
}

function countUniqueRegexMatches(text: string, re: RegExp): number {
  if (!text) return 0;
  re.lastIndex = 0;
  const matches = text.match(re);
  if (!matches) return 0;
  return new Set(matches.map((m) => m.toLowerCase())).size;
}

function isIndianTrackSignal(
  titleRaw: string,
  artistLower: string,
  genreLower: string,
  albumLower: string,
  lyricSample: string
): boolean {
  if (
    INDIC_SCRIPT_RE.test(titleRaw) ||
    INDIC_SCRIPT_RE.test(artistLower) ||
    INDIC_SCRIPT_RE.test(albumLower) ||
    INDIC_SCRIPT_RE.test(lyricSample)
  ) {
    return true;
  }
  if (INDIAN_GENRE_RE.test(genreLower)) return true;
  if (
    SONIC_CLASS_PROFILES.indian_south_asian.keywords.some((kw) =>
      isWordBoundaryMatch(artistLower, kw)
    )
  ) {
    return true;
  }
  const titleAlbum = `${titleRaw.toLowerCase()} ${albumLower}`;
  if (INDIAN_TITLE_ALBUM_STRONG_RE.test(titleAlbum)) return true;
  if (countUniqueRegexMatches(titleAlbum, HINDI_COMMON_WORD_RE) >= 2) return true;
  if (lyricSample && countUniqueRegexMatches(lyricSample, HINDI_COMMON_WORD_RE) >= 4) {
    return true;
  }
  return false;
}

function isArabicTrackSignal(
  titleRaw: string,
  artistLower: string,
  genreLower: string,
  albumLower: string,
  lyricSample: string
): boolean {
  const titleLower = titleRaw.toLowerCase();
  const isIndoIslamicArtist = [
    'opick', 'haddad alwi', 'sulis', 'nissa sabyan', 'sabyan gambus',
    'ai khodijah', 'veve zulfikar', 'raihan', 'rabbani', 'debu', 'wali', 'ungu'
  ].some((kw) => isWordBoundaryMatch(artistLower, kw));
  if (isIndoIslamicArtist || (hasIndonesianLexicalSignal(`${titleLower} ${albumLower}`) && !ARABIC_SCRIPT_RE.test(titleRaw))) {
    return false;
  }
  if (
    ARABIC_SCRIPT_RE.test(titleRaw) ||
    ARABIC_SCRIPT_RE.test(artistLower) ||
    ARABIC_SCRIPT_RE.test(albumLower)
  ) {
    return true;
  }
  const combined = `${genreLower} ${titleLower} ${albumLower}`;
  if (ARABIC_GENRE_TITLE_RE.test(combined)) return true;
  if (
    SONIC_CLASS_PROFILES.arabic_middle_east.keywords.some((kw) =>
      isWordBoundaryMatch(artistLower, kw)
    )
  ) {
    return true;
  }
  const primaryArtist = extractPrimaryArtist(artistLower);
  const isWesternLegend =
    SECULAR_TRAP_ARTISTS.has(primaryArtist) ||
    SONIC_CLASS_PROFILES.classic_global_legend.keywords.some((kw) => isWordBoundaryMatch(artistLower, kw));
  if (lyricSample && !isWesternLegend && ARABIC_SCRIPT_RE.test(lyricSample)) return true;
  return false;
}

function isChristianCatholicWorshipSignal(
  titleRaw: string,
  artistLower: string,
  primaryArtist: string,
  genreLower: string,
  albumLower: string
): boolean {
  const titleLower = titleRaw.toLowerCase();
  const titleAlbum = `${titleLower} ${albumLower}`;
  const isExplicitGenre = SACRED_CHRISTIAN_GENRE_RE.test(genreLower);

  if (SECULAR_RELIGIOUS_PHRASE_TRAPS_RE.test(titleLower) && !isExplicitGenre) {
    return false;
  }
  if (SECULAR_TRAP_ARTISTS.has(primaryArtist) && !isExplicitGenre) {
    return false;
  }
  if (/\bhalleluj?ah?\b/i.test(titleLower) && !isExplicitGenre) {
    const hasChristianArtist = SONIC_CLASS_PROFILES.sacred_christian_worship.keywords.some((kw) =>
      isWordBoundaryMatch(artistLower, kw)
    );
    if (!hasChristianArtist) return false;
  }
  if (/\boceans\b/i.test(titleLower) && !/where feet may fail/i.test(titleAlbum) && !isExplicitGenre) {
    if (!isWordBoundaryMatch(artistLower, 'hillsong')) return false;
  }

  if (isExplicitGenre) return true;
  if (
    SONIC_CLASS_PROFILES.sacred_christian_worship.keywords.some((kw) =>
      kw === 'natashia nikita'
        ? isWordBoundaryMatch(artistLower, 'natashia nikita')
        : isWordBoundaryMatch(artistLower, kw)
    )
  ) {
    return true;
  }
  if (SACRED_CHRISTIAN_TITLE_RE.test(titleAlbum)) return true;
  return false;
}

function isIslamicSpiritualSignal(
  titleRaw: string,
  artistLower: string,
  genreLower: string,
  albumLower: string
): boolean {
  const titleAlbum = `${genreLower} ${titleRaw.toLowerCase()} ${albumLower}`;
  if (ISLAMIC_SPIRITUAL_GENRE_TITLE_RE.test(titleAlbum)) return true;
  return SONIC_CLASS_PROFILES.islamic_nasheed_spiritual.keywords.some((kw) =>
    isWordBoundaryMatch(artistLower, kw)
  );
}

function isHolidaySeasonalSignal(
  titleRaw: string,
  artistLower: string,
  genreLower: string,
  albumLower: string
): boolean {
  if (HOLIDAY_SEASONAL_GENRE_RE.test(genreLower)) return true;
  if (HOLIDAY_SEASONAL_TITLE_RE.test(`${titleRaw.toLowerCase()} ${albumLower}`)) return true;
  return SONIC_CLASS_PROFILES.holiday_seasonal.keywords.some((kw) =>
    isWordBoundaryMatch(artistLower, kw)
  );
}

function isKidsFamilySignal(
  titleRaw: string,
  artistLower: string,
  genreLower: string,
  albumLower: string
): boolean {
  if (KIDS_FAMILY_GENRE_RE.test(genreLower)) return true;
  if (KIDS_FAMILY_TITLE_RE.test(`${titleRaw.toLowerCase()} ${albumLower}`)) return true;
  return SONIC_CLASS_PROFILES.kids_family_nursery.keywords.some((kw) =>
    isWordBoundaryMatch(artistLower, kw)
  );
}

function isKoreanTrackSignal(
  titleRaw: string,
  artistLower: string,
  primaryArtist: string,
  genreLower: string,
  lyricSample: string
): boolean {
  if (
    genreLower.includes('k-pop') ||
    genreLower.includes('kpop') ||
    genreLower.includes('korean') ||
    HANGUL_SCRIPT_RE.test(titleRaw) ||
    HANGUL_SCRIPT_RE.test(artistLower) ||
    HANGUL_SCRIPT_RE.test(lyricSample)
  ) {
    return true;
  }
  return SONIC_CLASS_PROFILES.kpop_idol.keywords.some((kw) =>
    kw === 'seventeen'
      ? primaryArtist === 'seventeen' && !hasIndonesianLexicalSignal(titleRaw.toLowerCase())
      : isWordBoundaryMatch(artistLower, kw)
  );
}

function isJapaneseTrackSignal(
  titleRaw: string,
  artistLower: string,
  genreLower: string,
  lyricSample: string
): boolean {
  if (
    genreLower.includes('j-pop') ||
    genreLower.includes('jpop') ||
    genreLower.includes('anime') ||
    genreLower.includes('city pop') ||
    genreLower.includes('japanese') ||
    JAPANESE_KANA_RE.test(titleRaw) ||
    JAPANESE_KANA_RE.test(artistLower) ||
    JAPANESE_KANA_RE.test(lyricSample)
  ) {
    return true;
  }
  return SONIC_CLASS_PROFILES.jpop_city_anime.keywords.some((kw) => isWordBoundaryMatch(artistLower, kw));
}

function isChineseTrackSignal(
  titleRaw: string,
  artistLower: string,
  genreLower: string,
  albumLower: string,
  lyricSample: string
): boolean {
  if (
    JAPANESE_KANA_RE.test(titleRaw) ||
    JAPANESE_KANA_RE.test(artistLower) ||
    JAPANESE_KANA_RE.test(lyricSample)
  ) {
    return false;
  }
  const hasExplicitJpop =
    genreLower.includes('j-pop') ||
    genreLower.includes('jpop') ||
    genreLower.includes('anime') ||
    SONIC_CLASS_PROFILES.jpop_city_anime.keywords.some((kw) => isWordBoundaryMatch(artistLower, kw));
  if (
    !hasExplicitJpop &&
    (HANZI_SCRIPT_RE.test(titleRaw) ||
      HANZI_SCRIPT_RE.test(artistLower) ||
      HANZI_SCRIPT_RE.test(albumLower) ||
      HANZI_SCRIPT_RE.test(lyricSample))
  ) {
    return true;
  }
  if (CHINESE_GENRE_RE.test(genreLower)) return true;
  const extraChineseArtists = ['g.e.m.', 'deng ziqi', 'zhou jielun', 'lin junjie', 'chen yixun', 'xue zhiqian'];
  if (
    SONIC_CLASS_PROFILES.cpop_mandopop.keywords.some((kw) => isWordBoundaryMatch(artistLower, kw)) ||
    extraChineseArtists.some((kw) => isWordBoundaryMatch(artistLower, kw))
  ) {
    return true;
  }
  const titleAlbum = `${titleRaw.toLowerCase()} ${albumLower}`;
  if (CHINESE_ROMANIZED_TITLE_RE.test(titleAlbum)) return true;
  return countUniqueRegexMatches(titleAlbum, CHINESE_ROMANIZED_WORD_RE) >= 2;
}

function isThaiTrackSignal(titleRaw: string, artistLower: string, genreLower: string): boolean {
  if (THAI_SCRIPT_RE.test(titleRaw) || THAI_SCRIPT_RE.test(artistLower)) return true;
  if (THAI_GENRE_RE.test(genreLower)) return true;
  const thaiArtists = [
    'jeff satur', 'bowkylion', 'three man down', 'tilly birds', 'ink waruntorn',
    'bodyslam', 'nont tanont', '4eve', 'pp krit', 'billkin', 'polycat', 'palmy'
  ];
  return thaiArtists.some((kw) => isWordBoundaryMatch(artistLower, kw));
}

function isVietnameseTrackSignal(titleRaw: string, artistLower: string, genreLower: string, albumLower: string): boolean {
  if (
    VIETNAMESE_UNIQUE_RE.test(titleRaw) ||
    VIETNAMESE_UNIQUE_RE.test(artistLower) ||
    VIETNAMESE_UNIQUE_RE.test(albumLower)
  ) {
    return true;
  }
  if (VIETNAMESE_GENRE_RE.test(genreLower)) return true;
  const vietArtists = [
    'son tung m-tp', 'sơn tùng m-tp', 'hoang thuy linh', 'hoàng thùy linh',
    'den vau', 'đen vâu', 'amee', 'mono', 'my tam', 'mỹ tâm', 'ha anh tuan', 'bich phuong', 'duc phuc'
  ];
  return vietArtists.some((kw) => isWordBoundaryMatch(artistLower, kw));
}

function isRussianTrackSignal(titleRaw: string, artistLower: string, genreLower: string, albumLower: string): boolean {
  if (
    CYRILLIC_SCRIPT_RE.test(titleRaw) ||
    CYRILLIC_SCRIPT_RE.test(artistLower) ||
    CYRILLIC_SCRIPT_RE.test(albumLower)
  ) {
    return true;
  }
  if (RUSSIAN_GENRE_RE.test(genreLower)) return true;
  const russianArtists = ['miyagi', 'andy panda', 'zemfira', 'kino', 'basta', 'morgenshtern', 'anna asti', 'macan'];
  return russianArtists.some((kw) => isWordBoundaryMatch(artistLower, kw));
}

function isTurkishTrackSignal(titleRaw: string, artistLower: string, genreLower: string, albumLower: string): boolean {
  if (
    TURKISH_UNIQUE_RE.test(titleRaw) ||
    TURKISH_UNIQUE_RE.test(artistLower) ||
    TURKISH_GENRE_RE.test(genreLower)
  ) {
    return true;
  }
  if (SONIC_CLASS_PROFILES.turkish_anatolian.keywords.some((kw) => isWordBoundaryMatch(artistLower, kw))) {
    return true;
  }
  return countUniqueRegexMatches(`${titleRaw.toLowerCase()} ${albumLower}`, TURKISH_WORD_RE) >= 2;
}

function isPolishTrackSignal(titleRaw: string, artistLower: string, genreLower: string, albumLower: string): boolean {
  if (POLISH_UNIQUE_RE.test(titleRaw) || POLISH_UNIQUE_RE.test(artistLower) || POLISH_GENRE_RE.test(genreLower)) {
    return true;
  }
  const polishArtists = ['sanah', 'dawid podsiadlo', 'dawid podsiadło', 'taco hemingway', 'vito bambino', 'sylwia grzeszczak'];
  if (polishArtists.some((kw) => isWordBoundaryMatch(artistLower, kw))) return true;
  return countUniqueRegexMatches(`${titleRaw.toLowerCase()} ${albumLower}`, POLISH_WORD_RE) >= 2;
}

function isNordicTrackSignal(titleRaw: string, artistLower: string, genreLower: string, albumLower: string): boolean {
  if (artistLower.includes('måneskin') || artistLower.includes('maneskin')) return false;
  if (NORDIC_UNIQUE_RE.test(titleRaw) || NORDIC_UNIQUE_RE.test(artistLower) || NORDIC_GENRE_RE.test(genreLower)) {
    return true;
  }
  const nordicArtists = ['veronica maggio', 'hakan hellstrom', 'håkan hellström', 'rasmus seebach', 'karpe', 'gilli'];
  if (nordicArtists.some((kw) => isWordBoundaryMatch(artistLower, kw))) return true;
  return countUniqueRegexMatches(`${titleRaw.toLowerCase()} ${albumLower}`, NORDIC_WORD_RE) >= 2;
}

function isRomanianTrackSignal(titleRaw: string, artistLower: string, genreLower: string, albumLower: string): boolean {
  if (ROMANIAN_UNIQUE_RE.test(titleRaw) || ROMANIAN_UNIQUE_RE.test(artistLower) || ROMANIAN_GENRE_RE.test(genreLower)) {
    return true;
  }
  const romanianArtists = ['o-zone', 'ozone', 'haiducii', "carla's dreams", 'irina rimes', 'the motans', 'smiley', 'parazitii', 'bug mafia'];
  if (romanianArtists.some((kw) => isWordBoundaryMatch(artistLower, kw))) return true;
  const titleAlbum = `${titleRaw.toLowerCase()} ${albumLower}`;
  if (ROMANIAN_STRONG_TITLE_RE.test(titleAlbum)) return true;
  return countUniqueRegexMatches(titleAlbum, ROMANIAN_WORD_RE) >= 2;
}

function isGermanTrackSignal(titleRaw: string, artistLower: string, genreLower: string, albumLower: string): boolean {
  if (titleRaw.includes('ß') || GERMAN_GENRE_RE.test(genreLower)) return true;
  if (SONIC_CLASS_PROFILES.euro_german_pop.keywords.some((kw) => isWordBoundaryMatch(artistLower, kw))) {
    return true;
  }
  const titleAlbum = `${titleRaw.toLowerCase()} ${albumLower}`;
  if (GERMAN_STRONG_TITLE_RE.test(titleAlbum)) return true;
  return countUniqueRegexMatches(titleAlbum, GERMAN_WORD_RE) >= 2;
}

function isFrenchTrackSignal(
  titleRaw: string,
  artistLower: string,
  primaryArtist: string,
  genreLower: string,
  albumLower: string
): boolean {
  const titleAlbum = `${titleRaw.toLowerCase()} ${albumLower}`;
  const bilingualHint = BILINGUAL_ARTIST_LANGUAGE_HINTS[primaryArtist];
  if (bilingualHint?.frenchTitleRe) {
    if (bilingualHint.frenchTitleRe.test(titleAlbum) || FRENCH_GENRE_RE.test(genreLower)) {
      return true;
    }
    return countUniqueRegexMatches(titleAlbum, FRENCH_WORD_RE) >= 2;
  }
  if (FRENCH_GENRE_RE.test(genreLower)) return true;
  if (SONIC_CLASS_PROFILES.euro_french_pop.keywords.some((kw) => isWordBoundaryMatch(artistLower, kw))) {
    return true;
  }
  if (FRENCH_STRONG_TITLE_RE.test(titleAlbum)) return true;
  return countUniqueRegexMatches(titleAlbum, FRENCH_WORD_RE) >= 3;
}

function isItalianTrackSignal(
  titleRaw: string,
  artistLower: string,
  primaryArtist: string,
  genreLower: string,
  albumLower: string
): boolean {
  const titleAlbum = `${titleRaw.toLowerCase()} ${albumLower}`;
  const bilingualHint = BILINGUAL_ARTIST_LANGUAGE_HINTS[primaryArtist];
  if (bilingualHint?.italianTitleRe) {
    if (bilingualHint.italianTitleRe.test(titleAlbum) || ITALIAN_GENRE_RE.test(genreLower)) {
      return true;
    }
    return countUniqueRegexMatches(titleAlbum, ITALIAN_WORD_RE) >= 2;
  }
  if (ITALIAN_GENRE_RE.test(genreLower)) return true;
  if (SONIC_CLASS_PROFILES.euro_italian_pop.keywords.some((kw) => isWordBoundaryMatch(artistLower, kw))) {
    return true;
  }
  if (ITALIAN_STRONG_TITLE_RE.test(titleAlbum)) return true;
  return countUniqueRegexMatches(titleAlbum, ITALIAN_WORD_RE) >= 2;
}

function isDutchTrackSignal(titleRaw: string, artistLower: string, genreLower: string, albumLower: string): boolean {
  if (DUTCH_GENRE_RE.test(genreLower)) return true;
  const dutchArtists = [
    'suzan & freek', 'suzan en freek', 'snelle', 'flemming', 'roxy dekker',
    'marco borsato', 'andre hazes', 'andré hazes', 'bløf', 'blof', 'acda en de munnik', 'antoon'
  ];
  if (dutchArtists.some((kw) => isWordBoundaryMatch(artistLower, kw))) return true;
  return countUniqueRegexMatches(`${titleRaw.toLowerCase()} ${albumLower}`, DUTCH_WORD_RE) >= 2;
}

function isPortugueseTrackSignal(
  titleRaw: string,
  artistLower: string,
  primaryArtist: string,
  genreLower: string,
  albumLower: string
): boolean {
  const titleAlbum = `${titleRaw.toLowerCase()} ${albumLower}`;
  const bilingualHint = BILINGUAL_ARTIST_LANGUAGE_HINTS[primaryArtist];
  if (bilingualHint?.portugueseTitleRe) {
    if (bilingualHint.portugueseTitleRe.test(titleAlbum) || PORTUGUESE_GENRE_RE.test(genreLower)) {
      return true;
    }
  }
  if (PORTUGUESE_GENRE_RE.test(genreLower)) return true;
  if (SONIC_CLASS_PROFILES.brazil_lusophone.keywords.some((kw) => isWordBoundaryMatch(artistLower, kw))) {
    return true;
  }
  if (PORTUGUESE_UNIQUE_RE.test(titleRaw) && !SPANISH_UNIQUE_RE.test(titleRaw)) {
    if (countUniqueRegexMatches(titleAlbum, PORTUGUESE_WORD_RE) >= 1 || PORTUGUESE_STRONG_TITLE_RE.test(titleAlbum)) {
      return true;
    }
  }
  if (PORTUGUESE_STRONG_TITLE_RE.test(titleAlbum)) return true;
  return countUniqueRegexMatches(titleAlbum, PORTUGUESE_WORD_RE) >= 2;
}

function isSpanishTrackSignal(
  titleRaw: string,
  artistLower: string,
  primaryArtist: string,
  genreLower: string,
  albumLower: string
): boolean {
  const titleAlbum = `${titleRaw.toLowerCase()} ${albumLower}`;
  const bilingualHint = BILINGUAL_ARTIST_LANGUAGE_HINTS[primaryArtist];
  if (bilingualHint?.spanishTitleRe) {
    if (bilingualHint.spanishTitleRe.test(titleAlbum) || SPANISH_GENRE_RE.test(genreLower)) {
      return true;
    }
    return countUniqueRegexMatches(titleAlbum, SPANISH_WORD_RE) >= 2;
  }
  if (SPANISH_UNIQUE_RE.test(titleRaw) || SPANISH_GENRE_RE.test(genreLower)) return true;
  if (SONIC_CLASS_PROFILES.latin_global.keywords.some((kw) => isWordBoundaryMatch(artistLower, kw))) {
    return true;
  }
  if (SPANISH_STRONG_TITLE_RE.test(titleAlbum)) return true;
  return countUniqueRegexMatches(titleAlbum, SPANISH_WORD_RE) >= 2;
}

function isTagalogTrackSignal(titleRaw: string, artistLower: string, genreLower: string, albumLower: string): boolean {
  if (TAGALOG_GENRE_RE.test(genreLower)) return true;
  const opmArtists = [
    'ben&ben', 'moira dela torre', 'bini', 'sb19', 'zack tabudlo', 'juan karlos',
    'arthur nery', 'cup of joe', 'tj monterde', 'parokya ni edgar', 'eraserheads', 'silent sanctuary'
  ];
  if (opmArtists.some((kw) => isWordBoundaryMatch(artistLower, kw))) return true;
  const titleAlbum = `${titleRaw.toLowerCase()} ${albumLower}`;
  if (TAGALOG_STRONG_TITLE_RE.test(titleAlbum)) return true;
  return countUniqueRegexMatches(titleAlbum, TAGALOG_WORD_RE) >= 2;
}

function hasIndonesianLexicalSignal(textLower: string): boolean {
  if (!textLower) return false;
  if (
    TIMUR_TITLE_CUES.test(textLower) ||
    TIMUR_DIALECT_PAIR_RE.test(textLower) ||
    INDONESIAN_STRONG_TITLE_CUES.test(textLower)
  ) {
    return true;
  }
  return countUniqueRegexMatches(textLower, INDONESIAN_STRUCTURAL_WORD_RE) >= 2;
}

function matchesIndonesianArtistProfile(
  artistLower: string,
  primaryArtist: string,
  titleLower: string,
  genreLower: string,
  albumLower: string,
  lyricSample: string
): SonicClassProfile | null {
  const isExplicitIndoGenre =
    genreLower.includes('indonesia') ||
    /\bindo\s*(pop|rock|indie|folk|timur|hip|rap|band)\b/i.test(genreLower) ||
    genreLower.includes('dangdut') ||
    genreLower.includes('koplo') ||
    genreLower.includes('timur') ||
    genreLower.includes('malay');

  const isForeignNonIndoTitle = FOREIGN_NON_ID_TITLE_RE.test(`${titleLower} ${albumLower}`);
  const hasIndoText =
    isExplicitIndoGenre ||
    hasIndonesianLexicalSignal(`${titleLower} ${albumLower}`) ||
    (Boolean(lyricSample) && hasIndonesianLexicalSignal(lyricSample));

  for (const cid of INDONESIAN_CLASS_IDS) {
    const profile = SONIC_CLASS_PROFILES[cid];
    for (const kw of profile.keywords) {
      if (AMBIGUOUS_INDONESIAN_HOMONYMS.has(kw)) {
        if (primaryArtist !== kw) continue;
        // Reject foreign homonyms (Danish NOAH, French Near, Brazilian Letto, K-Pop SEVENTEEN)
        if (isForeignNonIndoTitle && !isExplicitIndoGenre) continue;
        if (kw === 'seventeen' && !hasIndoText) continue;
        if ((kw === 'near' || kw === 'letto' || kw === 'noah' || kw === 'drive' || kw === 'armada' || kw === 'ran' || kw === 'jaz' || kw === 'anji' || kw === 'wali' || kw === 'padi' || kw === 'rossa' || kw === 'raisa' || kw === 'dere' || kw === 'mahen' || kw === 'gigi' || kw === 'm.a.c' || kw === 'arief' || kw === 'lesti') && !hasIndoText && !isExplicitIndoGenre) {
          // For pure homonym artist names, reject obvious English/European multi-word titles when genre is generic
          if (/\b(the|with|your|from|into|love|night|dream|place|song|season|superhero|crystal|medicine|dancing|dark|lights?|ocean|back|down|over|under|never|always|forever|every|where|when|what|who|why|how)\b/i.test(titleLower)) {
            continue;
          }
        }
        return profile;
      }
      if (isWordBoundaryMatch(artistLower, kw)) {
        return profile;
      }
    }
  }
  return null;
}

export function normalizeBaseTitle(title: string): string {
  return String(title || '')
    .toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(
      /\b(live|remix|remake|mix\s+mf|mix|bootleg|mashup|remaster(?:ed)?|acoustic|akustik|slowed|reverb|sped up|cover|version|versi\s+\w+|edit|radio|official|audio|karaoke|dj)\b/g,
      ' '
    )
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function inferTrackLanguageRegion(
  track: Pick<Track, 'title' | 'artist' | 'genre' | 'bpm'> & Partial<Pick<Track, 'album' | 'lyrics'>>
): TrackLanguageRegion {
  const titleRaw = String(track.title || '');
  const titleLower = titleRaw.toLowerCase();
  const artistLower = String(track.artist || '').toLowerCase();
  const primaryArtist = extractPrimaryArtist(track.artist);
  const genreLower = String(track.genre || '').toLowerCase();
  const albumLower = String(track.album || '').toLowerCase();
  const lyricSample = getTrackLyricSample(track);

  // 1. Indian / South Asian (checked FIRST so Bollywood/Hindi/Tamil/Telugu/Punjabi NEVER leak)
  if (isIndianTrackSignal(titleRaw, artistLower, genreLower, albumLower, lyricSample)) {
    return 'hi';
  }

  // 2. Arabic / Middle Eastern
  if (isArabicTrackSignal(titleRaw, artistLower, genreLower, albumLower, lyricSample)) {
    return 'ar';
  }

  // 3. K-Pop, J-Pop (Japanese Kana), and Chinese (Mandopop/Cantopop)
  if (isKoreanTrackSignal(titleRaw, artistLower, primaryArtist, genreLower, lyricSample)) {
    return 'ko';
  }
  if (isJapaneseTrackSignal(titleRaw, artistLower, genreLower, lyricSample)) {
    return 'ja';
  }
  if (isChineseTrackSignal(titleRaw, artistLower, genreLower, albumLower, lyricSample)) {
    return 'zh';
  }

  // 4. Asian & Eurasian Non-Latin Scripts (Thai, Vietnamese, Russian)
  if (isThaiTrackSignal(titleRaw, artistLower, genreLower)) {
    return 'th';
  }
  if (isVietnameseTrackSignal(titleRaw, artistLower, genreLower, albumLower)) {
    return 'vi';
  }
  if (isRussianTrackSignal(titleRaw, artistLower, genreLower, albumLower)) {
    return 'ru';
  }

  // 5. Classical / Orchestral Instrumental (checked before European Romance markers when pure classical score)
  if (
    !isChristianCatholicWorshipSignal(titleRaw, artistLower, primaryArtist, genreLower, albumLower) &&
    (genreLower.includes('classical') ||
      genreLower.includes('neoclassical') ||
      genreLower.includes('orchestra') ||
      (genreLower.includes('soundtrack') &&
        !hasIndonesianLexicalSignal(`${titleLower} ${albumLower}`) &&
        SONIC_CLASS_PROFILES.soundtrack_epic.keywords.some((kw) => isWordBoundaryMatch(artistLower, kw))) ||
      /\b(nocturne|sonata|concerto|prelude|etude|piano solo|symphony|opus|instrumental)\b/i.test(titleLower))
  ) {
    return 'instrumental';
  }

  // 6. European, Turkish, Lusophone, Latin & OPM Languages (guarded against bilingual English tracks)
  if (isTurkishTrackSignal(titleRaw, artistLower, genreLower, albumLower)) return 'tr';
  if (isPolishTrackSignal(titleRaw, artistLower, genreLower, albumLower)) return 'pl';
  if (isNordicTrackSignal(titleRaw, artistLower, genreLower, albumLower)) return 'nordic';
  if (isRomanianTrackSignal(titleRaw, artistLower, genreLower, albumLower)) return 'ro';
  if (isGermanTrackSignal(titleRaw, artistLower, genreLower, albumLower)) return 'de';
  if (isFrenchTrackSignal(titleRaw, artistLower, primaryArtist, genreLower, albumLower)) return 'fr';
  if (isItalianTrackSignal(titleRaw, artistLower, primaryArtist, genreLower, albumLower)) return 'it';
  if (isDutchTrackSignal(titleRaw, artistLower, genreLower, albumLower)) return 'nl';
  if (isPortugueseTrackSignal(titleRaw, artistLower, primaryArtist, genreLower, albumLower)) return 'pt';
  if (isSpanishTrackSignal(titleRaw, artistLower, primaryArtist, genreLower, albumLower)) return 'es';
  if (isTagalogTrackSignal(titleRaw, artistLower, genreLower, albumLower)) return 'tl';

  if (GREEK_HEBREW_SCRIPT_RE.test(titleRaw) || GREEK_HEBREW_SCRIPT_RE.test(artistLower)) {
    return 'other';
  }

  // 7. Indonesian / Nusantara / Melayu (Pop, Band, Indie, Dangdut/Koplo, Lagu Timur, Rohani/Sholawat ID)
  const isExplicitIndoGenre =
    genreLower.includes('indonesia') ||
    /\bindo\s*(pop|rock|indie|folk|timur|hip|rap|band|rohani|religi)\b/i.test(genreLower) ||
    genreLower.includes('dangdut') ||
    genreLower.includes('koplo') ||
    genreLower.includes('timur') ||
    genreLower.includes('malay') ||
    genreLower.includes('rohani') ||
    genreLower.includes('sholawat') ||
    genreLower.includes('religi') ||
    genreLower.includes('kidung');

  const isIndoSpiritualArtist = [
    'jpcc worship', 'true worshippers', 'symphony worship', 'ndc worship', 'gms live',
    'natashia nikita', 'maria shandi', 'franky sihombing', 'sari simorangkir', 'jacqlien celosse',
    'sidney mohede', 'jonathan prawira', 'welyar kauntu', 'madah bakti', 'puji syukur',
    'kidung jemaat', 'opick', 'haddad alwi', 'sulis', 'nissa sabyan', 'sabyan gambus',
    'ai khodijah', 'veve zulfikar', 'raihan', 'rabbani', 'debu'
  ].some((kw) => isWordBoundaryMatch(artistLower, kw));

  if (
    isExplicitIndoGenre ||
    isIndoSpiritualArtist ||
    /\b(kemenangan terjadi|sentuh hatiku|bagai rajawali|madah bakti|puji syukur|kidung jemaat|tombo ati)\b/i.test(`${titleLower} ${albumLower}`) ||
    hasIndonesianLexicalSignal(`${titleLower} ${albumLower}`) ||
    (Boolean(lyricSample) && hasIndonesianLexicalSignal(lyricSample)) ||
    Boolean(
      matchesIndonesianArtistProfile(
        artistLower,
        primaryArtist,
        titleLower,
        genreLower,
        albumLower,
        lyricSample
      )
    )
  ) {
    return 'id';
  }

  if (
    FOREIGN_NON_ID_TITLE_RE.test(`${titleLower} ${albumLower}`) &&
    !genreLower.includes('english')
  ) {
    return 'other';
  }

  return 'en';
}

export function classifyTrackTier(
  track: Pick<Track, 'title' | 'artist' | 'genre' | 'bpm'> & Partial<Pick<Track, 'album' | 'lyrics'>>
): SonicClassProfile {
  const titleRaw = String(track.title || '');
  const artistLower = String(track.artist || '').toLowerCase();
  const primaryArtist = extractPrimaryArtist(track.artist);
  const titleLower = titleRaw.toLowerCase();
  const genreLower = String(track.genre || '').toLowerCase();
  const albumLower = String(track.album || '').toLowerCase();
  const lyricSample = getTrackLyricSample(track);

  // 1. Content Domain Isolation FIRST (Kids, Holiday, Christian/Catholic Worship, Islamic Spiritual)
  if (isKidsFamilySignal(titleRaw, artistLower, genreLower, albumLower)) {
    return SONIC_CLASS_PROFILES.kids_family_nursery;
  }
  if (isHolidaySeasonalSignal(titleRaw, artistLower, genreLower, albumLower)) {
    return SONIC_CLASS_PROFILES.holiday_seasonal;
  }
  if (isChristianCatholicWorshipSignal(titleRaw, artistLower, primaryArtist, genreLower, albumLower)) {
    return SONIC_CLASS_PROFILES.sacred_christian_worship;
  }
  if (isIslamicSpiritualSignal(titleRaw, artistLower, genreLower, albumLower)) {
    return SONIC_CLASS_PROFILES.islamic_nasheed_spiritual;
  }

  // 2. Indian / South Asian & Arabic isolated strictly
  if (isIndianTrackSignal(titleRaw, artistLower, genreLower, albumLower, lyricSample)) {
    return SONIC_CLASS_PROFILES.indian_south_asian;
  }
  if (isArabicTrackSignal(titleRaw, artistLower, genreLower, albumLower, lyricSample)) {
    return SONIC_CLASS_PROFILES.arabic_middle_east;
  }

  // 3. Explicit instrumental / classical cues
  if (
    /\b(nocturne|sonata|concerto|prelude|etude|piano solo|symphony|opus|op\.\s*\d|instrumental)\b/.test(
      titleLower
    )
  ) {
    return SONIC_CLASS_PROFILES.piano_neoclassical;
  }

  // 4. Non-English Language & Cultural Region Isolation (checked cleanly before generic Pop)
  const lang = inferTrackLanguageRegion(track);
  switch (lang) {
    case 'ko': return SONIC_CLASS_PROFILES.kpop_idol;
    case 'ja': return SONIC_CLASS_PROFILES.jpop_city_anime;
    case 'zh': return SONIC_CLASS_PROFILES.cpop_mandopop;
    case 'fr': return SONIC_CLASS_PROFILES.euro_french_pop;
    case 'de': return SONIC_CLASS_PROFILES.euro_german_pop;
    case 'it': return SONIC_CLASS_PROFILES.euro_italian_pop;
    case 'nl':
    case 'pl':
    case 'ro':
    case 'nordic':
    case 'ru': return SONIC_CLASS_PROFILES.euro_other_regional;
    case 'tr': return SONIC_CLASS_PROFILES.turkish_anatolian;
    case 'pt': return SONIC_CLASS_PROFILES.brazil_lusophone;
    case 'es': return SONIC_CLASS_PROFILES.latin_global;
    case 'th':
    case 'vi':
    case 'tl': return SONIC_CLASS_PROFILES.sea_thai_viet_opm;
    case 'instrumental':
      return genreLower.includes('soundtrack')
        ? SONIC_CLASS_PROFILES.soundtrack_epic
        : SONIC_CLASS_PROFILES.piano_neoclassical;
  }

  // 5. Protected Indonesian artist matching & Nusantara subgenres (when Indonesian or Eastern Indonesian cues apply)
  const matchedIndoProfile = matchesIndonesianArtistProfile(
    artistLower,
    primaryArtist,
    titleLower,
    genreLower,
    albumLower,
    lyricSample
  );
  if (matchedIndoProfile) {
    return matchedIndoProfile;
  }

  if (lang === 'id') {
    if (
      TIMUR_TITLE_CUES.test(`${titleLower} ${albumLower}`) ||
      TIMUR_DIALECT_PAIR_RE.test(`${titleLower} ${albumLower}`) ||
      genreLower.includes('timur')
    ) {
      return SONIC_CLASS_PROFILES.indo_timur_hits;
    }
    if (genreLower.includes('dangdut') || genreLower.includes('koplo')) return SONIC_CLASS_PROFILES.indo_koplo_dangdut;
    if (genreLower.includes('indie') || genreLower.includes('folk')) return SONIC_CLASS_PROFILES.indo_indie_folk;
    if (genreLower.includes('rock') || genreLower.includes('band')) return SONIC_CLASS_PROFILES.indo_band_rock;
    return SONIC_CLASS_PROFILES.indo_pop_ballad;
  }

  // 6. English / Global Secular Artist Profiles
  const globalEnglishClassOrder: SonicClassId[] = [
    'country_americana',
    'reggae_afrobeats_dancehall',
    'heavy_metal_hard',
    'alt_indie_rock',
    'hiphop_rap_trap',
    'rnb_late_soul',
    'electronic_dance_synth',
    'jazz_blues_acoustic',
    'classic_global_legend',
    'piano_neoclassical',
    'soundtrack_epic',
    'modern_chart_pop'
  ];
  for (const cid of globalEnglishClassOrder) {
    const profile = SONIC_CLASS_PROFILES[cid];
    if (profile.keywords.some((kw) => isWordBoundaryMatch(artistLower, kw))) {
      return profile;
    }
  }

  // 7. Genre-based fallback inside English / Global
  const family = resolveGenreFamily(genreLower, artistLower, titleLower);
  if (family === 'country') return SONIC_CLASS_PROFILES.country_americana;
  if (family === 'afrobeats') return SONIC_CLASS_PROFILES.reggae_afrobeats_dancehall;
  if (family === 'rnb') return SONIC_CLASS_PROFILES.rnb_late_soul;
  if (family === 'hiphop') return SONIC_CLASS_PROFILES.hiphop_rap_trap;
  if (family === 'electronic') return SONIC_CLASS_PROFILES.electronic_dance_synth;
  if (family === 'jazz' || family === 'acoustic') return SONIC_CLASS_PROFILES.jazz_blues_acoustic;
  if (family === 'rock') {
    return genreLower.includes('metal') || genreLower.includes('punk') || (track.bpm || 0) >= 148
      ? SONIC_CLASS_PROFILES.heavy_metal_hard
      : SONIC_CLASS_PROFILES.alt_indie_rock;
  }
  return SONIC_CLASS_PROFILES.modern_chart_pop;
}

const GENRE_COMPATIBILITY: Record<GenreFamily, GenreFamily[]> = {
  pop: ['rnb', 'electronic', 'acoustic'],
  rock: ['acoustic', 'pop', 'electronic'],
  hiphop: ['rnb', 'electronic', 'pop'],
  electronic: ['pop', 'hiphop', 'rock'],
  rnb: ['pop', 'hiphop', 'jazz', 'afrobeats'],
  kpop: ['kpop'],
  jpop: ['jpop'],
  cpop: ['cpop'],
  indonesian: ['indonesian'],
  indian: ['indian'],
  arabic: ['arabic'],
  latin: ['latin'],
  french: ['french'],
  german: ['german'],
  italian: ['italian'],
  european: ['european'],
  turkish: ['turkish'],
  brazilian: ['brazilian'],
  sea: ['sea'],
  country: ['country', 'acoustic'],
  afrobeats: ['afrobeats', 'rnb'],
  worship: ['worship'],
  nasheed: ['nasheed'],
  holiday: ['holiday'],
  kids: ['kids'],
  acoustic: ['pop', 'rock', 'jazz', 'country'],
  jazz: ['rnb', 'acoustic', 'classical'],
  classical: ['classical'],
  global: ['afrobeats', 'rnb', 'pop']
};

export function extractPrimaryArtist(artist: string): string {
  return String(artist || '')
    .split(/\s*(?:,|feat\.?|ft\.?|&| x )\s*/i)[0]
    .trim()
    .toLowerCase();
}

export function resolveGenreFamily(genre: string, artist = '', title = ''): GenreFamily {
  const g = String(genre || '').toLowerCase();
  const a = String(artist || '').toLowerCase();
  const t = String(title || '').toLowerCase();
  const primary = extractPrimaryArtist(artist);

  if (isKidsFamilySignal(title, a, g, '')) return 'kids';
  if (isHolidaySeasonalSignal(title, a, g, '')) return 'holiday';
  if (isChristianCatholicWorshipSignal(title, a, primary, g, '')) return 'worship';
  if (isIslamicSpiritualSignal(title, a, g, '')) return 'nasheed';
  if (isIndianTrackSignal(title, a, g, '', '')) return 'indian';
  if (isArabicTrackSignal(title, a, g, '', '')) return 'arabic';

  if (g.includes('k-pop') || g.includes('kpop') || g.includes('korean')) return 'kpop';
  if (g.includes('j-pop') || g.includes('jpop') || g.includes('anime') || g.includes('city pop')) return 'jpop';
  if (CHINESE_GENRE_RE.test(g) || isChineseTrackSignal(title, a, g, '', '')) return 'cpop';
  if (isFrenchTrackSignal(title, a, primary, g, '')) return 'french';
  if (isGermanTrackSignal(title, a, g, '')) return 'german';
  if (isItalianTrackSignal(title, a, primary, g, '')) return 'italian';
  if (isTurkishTrackSignal(title, a, g, '')) return 'turkish';
  if (isPortugueseTrackSignal(title, a, primary, g, '')) return 'brazilian';
  if (isThaiTrackSignal(title, a, g) || isVietnameseTrackSignal(title, a, g, '') || isTagalogTrackSignal(title, a, g, '')) return 'sea';
  if (isRomanianTrackSignal(title, a, g, '') || isDutchTrackSignal(title, a, g, '') || isPolishTrackSignal(title, a, g, '') || isNordicTrackSignal(title, a, g, '') || isRussianTrackSignal(title, a, g, '')) return 'european';

  if (
    g.includes('indonesia') ||
    /\bindo\s*(pop|rock|indie|folk|timur|hip|rap|band)\b/i.test(g) ||
    g.includes('dangdut') ||
    g.includes('koplo') ||
    g.includes('timur') ||
    g.includes('malay') ||
    hasIndonesianLexicalSignal(t) ||
    Boolean(matchesIndonesianArtistProfile(a, primary, t, g, '', ''))
  ) {
    return 'indonesian';
  }
  if (g.includes('country') || g.includes('americana') || g.includes('bluegrass') || SONIC_CLASS_PROFILES.country_americana.keywords.some((kw) => isWordBoundaryMatch(a, kw))) return 'country';
  if (g.includes('afrobeat') || g.includes('reggae') || g.includes('dancehall') || SONIC_CLASS_PROFILES.reggae_afrobeats_dancehall.keywords.some((kw) => isWordBoundaryMatch(a, kw))) return 'afrobeats';
  if (g.includes('hip') || g.includes('rap') || g.includes('trap')) return 'hiphop';
  if (g.includes('r&b') || g.includes('rnb') || g.includes('soul')) return 'rnb';
  if (g.includes('edm') || g.includes('synth') || g.includes('techno') || g.includes('house') || g.includes('electro') || g.includes('ambient') || g.includes('lo-fi') || g.includes('lofi')) return 'electronic';
  if (g.includes('rock') || g.includes('metal') || g.includes('punk') || g.includes('grunge') || g.includes('alt')) return 'rock';
  if (g.includes('latin') || g.includes('reggaeton') || g.includes('salsa') || isSpanishTrackSignal(title, a, primary, g, '')) return 'latin';
  if (g.includes('folk') || g.includes('acoustic') || g.includes('indie')) return 'acoustic';
  if (g.includes('jazz') || g.includes('blues')) return 'jazz';
  if (g.includes('classical') || g.includes('neoclassical') || g.includes('soundtrack') || g.includes('orchestra')) return 'classical';
  if (g.includes('global') || g.includes('world') || g.includes('afro')) return 'global';
  return 'pop';
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function hashPair(a: string, b: string): number {
  const s = `${a}::${b}`;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 300) / 100; // 0.00 - 2.99
}

export function loadRecommendationState(): RecommendationState {
  if (typeof window === 'undefined') return { ...DEFAULT_RECOMMENDATION_STATE };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_RECOMMENDATION_STATE };
    const parsed = JSON.parse(raw) as Partial<RecommendationState>;
    const migratedRepeat: RepeatMode =
      !parsed.autoplayDefaultApplied && parsed.repeatMode === 'all'
        ? 'off'
        : parsed.repeatMode === 'off' || parsed.repeatMode === 'all' || parsed.repeatMode === 'one'
          ? parsed.repeatMode
          : 'off';
    const loaded: RecommendationState = {
      likedTracks: Array.isArray(parsed.likedTracks) ? parsed.likedTracks.slice(0, 200) : [],
      recentTracks: Array.isArray(parsed.recentTracks) ? parsed.recentTracks.slice(0, 60) : [],
      playlists: Array.isArray(parsed.playlists) ? parsed.playlists.slice(0, 30) : [],
      artistAffinity:
        parsed.artistAffinity && typeof parsed.artistAffinity === 'object' ? parsed.artistAffinity : {},
      genreAffinity:
        parsed.genreAffinity && typeof parsed.genreAffinity === 'object' ? parsed.genreAffinity : {},
      skippedAtByTrackId:
        parsed.skippedAtByTrackId && typeof parsed.skippedAtByTrackId === 'object'
          ? parsed.skippedAtByTrackId
          : {},
      shuffle: Boolean(parsed.shuffle),
      repeatMode: migratedRepeat,
      autoplayDefaultApplied: true,
      playbackRate:
        typeof parsed.playbackRate === 'number' && parsed.playbackRate >= 0.5 && parsed.playbackRate <= 2
          ? parsed.playbackRate
          : 1,
      eqPreset:
        parsed.eqPreset === 'flat' ||
        parsed.eqPreset === 'bass' ||
        parsed.eqPreset === 'vocal' ||
        parsed.eqPreset === 'club' ||
        parsed.eqPreset === 'acoustic'
          ? parsed.eqPreset
          : 'flat',
      crossfadeSeconds:
        typeof parsed.crossfadeSeconds === 'number' && parsed.crossfadeSeconds >= 0 && parsed.crossfadeSeconds <= 10
          ? parsed.crossfadeSeconds
          : 2
    };
    if (!parsed.autoplayDefaultApplied) {
      saveRecommendationState(loaded);
    }
    return loaded;
  } catch {
    return { ...DEFAULT_RECOMMENDATION_STATE };
  }
}

function compactTrackForStorage(tr: Track): Track {
  if (!tr || !Array.isArray(tr.lyrics) || tr.lyrics.length === 0) return tr;
  return { ...tr, lyrics: [] };
}

export function saveRecommendationState(state: RecommendationState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...state,
        likedTracks: state.likedTracks.slice(0, 200).map(compactTrackForStorage),
        recentTracks: state.recentTracks.slice(0, 60).map(compactTrackForStorage),
        playlists: state.playlists.slice(0, 30).map((pl) => ({
          ...pl,
          tracks: Array.isArray(pl.tracks) ? pl.tracks.map(compactTrackForStorage) : []
        }))
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function estimateAudioFeatures(
  track: Pick<Track, 'title' | 'artist' | 'genre' | 'bpm'>
): AudioFeatureVector {
  const cls = classifyTrackTier(track).classId;
  const bpm = track.bpm > 40 ? track.bpm : 112;
  const titleLower = String(track.title || '').toLowerCase();
  const genreLower = String(track.genre || '').toLowerCase();
  const tempoNorm = clamp((bpm - 50) / 130, 0, 1);

  let base: Omit<AudioFeatureVector, 'tempoNorm'>;
  switch (cls) {
    case 'piano_neoclassical':
      base = { energy: 0.18, valence: 0.34, danceability: 0.22, acousticness: 0.94, instrumentalness: 0.95 };
      break;
    case 'soundtrack_epic':
      base = { energy: 0.62, valence: 0.42, danceability: 0.30, acousticness: 0.55, instrumentalness: 0.88 };
      break;
    case 'indo_timur_hits': {
      const isGalauTimur =
        TIMUR_GALAU_AMBON_TITLE_RE.test(titleLower) && !TIMUR_PARTY_VIRAL_TITLE_RE.test(titleLower);
      base = isGalauTimur
        ? { energy: 0.48, valence: 0.36, danceability: 0.56, acousticness: 0.54, instrumentalness: 0.02 }
        : { energy: 0.78, valence: 0.74, danceability: 0.86, acousticness: 0.22, instrumentalness: 0.02 };
      break;
    }
    case 'indo_pop_ballad':
      base = { energy: 0.44, valence: 0.38, danceability: 0.52, acousticness: 0.62, instrumentalness: 0.02 };
      break;
    case 'indo_indie_folk':
      base = { energy: 0.48, valence: 0.42, danceability: 0.54, acousticness: 0.68, instrumentalness: 0.04 };
      break;
    case 'indo_band_rock':
      base = { energy: 0.72, valence: 0.54, danceability: 0.58, acousticness: 0.24, instrumentalness: 0.04 };
      break;
    case 'indo_koplo_dangdut':
      base = { energy: 0.82, valence: 0.76, danceability: 0.84, acousticness: 0.25, instrumentalness: 0.02 };
      break;
    case 'indian_south_asian':
      base = { energy: 0.68, valence: 0.60, danceability: 0.70, acousticness: 0.35, instrumentalness: 0.03 };
      break;
    case 'arabic_middle_east':
      base = { energy: 0.62, valence: 0.56, danceability: 0.64, acousticness: 0.42, instrumentalness: 0.04 };
      break;
    case 'sacred_christian_worship':
      base = { energy: 0.52, valence: 0.68, danceability: 0.42, acousticness: 0.56, instrumentalness: 0.04 };
      break;
    case 'islamic_nasheed_spiritual':
      base = { energy: 0.48, valence: 0.66, danceability: 0.50, acousticness: 0.60, instrumentalness: 0.03 };
      break;
    case 'holiday_seasonal':
      base = { energy: 0.60, valence: 0.84, danceability: 0.66, acousticness: 0.52, instrumentalness: 0.03 };
      break;
    case 'kids_family_nursery':
      base = { energy: 0.72, valence: 0.92, danceability: 0.82, acousticness: 0.44, instrumentalness: 0.02 };
      break;
    case 'cpop_mandopop':
      base = { energy: 0.54, valence: 0.46, danceability: 0.58, acousticness: 0.48, instrumentalness: 0.03 };
      break;
    case 'euro_french_pop':
    case 'euro_italian_pop':
      base = { energy: 0.66, valence: 0.56, danceability: 0.70, acousticness: 0.30, instrumentalness: 0.03 };
      break;
    case 'euro_german_pop':
    case 'euro_other_regional':
    case 'turkish_anatolian':
      base = { energy: 0.72, valence: 0.62, danceability: 0.74, acousticness: 0.24, instrumentalness: 0.03 };
      break;
    case 'brazil_lusophone':
      base = { energy: 0.76, valence: 0.76, danceability: 0.82, acousticness: 0.30, instrumentalness: 0.02 };
      break;
    case 'sea_thai_viet_opm':
      base = { energy: 0.60, valence: 0.54, danceability: 0.64, acousticness: 0.40, instrumentalness: 0.02 };
      break;
    case 'country_americana':
      base = { energy: 0.62, valence: 0.60, danceability: 0.60, acousticness: 0.62, instrumentalness: 0.03 };
      break;
    case 'reggae_afrobeats_dancehall':
      base = { energy: 0.76, valence: 0.78, danceability: 0.88, acousticness: 0.22, instrumentalness: 0.02 };
      break;
    case 'rnb_late_soul':
      base = { energy: 0.50, valence: 0.40, danceability: 0.68, acousticness: 0.38, instrumentalness: 0.05 };
      break;
    case 'classic_global_legend':
      base = { energy: 0.66, valence: 0.62, danceability: 0.60, acousticness: 0.34, instrumentalness: 0.06 };
      break;
    case 'modern_chart_pop':
      base = { energy: 0.74, valence: 0.64, danceability: 0.76, acousticness: 0.18, instrumentalness: 0.02 };
      break;
    case 'kpop_idol':
      base = { energy: 0.82, valence: 0.72, danceability: 0.82, acousticness: 0.10, instrumentalness: 0.02 };
      break;
    case 'jpop_city_anime':
      base = { energy: 0.80, valence: 0.68, danceability: 0.70, acousticness: 0.14, instrumentalness: 0.04 };
      break;
    case 'alt_indie_rock':
      base = { energy: 0.66, valence: 0.44, danceability: 0.52, acousticness: 0.28, instrumentalness: 0.08 };
      break;
    case 'heavy_metal_hard':
      base = { energy: 0.92, valence: 0.38, danceability: 0.42, acousticness: 0.05, instrumentalness: 0.12 };
      break;
    case 'electronic_dance_synth':
      base = { energy: 0.84, valence: 0.64, danceability: 0.84, acousticness: 0.08, instrumentalness: 0.28 };
      break;
    case 'hiphop_rap_trap':
      base = { energy: 0.74, valence: 0.52, danceability: 0.82, acousticness: 0.14, instrumentalness: 0.02 };
      break;
    case 'jazz_blues_acoustic':
      base = { energy: 0.36, valence: 0.50, danceability: 0.50, acousticness: 0.80, instrumentalness: 0.20 };
      break;
    case 'latin_global':
    default:
      base = { energy: 0.78, valence: 0.78, danceability: 0.86, acousticness: 0.20, instrumentalness: 0.02 };
      break;
  }

  let { energy, valence, danceability, acousticness, instrumentalness } = base;
  if (/\b(acoustic|unplugged|ballad|piano|slowed)\b/.test(titleLower) || genreLower.includes('acoustic')) {
    energy = clamp(energy - 0.18, 0.05, 0.98);
    acousticness = clamp(acousticness + 0.25, 0.05, 0.98);
  }
  if (/\b(remix|club|dance|party|sped up)\b/.test(titleLower) || genreLower.includes('dance')) {
    energy = clamp(energy + 0.15, 0.05, 0.98);
    danceability = clamp(danceability + 0.14, 0.05, 0.98);
    acousticness = clamp(acousticness - 0.14, 0.02, 0.95);
  }
  if (/\b(instrumental|karaoke)\b/.test(titleLower)) {
    instrumentalness = Math.max(instrumentalness, 0.85);
  }

  return { energy, valence, danceability, acousticness, instrumentalness, tempoNorm };
}

export function computeAudioVectorCosine(a: AudioFeatureVector, b: AudioFeatureVector): number {
  const va = [a.energy, a.valence, a.danceability, a.acousticness, a.instrumentalness, a.tempoNorm];
  const vb = [b.energy, b.valence, b.danceability, b.acousticness, b.instrumentalness, b.tempoNorm];
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < va.length; i++) {
    dot += va[i] * vb[i];
    magA += va[i] * va[i];
    magB += vb[i] * vb[i];
  }
  if (magA === 0 || magB === 0) return 0;
  return clamp(dot / (Math.sqrt(magA) * Math.sqrt(magB)), 0, 1);
}

function inferEraBucket(track: Pick<Track, 'title' | 'artist' | 'genre' | 'bpm'>): 'classic' | 'modern' {
  const cls = classifyTrackTier(track).classId;
  const artistLower = String(track.artist || '').toLowerCase();
  if (
    cls === 'classic_global_legend' ||
    cls === 'piano_neoclassical' ||
    ['dewa 19', 'sheila on 7', 'chrisye', 'padi', 'iwan fals', 'slank', 'peterpan'].some((kw) =>
      artistLower.includes(kw)
    )
  ) {
    return 'classic';
  }
  return 'modern';
}

export function recordTrackSignal(
  state: RecommendationState,
  track: Track,
  signal: 'play' | 'complete' | 'earlySkip' | 'toggleLike' | 'queueAdd' | 'albumSave'
): RecommendationState {
  const artistKey = extractPrimaryArtist(track.artist);
  const genreKey = resolveGenreFamily(track.genre, track.artist, track.title);
  const next: RecommendationState = {
    ...state,
    likedTracks: [...state.likedTracks],
    recentTracks: [...state.recentTracks],
    artistAffinity: { ...state.artistAffinity },
    genreAffinity: { ...state.genreAffinity },
    skippedAtByTrackId: { ...state.skippedAtByTrackId }
  };

  if (signal === 'play') {
    next.recentTracks = [track, ...next.recentTracks.filter((t) => t.id !== track.id)].slice(0, 60);
  } else if (signal === 'complete') {
    if (artistKey) next.artistAffinity[artistKey] = clamp((next.artistAffinity[artistKey] || 0) + 2.5, -10, 15);
    next.genreAffinity[genreKey] = clamp((next.genreAffinity[genreKey] || 0) + 1.8, -8, 12);
    delete next.skippedAtByTrackId[track.id];
  } else if (signal === 'earlySkip') {
    if (artistKey) next.artistAffinity[artistKey] = clamp((next.artistAffinity[artistKey] || 0) - 2.0, -10, 15);
    next.genreAffinity[genreKey] = clamp((next.genreAffinity[genreKey] || 0) - 1.0, -8, 12);
    next.skippedAtByTrackId[track.id] = Date.now();
  } else if (signal === 'queueAdd' || signal === 'albumSave') {
    const boostArtist = signal === 'albumSave' ? 3.5 : 3.0;
    const boostGenre = signal === 'albumSave' ? 2.2 : 1.8;
    if (artistKey) next.artistAffinity[artistKey] = clamp((next.artistAffinity[artistKey] || 0) + boostArtist, -10, 15);
    next.genreAffinity[genreKey] = clamp((next.genreAffinity[genreKey] || 0) + boostGenre, -8, 12);
  } else if (signal === 'toggleLike') {
    const exists = next.likedTracks.some((t) => t.id === track.id);
    if (exists) {
      next.likedTracks = next.likedTracks.filter((t) => t.id !== track.id);
      if (artistKey) next.artistAffinity[artistKey] = clamp((next.artistAffinity[artistKey] || 0) - 3, -10, 15);
    } else {
      next.likedTracks = [track, ...next.likedTracks].slice(0, 200);
      if (artistKey) next.artistAffinity[artistKey] = clamp((next.artistAffinity[artistKey] || 0) + 4, -10, 15);
      next.genreAffinity[genreKey] = clamp((next.genreAffinity[genreKey] || 0) + 2.5, -8, 12);
    }
  }

  saveRecommendationState(next);
  return next;
}

export const MUSIC_FLAG_DIMENSIONS: readonly MusicFlagDimension[] = [
  'language_region',
  'regional_scene',
  'sonic_class',
  'content_domain',
  'cultural_region',
  'primary_genre',
  'subgenre_style',
  'tempo_tier',
  'energy_level',
  'mood_valence',
  'danceability_tier',
  'acoustic_profile',
  'vocal_presence',
  'vocal_delivery',
  'instrumentation_core',
  'era_decade',
  'popularity_tier',
  'release_format',
  'lyric_theme',
  'listening_context',
  'rhythm_feel',
  'production_polish',
  'explicit_rating',
  'duration_bucket',
  'dialect_script',
  'catalog_provenance',
  'viral_momentum',
  'co_listen_cluster'
] as const;

const MULTI_FLAG_WEIGHTS: Record<MusicFlagDimension, number> = {
  language_region: 0.12,
  regional_scene: 0.10,
  sonic_class: 0.08,
  content_domain: 0.14,
  cultural_region: 0.11,
  co_listen_cluster: 0.10,
  primary_genre: 0.03,
  subgenre_style: 0.07,
  tempo_tier: 0.045,
  energy_level: 0.055,
  mood_valence: 0.055,
  danceability_tier: 0.03,
  acoustic_profile: 0.035,
  vocal_presence: 0.03,
  vocal_delivery: 0.025,
  instrumentation_core: 0.035,
  era_decade: 0.025,
  // Popularity, viral momentum, and catalog provenance are scored directionally (hits > deep cuts), not by equality
  popularity_tier: 0,
  viral_momentum: 0,
  catalog_provenance: 0,
  release_format: 0.02,
  lyric_theme: 0.025,
  listening_context: 0.03,
  rhythm_feel: 0.04,
  production_polish: 0.015,
  explicit_rating: 0.005,
  duration_bucket: 0.01,
  dialect_script: 0.03
};

const MINANG_MELAYU_CUES =
  /\b(minang|padang|tungkek|mambaok|rabah|palaminan|padiah|bana|ciinan|takicuah|melayu|malay|fauzana|ipank|rayola|thomas arya|arief|siti nurhaliza|yuna|insomniacks|search|naim daniel)\b/i;
const JAWA_KOPLO_CUES =
  /\b(jawa|koplo|dangdut|campursari|negoro|rungkad|ojo|cundamani|kalih welas|kartonyono|bojo|banyu langit|sewu kutho|klebus|wirang|sanes|nemen|pingal|dumes|satru|cidro|ambyar|tresno|denny caknan|happy asmara|guyon waton|ndx|didi kempot|gilga sahid|aftershine|ndarboy|lesti|rhoma irama)\b/i;
const HEARTBREAK_THEME_RE =
  /\b(sial|sisa rasa|luka|duka|menangis|tersakiti|terluka|patah|kecewa|berpisah|hilang|pergimu|tanpamu|meninggalkan|melupakan|pupus|hampa|runtuh|bersedih|tak ingin usai|tak segampang|pesan terakhir|bukan dia|cinta tak harus|someone like you|hello|fix you|broken|heartbreak|tears|goodbye|sorry|cry|lonely|hurt|pain|miss you|lose you)\b/i;
const ROMANCE_THEME_RE =
  /\b(sayang|cinta|rindu|kasih|pelukan|mesra|jodoh|setia|selamanya|sempurna|komang|bertaut|akad|bidadari|kekasih|penjaga hati|jatuh suka|love story|perfect|die with a smile|adore|darling|sweetheart|forever|romance|kiss|marry|beloved)\b/i;
const NOSTALGIA_THEME_RE =
  /\b(kenangan|masa lalu|dulu|tujuh belas|sepia|sephia|kemarin|monokrom|rumah ke rumah|kangen|sewaktu|klasik|yesterday|memories|7 years|nostalgia|retro|remember|childhood|old days)\b/i;
const PARTY_THEME_RE =
  /\b(party|dance|club|tonight|espresso|levitating|dynamite|apt|tabola bale|pica pica|stecu|gacor|joget|goyang|syantik|begadang|celebrate|friday|weekend|turn up|banger)\b/i;
const ANTHEM_THEME_RE =
  /\b(believer|lose yourself|bohemian|viva la vida|laskar pelangi|tanah airku|beraksi|evaluasi|secukupnya|kita usahakan|bertahan|hidup harus tetap berjalan|fighter|stronger|unstoppable|champion|rise|dream)\b/i;

export interface MultiFlagSimilarityResult {
  similarity: number;
  matchedCount: number;
  totalFlags: number;
  matchedDimensions: MusicFlagDimension[];
}

export function estimateTrackBpm(
  track: Pick<Track, 'title' | 'artist' | 'genre'> & Partial<Pick<Track, 'bpm' | 'album' | 'lyrics'>>
): number {
  const cls = classifyTrackTier({ ...track, bpm: track.bpm && track.bpm > 40 ? track.bpm : 112 }).classId;
  const titleLower = String(track.title || '').toLowerCase();
  let base = 116;
  switch (cls) {
    case 'piano_neoclassical': base = 76; break;
    case 'soundtrack_epic': base = 88; break;
    case 'indo_pop_ballad': base = 82; break;
    case 'indo_indie_folk': base = 94; break;
    case 'rnb_late_soul': base = 92; break;
    case 'jazz_blues_acoustic': base = 96; break;
    case 'hiphop_rap_trap': base = 98; break;
    case 'latin_global': base = 102; break;
    case 'arabic_middle_east': base = 104; break;
    case 'indian_south_asian': base = 106; break;
    case 'indo_timur_hits':
      base =
        TIMUR_GALAU_AMBON_TITLE_RE.test(titleLower) && !TIMUR_PARTY_VIRAL_TITLE_RE.test(titleLower)
          ? 96
          : 118;
      break;
    case 'classic_global_legend': base = 116; break;
    case 'alt_indie_rock': base = 118; break;
    case 'modern_chart_pop': base = 118; break;
    case 'indo_band_rock': base = 122; break;
    case 'kpop_idol': base = 126; break;
    case 'electronic_dance_synth': base = 128; break;
    case 'jpop_city_anime': base = 132; break;
    case 'indo_koplo_dangdut': base = 138; break;
    case 'heavy_metal_hard': base = 148; break;
    case 'sacred_christian_worship': base = 78; break;
    case 'islamic_nasheed_spiritual': base = 92; break;
    case 'holiday_seasonal': base = 108; break;
    case 'kids_family_nursery': base = 116; break;
    case 'cpop_mandopop': base = 92; break;
    case 'euro_french_pop': base = 112; break;
    case 'euro_german_pop': base = 120; break;
    case 'euro_italian_pop': base = 108; break;
    case 'euro_other_regional': base = 122; break;
    case 'turkish_anatolian': base = 108; break;
    case 'brazil_lusophone': base = 114; break;
    case 'sea_thai_viet_opm': base = 104; break;
    case 'country_americana': base = 106; break;
    case 'reggae_afrobeats_dancehall': base = 104; break;
  }
  if (/\b(acoustic|unplugged|ballad|slowed|lullaby)\b/.test(titleLower)) {
    base = Math.max(64, base - 14);
  } else if (/\b(remix|club|dance|party|sped up)\b/.test(titleLower)) {
    base = Math.min(168, base + 12);
  }
  return base;
}

function resolveContentDomain(tier: SonicClassProfile): string {
  if (tier.classId === 'sacred_christian_worship') return 'sacred_christian';
  if (tier.classId === 'islamic_nasheed_spiritual') return 'islamic_spiritual';
  if (tier.classId === 'holiday_seasonal') return 'holiday_seasonal';
  if (tier.classId === 'kids_family_nursery') return 'kids_family';
  if (tier.isInstrumental) return 'instrumental_classical';
  return 'secular_general';
}

function resolveCulturalRegion(lang: TrackLanguageRegion, classId: SonicClassId): string {
  if (lang === 'id') {
    return classId === 'indo_timur_hits' ? 'indonesia_timur' : 'indonesia_nusantara';
  }
  switch (lang) {
    case 'zh': return 'greater_china';
    case 'ko': return 'korea';
    case 'ja': return 'japan';
    case 'fr': return 'western_europe_fr';
    case 'de':
    case 'nl': return 'central_europe_de';
    case 'it': return 'southern_europe_it';
    case 'pl':
    case 'ro':
    case 'nordic':
    case 'ru': return 'eastern_northern_europe';
    case 'tr': return 'turkiye_anatolia';
    case 'es': return 'latin_hispanic';
    case 'pt': return 'lusophone_brazil';
    case 'th':
    case 'vi':
    case 'tl': return 'southeast_asia';
    case 'hi': return 'south_asia_india';
    case 'ar': return 'mena_arabic';
    case 'instrumental': return 'classical_universal';
    case 'en': return 'anglosphere_global';
    default: return 'global_regional';
  }
}

/**
 * Computes 28 orthogonal, real-world musical flags for every track (across all federated
 * global catalogs and local studio masters) so similarity never relies on 1 single genre tag.
 */
export function computeTrackMusicFlags(
  track: Pick<Track, 'id' | 'title' | 'artist' | 'album' | 'genre' | 'bpm' | 'duration'> &
    Partial<Pick<Track, 'lyrics' | 'streamSource' | 'sourceTag' | 'releaseYear' | 'explicit' | 'popularityRank' | 'youtubeViews' | 'musicFlags'>>
): TrackMusicFlags {
  const titleRaw = String(track.title || '');
  const titleLower = titleRaw.toLowerCase();
  const artistLower = String(track.artist || '').toLowerCase();
  const albumLower = String(track.album || '').toLowerCase();
  const genreLower = String(track.genre || '').toLowerCase();
  const lyricSample = getTrackLyricSample(track);
  const fullText = `${titleLower} ${artistLower} ${albumLower} ${genreLower} ${lyricSample}`;

  const lang = inferTrackLanguageRegion(track);
  const tier = classifyTrackTier(track);
  const family = resolveGenreFamily(track.genre, track.artist, track.title);
  const bpm = track.bpm > 40 ? track.bpm : estimateTrackBpm(track);
  const vec = estimateAudioFeatures({ ...track, bpm });
  const dur = track.duration > 0 ? track.duration : 210;

  // 1. regional_scene & cultural_region & content_domain
  const contentDomain = resolveContentDomain(tier);
  const culturalRegion = resolveCulturalRegion(lang, tier.classId);

  let regionalScene = 'global_crossover';
  if (lang === 'id') {
    if (tier.classId === 'sacred_christian_worship') regionalScene = 'indo_rohani';
    else if (tier.classId === 'islamic_nasheed_spiritual') regionalScene = 'indo_religi_sholawat';
    else if (tier.classId === 'indo_timur_hits') regionalScene = 'indo_timur';
    else if (tier.classId === 'indo_koplo_dangdut' || JAWA_KOPLO_CUES.test(fullText)) regionalScene = 'indo_jawa_koplo';
    else if (MINANG_MELAYU_CUES.test(fullText)) regionalScene = 'indo_minang_melayu';
    else if (tier.classId === 'indo_indie_folk') regionalScene = 'indo_indie_senja';
    else if (tier.classId === 'indo_band_rock') regionalScene = 'indo_band_classic';
    else regionalScene = 'indo_jakarta_pop';
  } else if (lang === 'zh') regionalScene = 'cpop_mandopop';
  else if (lang === 'ko') regionalScene = 'kpop_seoul';
  else if (lang === 'ja') regionalScene = 'jpop_tokyo';
  else if (lang === 'fr') regionalScene = 'euro_france';
  else if (lang === 'de') regionalScene = 'euro_dach_germany';
  else if (lang === 'it') regionalScene = 'euro_italy_sanremo';
  else if (lang === 'nl') regionalScene = 'euro_netherlands';
  else if (lang === 'pl') regionalScene = 'euro_poland';
  else if (lang === 'ro') regionalScene = 'euro_romania_balkan';
  else if (lang === 'nordic') regionalScene = 'euro_nordics';
  else if (lang === 'ru') regionalScene = 'euro_russia_cis';
  else if (lang === 'tr') regionalScene = 'turkiye_istanbul';
  else if (lang === 'pt') regionalScene = 'brazil_lusophone';
  else if (lang === 'es') regionalScene = 'latin_urbano';
  else if (lang === 'th') regionalScene = 'sea_thailand';
  else if (lang === 'vi') regionalScene = 'sea_vietnam';
  else if (lang === 'tl') regionalScene = 'sea_philippines_opm';
  else if (lang === 'hi') regionalScene = 'bollywood_south_asia';
  else if (lang === 'ar') regionalScene = 'arabic_mena';
  else if (lang === 'instrumental') regionalScene = 'classical_europe';
  else if (lang === 'en') regionalScene = 'us_uk_mainstream';

  // 2. subgenre_style
  const timurSubcluster: TimurSubcluster =
    tier.classId === 'indo_timur_hits' ? getTimurSubcluster(track) : 'timur_regional_niche';
  let subgenreStyle = 'contemporary_pop';
  switch (tier.classId) {
    case 'piano_neoclassical': subgenreStyle = 'neoclassical_piano'; break;
    case 'soundtrack_epic': subgenreStyle = 'orchestral_score'; break;
    case 'sacred_christian_worship': subgenreStyle = lang === 'id' ? 'indo_christian_worship' : 'christian_catholic_worship'; break;
    case 'islamic_nasheed_spiritual': subgenreStyle = lang === 'id' ? 'indo_sholawat_religi' : 'islamic_nasheed'; break;
    case 'holiday_seasonal': subgenreStyle = 'holiday_christmas_classic'; break;
    case 'kids_family_nursery': subgenreStyle = 'kids_family_songs'; break;
    case 'cpop_mandopop': subgenreStyle = 'mandopop_cantopop'; break;
    case 'euro_french_pop': subgenreStyle = 'french_pop_chanson'; break;
    case 'euro_german_pop': subgenreStyle = 'german_pop_schlager'; break;
    case 'euro_italian_pop': subgenreStyle = 'italian_pop_canzone'; break;
    case 'euro_other_regional': subgenreStyle = `european_regional_${lang}`; break;
    case 'turkish_anatolian': subgenreStyle = 'turkish_pop_anatolian'; break;
    case 'brazil_lusophone': subgenreStyle = 'brazilian_sertanejo_mpb'; break;
    case 'sea_thai_viet_opm': subgenreStyle = `sea_hits_${lang}`; break;
    case 'country_americana': subgenreStyle = 'country_americana'; break;
    case 'reggae_afrobeats_dancehall': subgenreStyle = 'afrobeats_reggae'; break;
    case 'indo_timur_hits':
      subgenreStyle =
        timurSubcluster === 'timur_party_viral'
          ? 'eastern_pop_viral_hit'
          : timurSubcluster === 'timur_ambon_galau'
            ? 'eastern_romantic_pop'
            : 'eastern_regional_deep_cut';
      break;
    case 'indo_pop_ballad': subgenreStyle = vec.energy <= 0.52 ? 'soulful_ballad' : 'modern_indo_pop'; break;
    case 'indo_band_rock': subgenreStyle = 'melodic_pop_rock'; break;
    case 'indo_indie_folk': subgenreStyle = 'indie_folk_alt'; break;
    case 'indo_koplo_dangdut': subgenreStyle = 'dangdut_koplo'; break;
    case 'indian_south_asian': subgenreStyle = genreLower.includes('punjabi') ? 'punjabi_bhangra' : 'bollywood_filmi'; break;
    case 'arabic_middle_east': subgenreStyle = 'arabic_pop_classic'; break;
    case 'rnb_late_soul': subgenreStyle = 'alt_rnb_soul'; break;
    case 'classic_global_legend': subgenreStyle = 'classic_anthem'; break;
    case 'kpop_idol': subgenreStyle = 'kpop_dance_pop'; break;
    case 'jpop_city_anime': subgenreStyle = genreLower.includes('city') ? 'city_pop' : 'jpop_anime_rock'; break;
    case 'alt_indie_rock': subgenreStyle = 'alternative_rock'; break;
    case 'heavy_metal_hard': subgenreStyle = 'hard_rock_metal'; break;
    case 'electronic_dance_synth': subgenreStyle = 'synth_electronic_dance'; break;
    case 'hiphop_rap_trap': subgenreStyle = 'melodic_hiphop_trap'; break;
    case 'jazz_blues_acoustic': subgenreStyle = 'jazz_acoustic_vocal'; break;
    case 'latin_global': subgenreStyle = 'reggaeton_latin_pop'; break;
    default: subgenreStyle = vec.acousticness >= 0.55 ? 'acoustic_pop_ballad' : 'mainstream_chart_pop'; break;
  }

  // 3. tempo_tier
  const tempoTier =
    bpm < 85 ? 'slow_ballad' : bpm <= 102 ? 'downtempo' : bpm <= 118 ? 'midtempo' : bpm <= 134 ? 'upbeat' : 'fast_drive';

  // 4. energy_level
  const energyLevel =
    vec.energy < 0.30 ? 'very_low' : vec.energy < 0.50 ? 'low' : vec.energy < 0.70 ? 'medium' : vec.energy < 0.85 ? 'high' : 'explosive';

  // 5. mood_valence
  let moodValence = 'warm_romantic';
  if (tier.classId === 'heavy_metal_hard' || (vec.energy >= 0.78 && vec.valence <= 0.45)) moodValence = 'intense_dark';
  else if (HEARTBREAK_THEME_RE.test(`${titleLower} ${lyricSample}`) || vec.valence < 0.36) moodValence = 'melancholic';
  else if (vec.valence < 0.48) moodValence = 'bittersweet';
  else if (PARTY_THEME_RE.test(titleLower) || (vec.valence >= 0.72 && vec.danceability >= 0.76)) moodValence = 'euphoric_party';
  else if (vec.valence >= 0.62) moodValence = 'uplifting';

  // 6. danceability_tier
  const danceabilityTier =
    vec.danceability < 0.35 ? 'ambient' : vec.danceability < 0.58 ? 'sway' : vec.danceability < 0.78 ? 'groove' : 'club_floor';

  // 7. acoustic_profile
  const acousticProfile =
    vec.acousticness >= 0.75 ? 'pure_acoustic' : vec.acousticness >= 0.48 ? 'organic_band' : vec.acousticness >= 0.22 ? 'hybrid_studio' : 'electronic_synth';

  // 8. vocal_presence
  let vocalPresence = 'lead_vocal';
  if (tier.isInstrumental || vec.instrumentalness >= 0.75) vocalPresence = 'instrumental';
  else if (/\b(feat\.?|ft\.?|with|&|,| x )\b/i.test(track.artist || '') && !/\b(?:&|\+)\s+the\b/i.test(track.artist || '')) vocalPresence = 'duet_collab';
  else if (tier.classId === 'hiphop_rap_trap' || genreLower.includes('rap') || genreLower.includes('hip-hop')) vocalPresence = 'rap_cadence';
  else if (['indo_band_rock', 'alt_indie_rock', 'heavy_metal_hard', 'kpop_idol'].includes(tier.classId)) vocalPresence = 'group_band';

  // 9. vocal_delivery
  let vocalDelivery = 'melodic_pop';
  if (vocalPresence === 'instrumental') vocalDelivery = 'non_vocal';
  else if (vocalPresence === 'rap_cadence') vocalDelivery = 'rhythmic_flow';
  else if (vec.energy <= 0.48 && vec.acousticness >= 0.55) vocalDelivery = 'soft_intimate';
  else if (['classic_global_legend', 'heavy_metal_hard', 'alt_indie_rock'].includes(tier.classId)) vocalDelivery = 'choral_anthemic';
  else if (['judika', 'lyodra', 'mahalini', 'adele', 'whitney houston', 'celine dion', 'rossa', 'cakra khan', 'shreya ghoshal', 'arijit singh'].some((k) => artistLower.includes(k))) vocalDelivery = 'power_belting';

  // 10. instrumentation_core
  let instrumentationCore = 'hybrid_pop_kit';
  if (tier.classId === 'piano_neoclassical') instrumentationCore = 'piano_strings';
  else if (tier.classId === 'soundtrack_epic') instrumentationCore = 'orchestral_brass';
  else if (tier.classId === 'indo_koplo_dangdut') instrumentationCore = 'kendang_koplo';
  else if (tier.classId === 'indo_timur_hits') instrumentationCore = 'timur_reggae_beat';
  else if (tier.classId === 'indo_indie_folk' || tier.classId === 'jazz_blues_acoustic' || vec.acousticness >= 0.62) instrumentationCore = 'acoustic_guitar_piano';
  else if (['indo_band_rock', 'alt_indie_rock', 'heavy_metal_hard', 'classic_global_legend'].includes(tier.classId)) instrumentationCore = 'electric_band_drums';
  else if (['electronic_dance_synth', 'hiphop_rap_trap', 'kpop_idol', 'rnb_late_soul'].includes(tier.classId)) instrumentationCore = 'synth_808';

  // 11. era_decade
  let eraDecade = '2020s_current';
  if (typeof track.releaseYear === 'number' && track.releaseYear > 1900) {
    if (track.releaseYear < 2000) eraDecade = 'classic_pre_2000';
    else if (track.releaseYear < 2010) eraDecade = '2000s_nostalgia';
    else if (track.releaseYear < 2020) eraDecade = '2010s_modern';
    else eraDecade = '2020s_current';
  } else if (inferEraBucket(track) === 'classic') {
    eraDecade = ['dewa 19', 'sheila on 7', 'padi', 'peterpan', 'ungu', 'nidji', 'ada band', 'samsons', 'letto'].some((k) => artistLower.includes(k))
      ? '2000s_nostalgia'
      : 'classic_pre_2000';
  }

  // 12. popularity_tier (real global & regional hit prominence)
  const ytViews = Number(track.youtubeViews) || 0;
  const dzRank = Number(track.popularityRank) || 0;
  const isExcludedTimur = tier.classId === 'indo_timur_hits' && isExcludedNonPopTimur(track);
  const isNonOriginal =
    NON_ORIGINAL_REMIX_COVER_RE.test(`${titleLower} ${albumLower}`) ||
    (tier.classId === 'indo_timur_hits' && KOPLO_CROSSOVER_ARTIST_RE.test(artistLower)) ||
    isExcludedTimur;
  const isViralTimurSignature =
    tier.classId === 'indo_timur_hits' &&
    !isNonOriginal &&
    VIRAL_TIMUR_SIGNATURE_TITLE_RE.test(titleLower);

  let popularityTier = 'regional_popular';
  if (tier.classId === 'indo_timur_hits') {
    if (isExcludedTimur) popularityTier = 'deep_cut';
    else if (ytViews >= 100_000_000 || dzRank >= 750_000 || track.streamSource === 'studio-master') popularityTier = 'global_mega_hit';
    else if (ytViews >= 10_000_000 || dzRank >= 300_000 || isViralTimurSignature) popularityTier = 'mainstream_hit';
    else if (ytViews >= 2_500_000 || dzRank >= 150_000) popularityTier = 'regional_popular';
    else if (ytViews >= 200_000 || dzRank >= 40_000) popularityTier = 'rising_indie';
    else popularityTier = 'deep_cut';
  } else {
    if (ytViews >= 100_000_000 || dzRank >= 750_000 || track.streamSource === 'studio-master') popularityTier = 'global_mega_hit';
    else if (ytViews >= 10_000_000 || dzRank >= 300_000) popularityTier = 'mainstream_hit';
    else if (ytViews >= 1_000_000 || dzRank >= 80_000 || isRecognizedCatalogArtist(track)) popularityTier = 'regional_popular';
    else if (ytViews >= 50_000 || dzRank >= 15_000) popularityTier = 'rising_indie';
    else popularityTier = 'deep_cut';
  }

  // 13. release_format
  let releaseFormat = 'studio_single';
  if (/\b(from\s+"|ost\b|soundtrack|motion picture)\b/i.test(`${titleLower} ${albumLower}`)) releaseFormat = 'soundtrack_ost';
  else if (/\b(live|unplugged|concert|session)\b/i.test(titleLower)) releaseFormat = 'live_session';
  else if (isNonOriginal || /\b(remix|mix|edit|sped up|slowed)\b/i.test(titleLower)) releaseFormat = 'remix_edit';
  else if (/\b(acoustic|piano version)\b/i.test(titleLower)) releaseFormat = 'acoustic_version';
  else if (albumLower && albumLower !== 'single' && albumLower !== titleLower) releaseFormat = 'album_track';

  // 14. lyric_theme
  let lyricTheme = 'self_reflection';
  if (tier.isInstrumental) lyricTheme = 'instrumental_score';
  else if (HEARTBREAK_THEME_RE.test(`${titleLower} ${lyricSample}`)) lyricTheme = 'heartbreak_grief';
  else if (ROMANCE_THEME_RE.test(`${titleLower} ${lyricSample}`)) lyricTheme = 'romance_devotion';
  else if (PARTY_THEME_RE.test(`${titleLower} ${lyricSample}`)) lyricTheme = 'celebration_party';
  else if (NOSTALGIA_THEME_RE.test(`${titleLower} ${lyricSample}`)) lyricTheme = 'nostalgia_memory';
  else if (ANTHEM_THEME_RE.test(`${titleLower} ${lyricSample}`)) lyricTheme = 'anthem_empowerment';

  // 15. listening_context
  let listeningContext = 'chill_coffee';
  if (tier.isInstrumental) listeningContext = 'focus_study';
  else if (vec.energy >= 0.80 && bpm >= 122) listeningContext = 'workout_energy';
  else if (danceabilityTier === 'club_floor' || moodValence === 'euphoric_party') listeningContext = 'party_hangout';
  else if (moodValence === 'melancholic' && vec.energy <= 0.55) listeningContext = 'heartbreak_rain';
  else if (tier.classId === 'rnb_late_soul' || (vec.energy <= 0.54 && bpm <= 106)) listeningContext = 'late_night';
  else if (['indo_band_rock', 'classic_global_legend', 'alt_indie_rock', 'modern_chart_pop'].includes(tier.classId)) listeningContext = 'roadtrip_drive';

  // 16. rhythm_feel
  let rhythmFeel = 'straight_4_4';
  if (tier.isInstrumental) rhythmFeel = 'rubato_free';
  else if (tier.classId === 'indo_koplo_dangdut') rhythmFeel = 'koplo_percussion';
  else if (tier.classId === 'indo_timur_hits') {
    rhythmFeel =
      timurSubcluster === 'timur_regional_niche'
        ? 'regional_folk_or_niche'
        : timurSubcluster === 'timur_ambon_galau'
          ? 'timur_ballad_sway'
          : 'reggae_bounce';
  }
  else if (tier.classId === 'hiphop_rap_trap') rhythmFeel = 'half_time_trap';
  else if (['rnb_late_soul', 'latin_global', 'electronic_dance_synth', 'jazz_blues_acoustic'].includes(tier.classId)) rhythmFeel = 'syncopated_groove';

  // 17. production_polish
  let productionPolish = 'hi_fi_studio';
  if (releaseFormat === 'live_session') productionPolish = 'concert_live';
  else if (tier.classId === 'piano_neoclassical' || tier.classId === 'soundtrack_epic') productionPolish = 'orchestral_hall';
  else if (eraDecade === 'classic_pre_2000' || tier.classId === 'jazz_blues_acoustic') productionPolish = 'analog_warm';
  else if (tier.classId === 'indo_indie_folk' && vec.energy <= 0.52) productionPolish = 'lo_fi_warm_indie';

  // 18. explicit_rating
  const explicitRating = track.explicit ? 'explicit' : 'clean';

  // 19. duration_bucket
  const durationBucket =
    dur < 160 ? 'short_hook' : dur <= 245 ? 'radio_standard' : dur <= 330 ? 'extended_ballad' : 'epic_long';

  // 20. dialect_script
  let dialectScript = `latin_${lang}`;
  if (lang === 'id') {
    if (regionalScene === 'indo_timur') dialectScript = 'latin_timur';
    else if (regionalScene === 'indo_jawa_koplo') dialectScript = 'latin_jawa';
    else if (regionalScene === 'indo_minang_melayu') dialectScript = 'latin_minang';
    else dialectScript = 'latin_id';
  } else if (HANGUL_SCRIPT_RE.test(titleRaw) || lang === 'ko') dialectScript = 'hangul_ko';
  else if (JAPANESE_KANA_RE.test(titleRaw) || lang === 'ja') dialectScript = 'kana_kanji_ja';
  else if (HANZI_SCRIPT_RE.test(titleRaw) || lang === 'zh') dialectScript = 'hanzi_zh';
  else if (CYRILLIC_SCRIPT_RE.test(titleRaw) || lang === 'ru') dialectScript = 'cyrillic_ru';
  else if (THAI_SCRIPT_RE.test(titleRaw) || lang === 'th') dialectScript = 'thai_th';
  else if (INDIC_SCRIPT_RE.test(titleRaw) || lang === 'hi') dialectScript = 'indic_hi';
  else if (ARABIC_SCRIPT_RE.test(titleRaw) || lang === 'ar') dialectScript = 'arabic_ar';

  // 21. catalog_provenance
  let catalogProvenance = 'federated_global';
  if (track.streamSource === 'studio-master' && track.id.startsWith('track-')) catalogProvenance = 'studio_master';
  else if (track.id.startsWith('dz-') || track.id.startsWith('catalog-dz')) catalogProvenance = 'deezer_global';
  else if (track.id.startsWith('it-') || track.id.startsWith('rss-') || /^catalog-\d+$/.test(track.id)) catalogProvenance = 'apple_music';
  else if (track.id.startsWith('audius-') || track.sourceTag === 'Audius') catalogProvenance = 'audius_open';
  else if (track.id.startsWith('mb-') || track.id.startsWith('catalog-mb-')) catalogProvenance = 'musicbrainz';
  else if (track.id.startsWith('yt-') || track.id.startsWith('stream-') || track.id.startsWith('catalog-yt-')) catalogProvenance = 'youtube_music';

  // 25. viral_momentum (separates chart/editorial hits from deep cuts & remixes)
  let viralMomentum = 'catalog_standard';
  if (!isNonOriginal && !isExcludedTimur) {
    if (
      ytViews >= 50_000_000 ||
      dzRank >= 800_000 ||
      (isViralTimurSignature && (TIMUR_PARTY_VIRAL_TITLE_RE.test(titleLower) || dzRank >= 840_000))
    ) {
      viralMomentum = 'chart_viral_hit';
    } else if (
      ytViews >= 10_000_000 ||
      dzRank >= 450_000 ||
      isViralTimurSignature ||
      track.streamSource === 'studio-master'
    ) {
      viralMomentum = 'editorial_signature';
    } else if (ytViews >= 1_000_000 || dzRank >= 120_000) {
      viralMomentum = 'steady_popular';
    }
  }

  // 26. co_listen_cluster (collaborative listening neighborhood)
  let coListenCluster = 'global_pop_chart';
  switch (tier.classId) {
    case 'indo_timur_hits':
      coListenCluster = timurSubcluster;
      break;
    case 'indo_pop_ballad':
      coListenCluster = regionalScene === 'indo_minang_melayu' ? 'indo_minang_melayu' : 'indo_pop_mainstream';
      break;
    case 'indo_indie_folk': coListenCluster = 'indo_senja_indie'; break;
    case 'indo_band_rock': coListenCluster = 'indo_band_2000s'; break;
    case 'indo_koplo_dangdut': coListenCluster = 'indo_koplo_jawa'; break;
    case 'sacred_christian_worship': coListenCluster = lang === 'id' ? 'indo_rohani_worship' : 'christian_catholic_worship'; break;
    case 'islamic_nasheed_spiritual': coListenCluster = lang === 'id' ? 'indo_sholawat_religi' : 'islamic_nasheed_world'; break;
    case 'holiday_seasonal': coListenCluster = 'holiday_seasonal_classics'; break;
    case 'kids_family_nursery': coListenCluster = 'kids_family_songs'; break;
    case 'cpop_mandopop': coListenCluster = 'cpop_mandopop_hits'; break;
    case 'euro_french_pop': coListenCluster = 'euro_french_hits'; break;
    case 'euro_german_pop': coListenCluster = 'euro_german_hits'; break;
    case 'euro_italian_pop': coListenCluster = 'euro_italian_hits'; break;
    case 'euro_other_regional': coListenCluster = `euro_regional_${lang}`; break;
    case 'turkish_anatolian': coListenCluster = 'turkish_hits'; break;
    case 'brazil_lusophone': coListenCluster = 'brazil_lusophone_hits'; break;
    case 'sea_thai_viet_opm': coListenCluster = `sea_hits_${lang}`; break;
    case 'country_americana': coListenCluster = 'country_americana_hits'; break;
    case 'reggae_afrobeats_dancehall': coListenCluster = 'afrobeats_reggae_hits'; break;
    case 'rnb_late_soul': coListenCluster = 'rnb_late_night'; break;
    case 'classic_global_legend': coListenCluster = 'classic_anthem_era'; break;
    case 'kpop_idol': coListenCluster = 'kpop_hits'; break;
    case 'jpop_city_anime': coListenCluster = 'jpop_anime'; break;
    case 'alt_indie_rock': coListenCluster = 'alt_rock_modern'; break;
    case 'heavy_metal_hard': coListenCluster = 'metal_hard_rock'; break;
    case 'electronic_dance_synth': coListenCluster = 'electronic_club'; break;
    case 'hiphop_rap_trap': coListenCluster = 'hiphop_rap_core'; break;
    case 'jazz_blues_acoustic': coListenCluster = 'acoustic_jazz_warm'; break;
    case 'piano_neoclassical':
    case 'soundtrack_epic': coListenCluster = 'classical_orchestral'; break;
    case 'latin_global': coListenCluster = 'latin_urbano_hits'; break;
    case 'indian_south_asian': coListenCluster = 'bollywood_hits'; break;
    case 'arabic_middle_east': coListenCluster = 'arabic_hits'; break;
    default: coListenCluster = 'global_pop_chart'; break;
  }

  const dimensions: Record<MusicFlagDimension, string> = {
    language_region: lang,
    regional_scene: regionalScene,
    sonic_class: tier.classId,
    content_domain: contentDomain,
    cultural_region: culturalRegion,
    primary_genre: family,
    subgenre_style: subgenreStyle,
    tempo_tier: tempoTier,
    energy_level: energyLevel,
    mood_valence: moodValence,
    danceability_tier: danceabilityTier,
    acoustic_profile: acousticProfile,
    vocal_presence: vocalPresence,
    vocal_delivery: vocalDelivery,
    instrumentation_core: instrumentationCore,
    era_decade: eraDecade,
    popularity_tier: popularityTier,
    release_format: releaseFormat,
    lyric_theme: lyricTheme,
    listening_context: listeningContext,
    rhythm_feel: rhythmFeel,
    production_polish: productionPolish,
    explicit_rating: explicitRating,
    duration_bucket: durationBucket,
    dialect_script: dialectScript,
    catalog_provenance: catalogProvenance,
    viral_momentum: viralMomentum,
    co_listen_cluster: coListenCluster
  };

  const tags = MUSIC_FLAG_DIMENSIONS.map((dim) => `${dim}:${dimensions[dim]}`);
  return {
    dimensions,
    tags,
    count: tags.length
  };
}

export function enrichTrackWithMusicFlags(track: Track): Track {
  if (track.musicFlags && track.musicFlags.count >= MUSIC_FLAG_DIMENSIONS.length) {
    return track;
  }
  return {
    ...track,
    musicFlags: computeTrackMusicFlags(track)
  };
}

export function computeMultiFlagSimilarity(
  seedFlags: TrackMusicFlags,
  candFlags: TrackMusicFlags
): MultiFlagSimilarityResult {
  let weightedOverlap = 0;
  let totalWeight = 0;
  const matchedDimensions: MusicFlagDimension[] = [];

  for (const dim of MUSIC_FLAG_DIMENSIONS) {
    const w = MULTI_FLAG_WEIGHTS[dim];
    totalWeight += w;
    if (seedFlags.dimensions[dim] === candFlags.dimensions[dim]) {
      weightedOverlap += w;
      matchedDimensions.push(dim);
    }
  }

  return {
    similarity: totalWeight > 0 ? clamp(weightedOverlap / totalWeight, 0, 1) : 0,
    matchedCount: matchedDimensions.length,
    totalFlags: MUSIC_FLAG_DIMENSIONS.length,
    matchedDimensions
  };
}

export function scoreCandidateTrack(
  candidate: Track,
  seedTrack: Track,
  recentIdsAndArtists: { ids: string[]; artists: string[] },
  state: RecommendationState,
  mood: MoodPreset = 'all',
  nowMs = Date.now(),
  usedBaseTitles?: Set<string>
): number {
  let score = 0;

  const seedArtist = extractPrimaryArtist(seedTrack.artist);
  const candArtist = extractPrimaryArtist(candidate.artist);
  const seedFamily = resolveGenreFamily(seedTrack.genre, seedTrack.artist, seedTrack.title);
  const candFamily = resolveGenreFamily(candidate.genre, candidate.artist, candidate.title);
  const seedClass = classifyTrackTier(seedTrack);
  const candClass = classifyTrackTier(candidate);
  const seedLang = inferTrackLanguageRegion(seedTrack);
  const candLang = inferTrackLanguageRegion(candidate);

  const seedFlags =
    seedTrack.musicFlags && seedTrack.musicFlags.count >= MUSIC_FLAG_DIMENSIONS.length
      ? seedTrack.musicFlags
      : computeTrackMusicFlags(seedTrack);
  const candFlags =
    candidate.musicFlags && candidate.musicFlags.count >= MUSIC_FLAG_DIMENSIONS.length
      ? candidate.musicFlags
      : computeTrackMusicFlags(candidate);
  const flagSim = computeMultiFlagSimilarity(seedFlags, candFlags);

  // 0. Equivalent Sonic Class / Style Tier Matching & Spotify Peer-Artist Graph
  if (candClass.classId === seedClass.classId) {
    score += 62;
  } else if (seedClass.compatibleClasses.includes(candClass.classId)) {
    score += 24;
  } else {
    score -= 48;
  }

  if (seedClass.isInstrumental !== candClass.isInstrumental) {
    score -= 60;
  }

  const candIsNicheTimur =
    candClass.classId === 'indo_timur_hits' &&
    (candFlags.dimensions.co_listen_cluster === 'timur_regional_niche' || isExcludedNonPopTimur(candidate));

  if (
    candArtist &&
    !candIsNicheTimur &&
    seedClass.peerArtists.some((peer) => {
      const p = peer.toLowerCase();
      return candArtist === p || isWordBoundaryMatch(candArtist, p);
    })
  ) {
    score += 42;
  } else if (isRecognizedCatalogArtist(candidate) && !candIsNicheTimur) {
    score += 22;
  } else if (
    mood === 'all' &&
    candArtist !== seedArtist &&
    !(
      candClass.classId === seedClass.classId &&
      seedFlags.dimensions.regional_scene === candFlags.dimensions.regional_scene &&
      !candIsNicheTimur &&
      flagSim.similarity >= 0.5
    )
  ) {
    score -= 110;
  }

  // 0b. Content Domain Wall (Christian/Catholic Worship, Islamic Spiritual, Holiday, Kids NEVER mix with secular pop)
  if (seedFlags.dimensions.content_domain !== candFlags.dimensions.content_domain) {
    score -= 950;
  }

  // 0c. Strict 23-Language / Cultural Region Isolation (no cross-language drift anywhere)
  if (seedLang === candLang) {
    score += seedLang === 'en' ? 18 : 44;
  } else {
    score -= 750;
  }

  // 0d. Contrast Guard within English catalog (Country / Heavy Metal <-> Pop / R&B / Hip-Hop)
  if (
    seedLang === 'en' &&
    candLang === 'en' &&
    candClass.classId !== seedClass.classId &&
    !seedClass.compatibleClasses.includes(candClass.classId) &&
    (ENGLISH_SUBGENRE_CONSTRAST_CLASSES.has(seedClass.classId) ||
      ENGLISH_SUBGENRE_CONSTRAST_CLASSES.has(candClass.classId)) &&
    (seedClass.classId === 'heavy_metal_hard' ||
      candClass.classId === 'heavy_metal_hard' ||
      seedClass.classId === 'country_americana' ||
      candClass.classId === 'country_americana')
  ) {
    score -= 480;
  }

  const seedBaseTitle = normalizeBaseTitle(seedTrack.title);
  const candBaseTitle = normalizeBaseTitle(candidate.title);
  if ((seedBaseTitle && candBaseTitle && seedBaseTitle === candBaseTitle) || (candBaseTitle && usedBaseTitles?.has(candBaseTitle))) {
    score -= 720;
  }

  // 1. Genre continuity
  if (candidate.genre.toLowerCase() === seedTrack.genre.toLowerCase() && candidate.genre) {
    score += 24;
  } else if (candFamily === seedFamily) {
    score += 18;
  } else if (GENRE_COMPATIBILITY[seedFamily]?.includes(candFamily)) {
    score += 8;
  } else {
    score -= 10;
  }

  // 2. Multi-Dimensional 26-Flag Music Genome Overlap + Co-Listen Cluster + Directional Hit Prominence
  score += clamp(Math.round((flagSim.similarity - 0.42) * 155), -62, 92);
  if (seedFlags.dimensions.co_listen_cluster === candFlags.dimensions.co_listen_cluster) {
    score += 36;
  }
  if (seedFlags.dimensions.regional_scene === candFlags.dimensions.regional_scene) {
    score += 28;
  }
  if (seedFlags.dimensions.mood_valence === candFlags.dimensions.mood_valence) {
    score += 14;
  }
  if (seedFlags.dimensions.listening_context === candFlags.dimensions.listening_context) {
    score += 12;
  }
  if (seedFlags.dimensions.rhythm_feel === candFlags.dimensions.rhythm_feel) {
    score += 14;
  }

  // Directional Popularity & Viral Momentum (Spotify-style popular hit priority over obscure B-sides)
  if (candFlags.dimensions.viral_momentum === 'chart_viral_hit') {
    score += 90;
  } else if (candFlags.dimensions.viral_momentum === 'editorial_signature') {
    score += 60;
  } else if (candFlags.dimensions.viral_momentum === 'steady_popular') {
    score += 20;
  }

  if (seedClass.classId === 'indo_timur_hits') {
    const seedTimurCluster = seedFlags.dimensions.co_listen_cluster;
    const candTimurCluster = candFlags.dimensions.co_listen_cluster;
    if (seedTimurCluster !== 'timur_regional_niche') {
      if (candClass.classId === 'indo_timur_hits' && (candTimurCluster === 'timur_regional_niche' || isExcludedNonPopTimur(candidate))) {
        score -= 360;
      } else if (seedTimurCluster === 'timur_party_viral' && candTimurCluster === 'timur_ambon_galau') {
        score -= 55;
      } else if (seedTimurCluster === 'timur_ambon_galau' && candTimurCluster === 'timur_party_viral') {
        score -= 35;
      }
      if (candFlags.dimensions.viral_momentum === 'catalog_standard') {
        score -= 120;
      }
    }
  }

  if (candFlags.dimensions.popularity_tier === 'global_mega_hit') {
    score += 26;
  } else if (candFlags.dimensions.popularity_tier === 'mainstream_hit') {
    score += 18;
  } else if (candFlags.dimensions.popularity_tier === 'regional_popular') {
    score += 6;
  } else if (
    candFlags.dimensions.popularity_tier === 'deep_cut' &&
    candFlags.dimensions.viral_momentum === 'catalog_standard'
  ) {
    score -= 38;
  }

  // Prefer clean canonical Apple Music / Deezer / Studio Master metadata over messy raw YouTube upload titles
  if (
    candFlags.dimensions.catalog_provenance === 'apple_music' ||
    candFlags.dimensions.catalog_provenance === 'deezer_global' ||
    candFlags.dimensions.catalog_provenance === 'studio_master'
  ) {
    score += 24;
  } else if (
    candFlags.dimensions.catalog_provenance === 'youtube_music' &&
    (/\b(omv|mv|official\s+music|lirik|lyrics)\b/i.test(candidate.title) || candidate.title.length > 52)
  ) {
    score -= 28;
  }

  // Penalize unofficial remixes, remakes, bootleg DJ mixes, and crossover covers when seed is an original release
  const seedIsRemixOrCover =
    seedFlags.dimensions.release_format === 'remix_edit' ||
    NON_ORIGINAL_REMIX_COVER_RE.test(seedTrack.title);
  const candIsRemixOrCover =
    candFlags.dimensions.release_format === 'remix_edit' ||
    NON_ORIGINAL_REMIX_COVER_RE.test(candidate.title) ||
    (seedClass.classId === 'indo_timur_hits' && KOPLO_CROSSOVER_ARTIST_RE.test(candidate.artist));
  if (!seedIsRemixOrCover && candIsRemixOrCover) {
    score -= 260;
  }

  const seedVec = estimateAudioFeatures(seedTrack);
  const candVec = estimateAudioFeatures(candidate);
  const vecSim = computeAudioVectorCosine(seedVec, candVec);
  score += clamp(Math.round((vecSim - 0.72) * 110), -26, 34);

  const seedBpm = seedTrack.bpm > 40 ? seedTrack.bpm : 112;
  const candBpm = candidate.bpm > 40 ? candidate.bpm : 112;
  const bpmDelta = Math.abs(seedBpm - candBpm);
  if (bpmDelta <= 8) score += 14;
  else if (bpmDelta <= 18) score += 9;
  else if (bpmDelta <= 30) score += 3;
  else if (bpmDelta > 50) score -= 12;

  if (inferEraBucket(seedTrack) === inferEraBucket(candidate)) {
    score += 10;
  }

  // 3. Artist separation & recency cooldown
  if (candArtist && candArtist === seedArtist) {
    score -= 140;
  }
  const recentArtistIdx = candArtist ? recentIdsAndArtists.artists.indexOf(candArtist) : -1;
  if (recentArtistIdx === 0 || recentArtistIdx === 1 || recentArtistIdx === 2) {
    score -= 140;
  } else if (recentArtistIdx >= 3 && recentArtistIdx <= 5) {
    score -= 55;
  }

  const recentIdIdx = recentIdsAndArtists.ids.indexOf(candidate.id);
  if (candidate.id === seedTrack.id) {
    score -= 500;
  } else if (recentIdIdx >= 0 && recentIdIdx < 15) {
    score -= 220;
  } else if (recentIdIdx >= 15) {
    score -= 70;
  }

  // 4. Local user behavioral signals
  const isLiked = state.likedTracks.some((t) => t.id === candidate.id);
  if (isLiked && recentIdIdx === -1) {
    score += 24;
  }
  const artistBias = candArtist ? state.artistAffinity[candArtist] || 0 : 0;
  const genreBias = state.genreAffinity[candFamily] || 0;
  score += clamp(artistBias * 4, -24, 32);
  score += clamp(genreBias * 3, -15, 24);

  const skippedAt = state.skippedAtByTrackId[candidate.id];
  if (skippedAt && nowMs - skippedAt < 25 * 60 * 1000) {
    score -= 110;
  }

  // 5. Mood filter weighting
  if (mood !== 'all') {
    if (mood === 'focus') {
      if (candFamily === 'electronic' || candFamily === 'classical' || candFamily === 'jazz' || candFamily === 'acoustic') score += 26;
      if (candBpm >= 60 && candBpm <= 108) score += 14;
    } else if (mood === 'chill') {
      if (candFamily === 'rnb' || candFamily === 'acoustic' || candFamily === 'jazz' || candFamily === 'indonesian') score += 26;
      if (candBpm <= 108) score += 12;
    } else if (mood === 'upbeat') {
      if (candFamily === 'pop' || candFamily === 'kpop' || candFamily === 'jpop' || candFamily === 'electronic' || candFamily === 'latin') score += 26;
      if (candBpm >= 110) score += 14;
    } else if (mood === 'workout') {
      if (candFamily === 'hiphop' || candFamily === 'electronic' || candFamily === 'rock') score += 28;
      if (candBpm >= 118) score += 16;
    } else if (mood === 'lateNight') {
      if (candFamily === 'rnb' || candFamily === 'jazz' || candFamily === 'indonesian') score += 26;
      if (candBpm <= 108) score += 14;
    } else if (mood === 'party') {
      if (candFamily === 'electronic' || candFamily === 'hiphop' || candFamily === 'pop' || candFamily === 'latin') score += 28;
      if (candBpm >= 118) score += 15;
    } else if (mood === 'romance') {
      if (candFamily === 'rnb' || candFamily === 'acoustic' || candFamily === 'indonesian' || candFamily === 'pop') score += 26;
      if (candBpm >= 60 && candBpm <= 112) score += 12;
    } else if (mood === 'sleep') {
      if (candFamily === 'classical' || candFamily === 'acoustic' || candFamily === 'jazz') score += 30;
      if (candBpm <= 96) score += 16;
    } else if (mood === 'indonesian') {
      if (candFamily === 'indonesian') score += 45;
    } else if (mood === 'classic') {
      if (candFamily === 'rock' || candFamily === 'jazz' || candFamily === 'classical') score += 28;
    } else if (mood === 'acoustic') {
      if (candFamily === 'acoustic' || candFamily === 'jazz' || candFamily === 'classical') score += 32;
      if (candBpm <= 116) score += 10;
    }
  }

  // 6. Duration & playable stream preference
  if (candidate.duration >= 90 && candidate.duration <= 480) score += 4;
  if (candidate.audioUrl || candidate.youtubeId) score += 5;

  // 7. Deterministic tie-breaker
  score += hashPair(seedTrack.id, candidate.id);

  return score;
}

function scoreTransitionPair(prevTrack: Track, candidate: Track): number {
  const prevFlags =
    prevTrack.musicFlags && prevTrack.musicFlags.count >= MUSIC_FLAG_DIMENSIONS.length
      ? prevTrack.musicFlags
      : computeTrackMusicFlags(prevTrack);
  const candFlags =
    candidate.musicFlags && candidate.musicFlags.count >= MUSIC_FLAG_DIMENSIONS.length
      ? candidate.musicFlags
      : computeTrackMusicFlags(candidate);
  const flagSim = computeMultiFlagSimilarity(prevFlags, candFlags);
  const prevVec = estimateAudioFeatures(prevTrack);
  const candVec = estimateAudioFeatures(candidate);
  const sim = computeAudioVectorCosine(prevVec, candVec);
  const prevBpm = prevTrack.bpm > 40 ? prevTrack.bpm : 112;
  const candBpm = candidate.bpm > 40 ? candidate.bpm : 112;
  const bpmBonus = Math.max(-18, 20 - Math.abs(prevBpm - candBpm) * 0.65);
  const prevCls = classifyTrackTier(prevTrack);
  const candCls = classifyTrackTier(candidate);
  const clsBonus =
    prevCls.classId === candCls.classId
      ? 24
      : prevCls.compatibleClasses.includes(candCls.classId)
        ? 10
        : -20;
  return (sim - 0.72) * 80 + (flagSim.similarity - 0.45) * 60 + bpmBonus + clsBonus;
}

export function buildSmartQueueFromPool(
  seedTrack: Track,
  pool: Track[],
  recentTracks: Track[],
  state: RecommendationState,
  mood: MoodPreset = 'all',
  limit = 25
): Track[] {
  const uniqueMap = new Map<string, Track>();
  for (const t of pool) {
    if (t && t.id && t.id !== seedTrack.id && !uniqueMap.has(t.id)) {
      uniqueMap.set(t.id, t);
    }
  }
  const remaining = Array.from(uniqueMap.values());
  const ordered: Track[] = [];
  const rollingIds = [seedTrack.id, ...recentTracks.slice(0, 12).map((t) => t.id)];
  const rollingArtists = [
    extractPrimaryArtist(seedTrack.artist),
    ...recentTracks.slice(0, 5).map((t) => extractPrimaryArtist(t.artist))
  ];
  const usedBaseTitles = new Set<string>();
  const seedBase = normalizeBaseTitle(seedTrack.title);
  if (seedBase) usedBaseTitles.add(seedBase);
  const artistSessionCounts = new Map<string, number>();

  let prevTrack = seedTrack;

  while (remaining.length > 0 && ordered.length < limit) {
    let bestIdx = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const cand = remaining[i];
      // 72% anchor similarity to user's original seed + 28% smooth transition from previous track
      const anchorScore = scoreCandidateTrack(
        cand,
        seedTrack,
        { ids: rollingIds, artists: rollingArtists },
        state,
        mood,
        Date.now(),
        usedBaseTitles
      );
      const transScore =
        prevTrack.id === seedTrack.id ? anchorScore : scoreTransitionPair(prevTrack, cand);
      const candArtist = extractPrimaryArtist(cand.artist);
      const sessionArtistCount = candArtist ? artistSessionCounts.get(candArtist) || 0 : 0;
      const artistCapPenalty = sessionArtistCount >= 2 ? 160 : 0;

      const combinedScore = anchorScore * 0.72 + transScore * 0.28 - artistCapPenalty;
      if (combinedScore > bestScore) {
        bestScore = combinedScore;
        bestIdx = i;
      }
    }
    // Hard-stop guard: never emit any cross-language, cross-domain, or duplicate-cover tracks even on the first slot
    if (bestScore < -220) {
      break;
    }
    const chosen = remaining.splice(bestIdx, 1)[0];
    ordered.push(chosen);
    const chosenBase = normalizeBaseTitle(chosen.title);
    if (chosenBase) usedBaseTitles.add(chosenBase);

    rollingIds.unshift(chosen.id);
    if (rollingIds.length > 18) rollingIds.pop();
    const chosenArtist = extractPrimaryArtist(chosen.artist);
    if (chosenArtist) {
      artistSessionCounts.set(chosenArtist, (artistSessionCounts.get(chosenArtist) || 0) + 1);
      rollingArtists.unshift(chosenArtist);
      if (rollingArtists.length > 6) rollingArtists.pop();
    }
    prevTrack = chosen;
  }

  return ordered;
}

export function pickNextTrackPure(params: {
  currentTrack: Track;
  queue: Track[];
  manualQueue: Track[];
  recentTracks: Track[];
  state: RecommendationState;
  mood: MoodPreset;
}): {
  nextTrack: Track;
  consumedManual: boolean;
  shouldRestartCurrent: boolean;
} {
  const { currentTrack, queue, manualQueue, recentTracks, state, mood } = params;

  if (state.repeatMode === 'one') {
    return { nextTrack: currentTrack, consumedManual: false, shouldRestartCurrent: true };
  }

  if (manualQueue.length > 0) {
    return { nextTrack: manualQueue[0], consumedManual: true, shouldRestartCurrent: false };
  }

  const recentIds = [currentTrack.id, ...recentTracks.slice(0, 14).map((t) => t.id)];
  const recentArtists = [
    extractPrimaryArtist(currentTrack.artist),
    ...recentTracks.slice(0, 5).map((t) => extractPrimaryArtist(t.artist))
  ];

  const currentBase = normalizeBaseTitle(currentTrack.title);
  const pool = queue.filter((t) => t.id !== currentTrack.id);
  if (pool.length === 0) {
    return { nextTrack: currentTrack, consumedManual: false, shouldRestartCurrent: true };
  }

  const distinctTitlePool = currentBase
    ? pool.filter((t) => normalizeBaseTitle(t.title) !== currentBase)
    : pool;
  if (distinctTitlePool.length === 0) {
    return { nextTrack: currentTrack, consumedManual: false, shouldRestartCurrent: true };
  }
  const candidatePool = distinctTitlePool;
  const excludeCurrentTitleSet = currentBase ? new Set([currentBase]) : undefined;

  if (state.shuffle) {
    let bestTrack = candidatePool[0];
    let bestScore = -Infinity;
    for (const cand of candidatePool) {
      const s = scoreCandidateTrack(
        cand,
        currentTrack,
        { ids: recentIds, artists: recentArtists },
        state,
        mood,
        Date.now(),
        excludeCurrentTitleSet
      );
      if (s > bestScore) {
        bestScore = s;
        bestTrack = cand;
      }
    }
    return { nextTrack: bestTrack, consumedManual: false, shouldRestartCurrent: false };
  }

  const currentIdx = queue.findIndex((t) => t.id === currentTrack.id);
  if (currentIdx >= 0 && currentIdx + 1 < queue.length) {
    for (let idx = currentIdx + 1; idx < queue.length; idx++) {
      const cand = queue[idx];
      if (!cand || cand.id === currentTrack.id) continue;
      if (currentBase && normalizeBaseTitle(cand.title) === currentBase) continue;
      return { nextTrack: cand, consumedManual: false, shouldRestartCurrent: false };
    }
  }

  // End of linear queue (or only duplicate titles left): pick highest scored distinct-title track
  let bestWrap = candidatePool[0];
  let bestScore = -Infinity;
  for (const cand of candidatePool) {
    const s = scoreCandidateTrack(
      cand,
      currentTrack,
      { ids: recentIds, artists: recentArtists },
      state,
      mood,
      Date.now(),
      excludeCurrentTitleSet
    );
    if (s > bestScore) {
      bestScore = s;
      bestWrap = cand;
    }
  }
  return { nextTrack: bestWrap, consumedManual: false, shouldRestartCurrent: false };
}

export function getRelatedArtistsFromDirectory(
  artistName: string,
  genre: string,
  count = 4
): IndexedArtist[] {
  const targetName = extractPrimaryArtist(artistName);
  const targetFamily = resolveGenreFamily(genre, artistName);
  const compatibleFamilies = new Set<GenreFamily>([
    targetFamily,
    ...(GENRE_COMPATIBILITY[targetFamily] || [])
  ]);

  const exactGenreMatches: IndexedArtist[] = [];
  const familyMatches: IndexedArtist[] = [];

  for (const entry of ARTISTS_DIRECTORY) {
    const norm = entry.name.toLowerCase();
    if (norm === targetName) continue;
    const fam = resolveGenreFamily(entry.genre, entry.name);
    if (fam === targetFamily) {
      exactGenreMatches.push(entry);
    } else if (compatibleFamilies.has(fam)) {
      familyMatches.push(entry);
    }
  }

  const combined = exactGenreMatches.length >= count
    ? exactGenreMatches
    : [...exactGenreMatches, ...familyMatches];

  if (combined.length === 0) return ARTISTS_DIRECTORY.slice(0, count);

  const seedHash = Math.floor(hashPair(artistName, genre) * 100);
  const picked: IndexedArtist[] = [];
  const step = Math.max(1, Math.floor(combined.length / count));
  for (let i = 0; i < count && i < combined.length; i++) {
    const idx = (seedHash + i * step) % combined.length;
    if (!picked.some((p) => p.name === combined[idx].name)) {
      picked.push(combined[idx]);
    }
  }
  return picked;
}

export function getClassMatchedSeedQueries(
  track: Pick<Track, 'title' | 'artist' | 'genre' | 'bpm'> & Partial<Pick<Track, 'album' | 'lyrics'>>,
  mood: MoodPreset = 'all',
  count = 4
): string[] {
  const seedPrimary = extractPrimaryArtist(track.artist);
  const classProfile = classifyTrackTier(track);
  const seedLang = inferTrackLanguageRegion(track);
  const seedHash = Math.floor(hashPair(track.artist || 'artist', track.title || 'title') * 100);

  // Eastern Indonesian (Hits Lagu Timur) sub-cluster hit discovery queries matching Spotify's viral Timur radio graph
  if (classProfile.classId === 'indo_timur_hits') {
    const titleLower = String(track.title || '').toLowerCase();
    const isGalauSeed =
      TIMUR_GALAU_AMBON_TITLE_RE.test(titleLower) && !TIMUR_PARTY_VIRAL_TITLE_RE.test(titleLower);
    const timurHitQueries = isGalauSeed
      ? [
          'Tamang Pung Kisah Fresly Nikijuluw',
          'Rindu Rumah Wizz Baker',
          'Bale Pulang Justy Aldrin',
          'Cinta Beda Agama Vicky Salamor',
          'Cinta Sakota Mitha Talahatu',
          'Sa Lelah Glen Sebastian',
          'Janji Putih Doddie Latuharhary',
          'Rumah Par Ale Justy Aldrin',
          'Gagal Berjuang Gihon Marel',
          'Semata Karenamu Mario G Klau'
        ]
      : [
          'TABOLA BALE Silet Open Up',
          'Pica Pica Juan Reza',
          'Stecu Stecu Faris Adam',
          'Mode Pesawat Dandy Barakati',
          'Ngapain Repot Toton Caribo',
          'Orang Baru Lebe Gacor Ecko Show',
          'Garam dan Madu Tenxi',
          'Karna Su Sayang Near',
          'Jang Ganggu Shine Of Black',
          'Bale Pulang Justy Aldrin',
          'Kaka Main Salah Putry Pasanea',
          'Ora Urus Toton Caribo',
          'Taguling Guling Silet Open Up',
          'Ubur Ubur Ikan Lele Juan Reza',
          'Cuma Saya M.A.C',
          'Ambon Manise Toton Caribo'
        ];
    const filteredHits = timurHitQueries.filter(
      (q) =>
        (!seedPrimary || !q.toLowerCase().includes(seedPrimary)) &&
        (!titleLower || !q.toLowerCase().includes(titleLower))
    );
    const chosen: string[] = [];
    const step = filteredHits.length > count ? Math.max(1, Math.floor(filteredHits.length / Math.max(1, count))) : 1;
    for (let i = 0; i < filteredHits.length && chosen.length < count; i++) {
      const q = filteredHits[(seedHash + i * step) % filteredHits.length];
      if (!chosen.includes(q)) chosen.push(q);
    }
    if (chosen.length >= count) {
      return chosen.slice(0, count);
    }
  }

  // Domain- & language-specific hit discovery queries (isolates Sacred/Holiday/Kids/Chinese/European/SEA)
  let domainOrRegionPool: string[] | null = null;
  if (classProfile.classId === 'sacred_christian_worship') {
    domainOrRegionPool =
      seedLang === 'id'
        ? ['JPCC Worship', 'True Worshippers', 'Natashia Nikita Lagu Rohani', 'Maria Shandi Rohani Kristen', 'Kidung Jemaat Katolik']
        : ['Hillsong United', 'Elevation Worship', 'Lauren Daigle', 'Matt Maher Catholic', 'Chris Tomlin', 'Phil Wickham'];
  } else if (classProfile.classId === 'islamic_nasheed_spiritual') {
    domainOrRegionPool =
      seedLang === 'id'
        ? ['Opick Religi', 'Sabyan Gambus Sholawat', 'Haddad Alwi Sulis', 'Ungu Lagu Religi']
        : ['Maher Zain', 'Sami Yusuf', 'Harris J', 'Mesut Kurtis', 'Humood AlKhudher'];
  } else if (classProfile.classId === 'holiday_seasonal') {
    domainOrRegionPool = ['Michael Buble Christmas', 'Bing Crosby Holiday', 'Brenda Lee Christmas', 'Bobby Helms Christmas', 'Nat King Cole Christmas'];
  } else if (classProfile.classId === 'kids_family_nursery') {
    domainOrRegionPool = ['Pinkfong Baby Shark', 'Cocomelon Nursery Rhymes', 'Super Simple Songs', 'The Wiggles'];
  } else if (seedLang === 'ro') {
    domainOrRegionPool = ['O-Zone Dragostea Din Tei', 'Inna Romanian', 'Haiducii', 'Carlas Dreams', 'Irina Rimes'];
  } else if (seedLang === 'nl') {
    domainOrRegionPool = ['Suzan & Freek', 'Snelle', 'Flemming', 'Blof Dutch', 'Marco Borsato'];
  } else if (seedLang === 'pl') {
    domainOrRegionPool = ['Sanah', 'Dawid Podsiadlo', 'Taco Hemingway', 'Vito Bambino'];
  } else if (seedLang === 'nordic') {
    domainOrRegionPool = ['Veronica Maggio', 'Hakan Hellstrom', 'Rasmus Seebach', 'Karpe'];
  } else if (seedLang === 'ru') {
    domainOrRegionPool = ['Miyagi Andy Panda', 'Zemfira', 'Kino Viktor Tsoi', 'Anna Asti'];
  } else if (seedLang === 'th') {
    domainOrRegionPool = ['Jeff Satur', 'BOWKYLION', 'Three Man Down', 'Ink Waruntorn', 'Tilly Birds'];
  } else if (seedLang === 'vi') {
    domainOrRegionPool = ['Son Tung M-TP', 'Hoang Thuy Linh', 'Den Vau', 'AMEE', 'My Tam'];
  } else if (seedLang === 'tl') {
    domainOrRegionPool = ['Ben&Ben', 'Moira Dela Torre', 'BINI P-Pop', 'Zack Tabudlo', 'Arthur Nery'];
  } else if (seedLang === 'zh') {
    domainOrRegionPool = ['Jay Chou', 'JJ Lin', 'Eason Chan', 'G.E.M. Mandopop', 'Eric Chou', 'Mayday', 'Faye Wong'];
  } else if (seedLang === 'fr') {
    domainOrRegionPool = ['Stromae', 'Indila', 'Aya Nakamura', 'Gims', 'Angele', 'Louane', 'Zaz'];
  } else if (seedLang === 'de') {
    domainOrRegionPool = ['Nena', 'Rammstein', 'Apache 207', 'Mark Forster', 'AnnenMayKantereit', 'Silbermond'];
  } else if (seedLang === 'it') {
    domainOrRegionPool = ['Laura Pausini', 'Eros Ramazzotti', 'Mahmood', 'Ultimo', 'Tiziano Ferro', 'Marco Mengoni'];
  } else if (seedLang === 'tr') {
    domainOrRegionPool = ['Tarkan', 'Sezen Aksu', 'Semicenk', 'Mabel Matiz', 'Simge'];
  } else if (seedLang === 'pt') {
    domainOrRegionPool = ['Gusttavo Lima', 'Marilia Mendonca', 'Jorge & Mateus', 'Henrique & Juliano', 'Seu Jorge'];
  }

  if (domainOrRegionPool && domainOrRegionPool.length > 0) {
    const filteredDomainPool = domainOrRegionPool.filter(
      (name) => !seedPrimary || !name.toLowerCase().includes(seedPrimary)
    );
    const chosen: string[] = [];
    const list = filteredDomainPool.length > 0 ? filteredDomainPool : domainOrRegionPool;
    const step = list.length > count ? Math.max(1, Math.floor(list.length / Math.max(1, count))) : 1;
    for (let i = 0; i < list.length && chosen.length < count; i++) {
      const q = list[(seedHash + i * step) % list.length];
      if (!chosen.includes(q)) chosen.push(q);
    }
    return chosen.slice(0, count);
  }

  const seedContentDomain = resolveContentDomain(classProfile);
  const peerPool = classProfile.peerArtists.filter(
    (name) => name.toLowerCase() !== seedPrimary && !seedPrimary.includes(name.toLowerCase())
  );

  const directorySameClass = ARTISTS_DIRECTORY.filter((entry) => {
    const norm = entry.name.toLowerCase();
    if (norm === seedPrimary || peerPool.some((p) => p.toLowerCase() === norm)) return false;
    const probe = { title: '', artist: entry.name, genre: entry.genre, bpm: track.bpm };
    const probeTier = classifyTrackTier(probe);
    if (probeTier.classId !== classProfile.classId) return false;
    if (resolveContentDomain(probeTier) !== seedContentDomain) return false;
    return inferTrackLanguageRegion(probe) === seedLang;
  }).map((e) => e.name);

  const moodQueries =
    mood !== 'all' && ((seedLang === 'en' && seedContentDomain === 'secular_general') || mood === 'indonesian')
      ? getMoodSeedQueries(mood)
      : [];

  const combined = Array.from(new Set(peerPool));
  const result: string[] = [];

  if (mood !== 'all' && moodQueries.length > 0) {
    result.push(moodQueries[seedHash % moodQueries.length]);
  }

  const pickRotated = (list: string[]) => {
    if (list.length === 0) return;
    const step = list.length > count ? Math.max(1, Math.floor(list.length / Math.max(1, count))) : 1;
    for (let i = 0; i < list.length && result.length < count; i++) {
      const candidate = list[(seedHash + i * step) % list.length];
      if (!result.includes(candidate)) {
        result.push(candidate);
      }
    }
  };

  pickRotated(combined);
  if (result.length < count) {
    pickRotated(directorySameClass);
  }

  if (result.length < count) {
    const fallback = getRelatedArtistsFromDirectory(track.artist, track.genre, count * 3);
    for (const f of fallback) {
      if (result.length >= count) break;
      const probe = { title: '', artist: f.name, genre: f.genre, bpm: track.bpm };
      const probeLang = inferTrackLanguageRegion(probe);
      const probeTier = classifyTrackTier(probe);
      if (probeLang !== seedLang) continue;
      if (resolveContentDomain(probeTier) !== seedContentDomain) continue;
      if (!result.includes(f.name) && f.name.toLowerCase() !== seedPrimary) {
        result.push(f.name);
      }
    }
  }

  return result.slice(0, count);
}

/**
 * Filter a candidate pool to genre-, vibe-, domain-, and language-cohesive tracks around `seedTrack`,
 * enforcing strict content-domain and 23-language boundaries so tracks never leak across languages or sacred/secular domains.
 */
export function selectCohesiveCandidatePool(
  seedTrack: Track,
  candidates: Track[],
  minSameLangClass = 4
): Track[] {
  const seedTier = classifyTrackTier(seedTrack);
  const seedLang = inferTrackLanguageRegion(seedTrack);
  const seedDomain = resolveContentDomain(seedTier);
  const deduped: Track[] = [];
  const seen = new Set<string>();

  for (const cand of candidates) {
    if (!cand || !cand.id || cand.id === seedTrack.id) continue;
    if (seen.has(cand.id)) continue;
    seen.add(cand.id);
    deduped.push(cand);
  }

  // Hard Content-Domain & 23-Language boundary filter applied upfront before any class matching
  const seedIsRemixOrCover = NON_ORIGINAL_REMIX_COVER_RE.test(seedTrack.title);
  const langSafePool = deduped.filter((cand) => {
    const ct = classifyTrackTier(cand);
    const cl = inferTrackLanguageRegion(cand);
    const cd = resolveContentDomain(ct);

    if (seedDomain !== cd) return false;
    if (seedLang === 'instrumental') {
      return ct.isInstrumental;
    }
    if (cl !== seedLang) return false;

    // Extra guard for Indonesian & Lagu Timur seeds: block pure English-titled tracks
    if (seedLang === 'id' && seedDomain === 'secular_general' && hasPureEnglishTitleWithoutIndoSignal(cand.title)) {
      return false;
    }
    // For Eastern Indonesian hits, exclude unofficial remakes/DJ mixes/Koplo covers & non-Pop-Timur subgenres
    if (
      seedTier.classId === 'indo_timur_hits' &&
      !seedIsRemixOrCover &&
      !isExcludedNonPopTimur(seedTrack) &&
      isExcludedNonPopTimur(cand)
    ) {
      return false;
    }
    return true;
  });

  // For English contrast classes (Country <-> Heavy Metal / Hip-Hop), keep strong subgenre separation
  const filteredContrastPool =
    seedLang === 'en' && seedDomain === 'secular_general' && ENGLISH_SUBGENRE_CONSTRAST_CLASSES.has(seedTier.classId)
      ? langSafePool.filter((cand) => {
          const cid = classifyTrackTier(cand).classId;
          return !ENGLISH_SUBGENRE_CONSTRAST_CLASSES.has(cid) || cid === seedTier.classId;
        })
      : langSafePool;

  const workingPool = filteredContrastPool.length > 0 ? filteredContrastPool : langSafePool;

  const exactClassAndLang = workingPool.filter((cand) => classifyTrackTier(cand).classId === seedTier.classId);

  if (seedTier.classId === 'indo_timur_hits') {
    const seedSubcluster = getTimurSubcluster(seedTrack);
    if (seedSubcluster === 'timur_party_viral' || seedSubcluster === 'timur_ambon_galau') {
      const qualifiedHits = exactClassAndLang.filter((cand) => isQualifiedPopTimurHit(cand));
      const sameSubclusterHits = qualifiedHits.filter((cand) => getTimurSubcluster(cand) === seedSubcluster);
      if (sameSubclusterHits.length >= 10) {
        return sameSubclusterHits;
      }
      if (qualifiedHits.length >= 1) {
        return [
          ...sameSubclusterHits,
          ...qualifiedHits.filter((c) => !sameSubclusterHits.some((s) => s.id === c.id))
        ];
      }
    }
  }

  if (exactClassAndLang.length >= (seedTier.classId === 'indo_timur_hits' ? 1 : minSameLangClass)) {
    return exactClassAndLang;
  }

  const sameLangAndClass = workingPool.filter((cand) => {
    const ct = classifyTrackTier(cand);
    return ct.classId === seedTier.classId || seedTier.compatibleClasses.includes(ct.classId);
  });

  if (sameLangAndClass.length >= minSameLangClass) {
    return sameLangAndClass;
  }

  if (exactClassAndLang.length > 0 && sameLangAndClass.length > 0) {
    return sameLangAndClass;
  }

  if (seedDomain !== 'secular_general' || ISOLATED_DOMAIN_CLASSES.has(seedTier.classId)) {
    return exactClassAndLang.length > 0 ? exactClassAndLang : workingPool;
  }

  if (seedLang !== 'en' && seedLang !== 'instrumental') {
    return sameLangAndClass.length > 0
      ? [...sameLangAndClass, ...workingPool.filter((c) => !sameLangAndClass.some((s) => s.id === c.id))]
      : workingPool;
  }

  return sameLangAndClass.length >= 2 ? sameLangAndClass : workingPool;
}

export function getMoodSeedQueries(mood: MoodPreset): string[] {
  switch (mood) {
    case 'focus':
      return ['Yiruma', 'Ludovico Einaudi', 'Daft Punk Instrumental', 'Max Richter'];
    case 'chill':
      return ['Frank Ocean', 'Daniel Caesar', 'Lauv', 'NIKI'];
    case 'upbeat':
      return ['Dua Lipa', 'The Weeknd', 'Bruno Mars', 'YOASOBI'];
    case 'workout':
      return ['Eminem', 'Kendrick Lamar', 'Imagine Dragons', 'David Guetta'];
    case 'lateNight':
      return ['The Weeknd', 'Hindia', 'NIKI', 'Joji'];
    case 'party':
      return ['Calvin Harris', 'Dua Lipa', 'BLACKPINK', 'Pitbull'];
    case 'romance':
      return ['Tulus', 'Adele', 'Billie Eilish', 'Mahalini'];
    case 'sleep':
      return ['Max Richter', 'Yiruma', 'Olafur Arnalds', 'Debussy'];
    case 'indonesian':
      return ['Tulus', 'NOAH', 'Sheila On 7', 'Raisa'];
    case 'classic':
      return ['Queen', 'Fleetwood Mac', 'The Beatles', 'Michael Jackson'];
    case 'acoustic':
      return ['Ed Sheeran', 'John Mayer', 'Laufey', 'Bon Iver'];
    default:
      return ['The Weeknd', 'Taylor Swift', 'Coldplay', 'Tulus'];
  }
}

export type LyricCardTheme = 'nocturne' | 'emerald' | 'daylight';

const LYRIC_THEME_STYLES: Record<
  LyricCardTheme,
  {
    bgStops: [string, string, string];
    glow: string;
    titleColor: string;
    artistColor: string;
    lyricColor: string;
    subLyricColor: string;
    accentColor: string;
    divider: string;
    artFallbackBg: string;
  }
> = {
  nocturne: {
    bgStops: ['#0C1412', '#07090F', '#04060A'],
    glow: 'rgba(16, 185, 129, 0.22)',
    titleColor: '#F8FAFC',
    artistColor: '#94A3B8',
    lyricColor: '#FFFFFF',
    subLyricColor: '#94A3B8',
    accentColor: '#10B981',
    divider: 'rgba(255, 255, 255, 0.08)',
    artFallbackBg: '#111926'
  },
  emerald: {
    bgStops: ['#052E24', '#064E3B', '#04221C'],
    glow: 'rgba(52, 211, 153, 0.28)',
    titleColor: '#ECFDF5',
    artistColor: '#A7F3D0',
    lyricColor: '#FFFFFF',
    subLyricColor: '#A7F3D0',
    accentColor: '#6EE7B7',
    divider: 'rgba(255, 255, 255, 0.14)',
    artFallbackBg: '#065F46'
  },
  daylight: {
    bgStops: ['#FAF7F2', '#F3EEE5', '#EAE2D6'],
    glow: 'rgba(16, 185, 129, 0.14)',
    titleColor: '#0F172A',
    artistColor: '#475569',
    lyricColor: '#090D16',
    subLyricColor: '#475569',
    accentColor: '#047857',
    divider: 'rgba(15, 23, 42, 0.10)',
    artFallbackBg: '#E2E8F0'
  }
};

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function renderLyricCardCanvas(
  track: Track,
  selectedLines: LyricLine[],
  theme: LyricCardTheme = 'nocturne',
  targetCanvas?: HTMLCanvasElement
): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;
  const width = 1080;
  const height = 1350;
  const canvas = targetCanvas || document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const palette = LYRIC_THEME_STYLES[theme] || LYRIC_THEME_STYLES.nocturne;

  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, palette.bgStops[0]);
  bgGrad.addColorStop(0.5, palette.bgStops[1]);
  bgGrad.addColorStop(1, palette.bgStops[2]);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(
    width * 0.25,
    height * 0.22,
    40,
    width * 0.25,
    height * 0.22,
    640
  );
  glow.addColorStop(0, palette.glow);
  glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const artSize = 180;
  const artX = 96;
  const artY = 108;
  let drewArtwork = false;
  if (track.coverUrl) {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.crossOrigin = 'anonymous';
        const timer = window.setTimeout(() => reject(new Error('Image timeout')), 3500);
        image.onload = () => {
          window.clearTimeout(timer);
          resolve(image);
        };
        image.onerror = () => {
          window.clearTimeout(timer);
          reject(new Error('Image load failed'));
        };
        image.src = track.coverUrl;
      });
      ctx.save();
      drawRoundedRectPath(ctx, artX, artY, artSize, artSize, 24);
      ctx.clip();
      ctx.drawImage(img, artX, artY, artSize, artSize);
      ctx.restore();
      drewArtwork = true;
    } catch {
      drewArtwork = false;
    }
  }

  if (!drewArtwork) {
    ctx.fillStyle = palette.artFallbackBg;
    drawRoundedRectPath(ctx, artX, artY, artSize, artSize, 24);
    ctx.fill();
    ctx.fillStyle = palette.accentColor;
    ctx.font = '700 64px "Plus Jakarta Sans", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText((track.title || 'S').slice(0, 2).toUpperCase(), artX + 48, artY + artSize / 2);
  }

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = palette.titleColor;
  ctx.font = '700 42px "Plus Jakarta Sans", sans-serif';
  const titleText = (track.title || 'Unknown Track').slice(0, 28);
  ctx.fillText(titleText, artX + artSize + 36, artY + 76);

  ctx.fillStyle = palette.artistColor;
  ctx.font = '500 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText((track.artist || 'Unknown Artist').slice(0, 34), artX + artSize + 36, artY + 126);

  ctx.fillStyle = palette.accentColor;
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText((track.genre || 'Music').toUpperCase(), artX + artSize + 36, artY + 168);

  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, 356);
  ctx.lineTo(width - 96, 356);
  ctx.stroke();

  const wrapLines = (text: string, maxWidth: number, font: string): string[] => {
    ctx.font = font;
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
    return lines;
  };

  const validLines = selectedLines.filter((l) => Boolean(l?.text?.trim())).slice(0, 4);
  const mainLinesText =
    validLines.length > 0
      ? validLines.map((l) => l.text.trim())
      : [`${track.title} — ${track.artist}`];
  const secondaryText =
    validLines.length === 1 ? validLines[0].translation?.trim() || '' : '';

  const lineCount = mainLinesText.length;
  const fontSize = lineCount >= 3 ? 46 : 56;
  const lineAdvance = lineCount >= 3 ? 64 : 76;
  const mainFont = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;

  let y = lineCount >= 3 ? 470 : 510;
  ctx.fillStyle = palette.lyricColor;
  ctx.font = mainFont;

  for (const quoteLine of mainLinesText) {
    const wrapped = wrapLines(quoteLine, width - 192, mainFont).slice(0, 3);
    for (const wLine of wrapped) {
      if (y > height - 210) break;
      ctx.fillText(wLine, 96, y);
      y += lineAdvance;
    }
    y += 18;
  }

  if (secondaryText && y < height - 180) {
    y += 14;
    const subFont = '500 32px "Plus Jakarta Sans", sans-serif';
    const wrappedSub = wrapLines(secondaryText, width - 192, subFont).slice(0, 3);
    ctx.fillStyle = palette.subLyricColor;
    ctx.font = subFont;
    for (const line of wrappedSub) {
      ctx.fillText(line, 96, y);
      y += 44;
    }
  }

  ctx.fillStyle = palette.accentColor;
  ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SONACAST', 96, height - 96);

  ctx.fillStyle = palette.artistColor;
  ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText((track.album || 'Studio Release').slice(0, 38), 270, height - 96);

  return canvas;
}

export async function exportLyricQuotePng(
  track: Track,
  activeLine: LyricLine | null,
  nextLine?: LyricLine | null,
  theme: LyricCardTheme = 'nocturne',
  customLines?: LyricLine[]
): Promise<boolean> {
  const chosenLines =
    customLines && customLines.length > 0
      ? customLines
      : [activeLine, nextLine].filter((item): item is LyricLine => Boolean(item && item.text.trim()));

  const canvas = await renderLyricCardCanvas(track, chosenLines, theme);
  if (!canvas) return false;

  try {
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    const safeName = (track.title || 'sonacast-lyric')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    a.href = dataUrl;
    a.download = `${safeName || 'sonacast'}-lyric-card.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}

