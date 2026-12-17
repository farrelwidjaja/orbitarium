import type { Mission } from './types'

/**
 * Komet dan asteroid dengan orbit elips (elemen Kepler, ekliptika J2000).
 * Elemen orbit dibulatkan dari katalog JPL dan NASA; posisinya perkiraan
 * untuk tujuan edukatif, bukan untuk navigasi.
 */
export interface SmallBody {
  id: string
  name: string
  nickname: string
  type: 'komet' | 'asteroid'
  kind: string
  color: string
  /** Setengah sumbu panjang (SA). */
  a: number
  e: number
  /** Inklinasi, bujur simpul naik, argumen perihelion (derajat). */
  i: number
  node: number
  peri: number
  /** Tanggal lintasan perihelion (UTC). */
  perihelion: string
  /** Jari-jari rata-rata (km). */
  radiusKm: number
  /** Jari-jari tampilan pada skala sinematik. */
  cineRadius: number
  shape?: [number, number, number]
  stats: { label: string; value: string; note?: string }[]
  description: string[]
  history: string[]
  facts: string[]
  missions: Mission[]
  why?: string[]
}

export const SMALL_BODIES: SmallBody[] = [
  {
    id: 'halley',
    name: 'Komet Halley',
    nickname: '1P/Halley',
    type: 'komet',
    kind: 'Komet periode pendek',
    color: '#BFD8FF',
    a: 17.83,
    e: 0.967,
    i: 162.3,
    node: 58.4,
    peri: 111.3,
    perihelion: '1986-02-09',
    radiusKm: 5.5,
    cineRadius: 0.14,
    shape: [1.6, 0.9, 0.85],
    stats: [
      { label: 'Ukuran inti', value: '±15 × 8 km' },
      { label: 'Satu putaran orbit', value: '±76 tahun' },
      { label: 'Titik terdekat ke Matahari', value: '0,59 SA', note: 'di dalam orbit Venus' },
      { label: 'Titik terjauh', value: '±35 SA', note: 'melewati orbit Neptunus' },
      { label: 'Kunjungan terakhir', value: '9 Februari 1986' },
      { label: 'Kunjungan berikutnya', value: '28 Juli 2061' },
    ],
    description: [
      'Komet Halley adalah komet paling terkenal, satu-satunya komet periode pendek yang bisa dilihat dengan mata telanjang dan bisa disaksikan dua kali seumur hidup.',
      'Orbitnya sangat lonjong dan berlawanan arah dengan planet-planet.',
    ],
    history: [
      'Edmond Halley menghitung bahwa komet yang terlihat pada 1531, 1607, dan 1682 adalah komet yang sama, lalu meramalkan kembalinya pada 1758. Ramalannya terbukti.',
    ],
    facts: [
      'Debu yang ditinggalkan Halley menjadi hujan meteor Eta Aquariid (Mei) dan Orionid (Oktober).',
      'Intinya termasuk benda paling gelap di tata surya, segelap arang.',
    ],
    missions: [{ year: '1986', name: 'Giotto', text: 'Wahana ESA yang terbang sekitar 600 km dari inti Halley dan memotretnya.' }],
    why: ['Komet adalah sisa bahan pembentuk tata surya yang hampir tidak berubah sejak 4,6 miliar tahun lalu.'],
  },
  {
    id: 'encke',
    name: 'Komet Encke',
    nickname: '2P/Encke',
    type: 'komet',
    kind: 'Komet periode pendek',
    color: '#CFE3FF',
    a: 2.215,
    e: 0.848,
    i: 11.78,
    node: 334.57,
    peri: 186.54,
    perihelion: '2023-10-22',
    radiusKm: 2.4,
    cineRadius: 0.12,
    shape: [1.3, 1, 0.9],
    stats: [
      { label: 'Ukuran inti', value: '±4,8 km' },
      { label: 'Satu putaran orbit', value: '3,3 tahun', note: 'tercepat di antara komet terang' },
      { label: 'Titik terdekat ke Matahari', value: '0,34 SA', note: 'di dalam orbit Merkurius' },
      { label: 'Titik terjauh', value: '±4,1 SA' },
    ],
    description: ['Komet Encke punya orbit tersingkat di antara komet yang terang, hanya sekitar 3,3 tahun sekali mengelilingi Matahari.'],
    history: [
      'Pertama kali terlihat oleh Pierre Méchain pada 1786. Johann Encke menghitung orbitnya pada 1819, sehingga komet ini dinamai menurut namanya.',
    ],
    facts: ['Debu dari Encke menjadi hujan meteor Taurid setiap Oktober sampai November.'],
    missions: [],
  },
  {
    id: 'churyumov',
    name: 'Komet 67P',
    nickname: '67P/Churyumov–Gerasimenko',
    type: 'komet',
    kind: 'Komet periode pendek',
    color: '#D8E6FF',
    a: 3.463,
    e: 0.641,
    i: 7.04,
    node: 50.14,
    peri: 12.78,
    perihelion: '2021-11-02',
    radiusKm: 2,
    cineRadius: 0.12,
    shape: [1.4, 0.8, 0.8],
    stats: [
      { label: 'Ukuran inti', value: '±4,1 × 3,3 km', note: 'berbentuk seperti bebek karet' },
      { label: 'Satu putaran orbit', value: '6,4 tahun' },
      { label: 'Titik terdekat ke Matahari', value: '1,24 SA' },
    ],
    description: [
      'Komet 67P adalah komet pertama yang pernah diorbit dan didarati wahana antariksa.',
      'Intinya terdiri dari dua bagian yang menempel, sehingga bentuknya mirip bebek karet.',
    ],
    history: ['Ditemukan pada 1969 oleh Klim Churyumov dan Svetlana Gerasimenko.'],
    facts: ['Rosetta mendeteksi oksigen, senyawa organik, dan bahan pembentuk protein di sekitar komet ini.'],
    missions: [
      { year: '2014–2016', name: 'Rosetta', text: 'Wahana ESA yang mengorbit 67P selama dua tahun.' },
      { year: '2014', name: 'Philae', text: 'Pendarat pertama di permukaan komet.' },
    ],
  },
  {
    id: 'ceres',
    name: 'Ceres',
    nickname: 'Planet katai di sabuk asteroid',
    type: 'asteroid',
    kind: 'Planet katai',
    color: '#9C958C',
    a: 2.767,
    e: 0.0785,
    i: 10.59,
    node: 80.3,
    peri: 73.6,
    perihelion: '2022-12-07',
    radiusKm: 469.7,
    cineRadius: 0.3,
    stats: [
      { label: 'Diameter', value: '±940 km' },
      { label: 'Jarak rata-rata', value: '2,77 SA', note: 'di sabuk asteroid' },
      { label: 'Satu putaran orbit', value: '4,6 tahun' },
      { label: 'Satu hari', value: '±9 jam' },
    ],
    description: [
      'Ceres adalah benda terbesar di sabuk asteroid dan satu-satunya planet katai di bagian dalam tata surya.',
      'Ceres menyimpan sekitar seperempat massa seluruh sabuk asteroid.',
    ],
    history: ['Ditemukan oleh Giuseppe Piazzi pada 1 Januari 1801 dan sempat dianggap planet.'],
    facts: ['Bintik terang di kawah Occator adalah endapan garam yang tertinggal dari air asin dari dalam Ceres.'],
    missions: [{ year: '2015–2018', name: 'Dawn', text: 'Mengorbit Ceres dan memetakannya.' }],
  },
  {
    id: 'vesta',
    name: 'Vesta',
    nickname: 'Asteroid terbesar kedua',
    type: 'asteroid',
    kind: 'Asteroid',
    color: '#A89F92',
    a: 2.362,
    e: 0.0887,
    i: 7.14,
    node: 103.8,
    peri: 151.2,
    perihelion: '2021-12-26',
    radiusKm: 262.7,
    cineRadius: 0.24,
    shape: [1.12, 0.86, 1.08],
    stats: [
      { label: 'Diameter rata-rata', value: '±525 km' },
      { label: 'Jarak rata-rata', value: '2,36 SA' },
      { label: 'Satu putaran orbit', value: '3,6 tahun' },
      { label: 'Satu hari', value: '±5 jam 20 menit' },
    ],
    description: ['Vesta adalah asteroid terbesar kedua dan paling terang. Ia punya kerak, mantel, dan inti seperti planet kecil.'],
    history: ['Ditemukan oleh Heinrich Olbers pada 1807.'],
    facts: [
      'Kawah Rheasilvia di kutub selatannya lebarnya sekitar 500 km, hampir selebar Vesta sendiri.',
      'Beberapa meteorit yang jatuh di Bumi berasal dari Vesta.',
    ],
    missions: [{ year: '2011–2012', name: 'Dawn', text: 'Mengorbit Vesta lebih dari setahun.' }],
  },
  {
    id: 'bennu',
    name: 'Bennu',
    nickname: 'Asteroid dekat Bumi',
    type: 'asteroid',
    kind: 'Asteroid dekat Bumi',
    color: '#5E5852',
    a: 1.126,
    e: 0.2037,
    i: 6.03,
    node: 2.06,
    peri: 66.22,
    perihelion: '2024-05-03',
    radiusKm: 0.245,
    cineRadius: 0.12,
    shape: [1.05, 0.95, 1],
    stats: [
      { label: 'Diameter', value: '±490 m' },
      { label: 'Jarak rata-rata', value: '1,13 SA', note: 'orbitnya memotong orbit Bumi' },
      { label: 'Satu putaran orbit', value: '±1,2 tahun' },
    ],
    description: [
      'Bennu adalah asteroid kecil dekat Bumi berbentuk seperti gasing, tersusun dari tumpukan batu yang longgar.',
      'Bukan bagian dari sabuk asteroid, orbitnya justru memotong orbit Bumi.',
    ],
    history: ['Ditemukan pada 1999 oleh program pengamatan LINEAR.'],
    facts: [
      'Sampel Bennu dibawa ke Bumi dan mendarat di Utah, Amerika Serikat, pada 24 September 2023.',
      'Peluang Bennu menabrak Bumi sangat kecil, kira-kira 1 banding 2.700 hingga akhir abad ke-22.',
    ],
    missions: [{ year: '2018–2021', name: 'OSIRIS-REx', text: 'Memetakan Bennu dan mengambil sampel permukaannya pada 2020.' }],
    why: ['Mempelajari asteroid dekat Bumi membantu kita bersiap kalau suatu saat ada yang mengarah ke Bumi.'],
  },
]

export const SMALL_MAP = Object.fromEntries(SMALL_BODIES.map((b) => [b.id, b])) as Record<string, SmallBody>
