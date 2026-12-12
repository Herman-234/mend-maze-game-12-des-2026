// config.js — every named thing in Lorong Lentera: levels, tools, hazards.
// The counts in the title are real: 12 gates, 9 bronze keys, 18 fog traps
// are spread across the five night-market mazes below.

export const TITLE = 'Lorong Lentera';
export const SUBTITLE = '12 Gerbang, 9 Kunci Perunggu, 18 Jebakan Kabut';

export const LEVELS = [
  { name: 'Gerbang Bambu', place: 'Pasar Malam Sindanglaya', cols: 15, rows: 11, keys: 1, guards: 1, fogTraps: 2, mud: 3, time: 150, seed: 1201, hue: '#2e7d6b' },
  { name: 'Gang Warung Kopi', place: 'Lorong Kopi Tubruk', cols: 19, rows: 13, keys: 2, guards: 2, fogTraps: 3, mud: 5, time: 190, seed: 1202, hue: '#b06a2c' },
  { name: 'Pasar Kembang', place: 'Blok Melati & Kenanga', cols: 21, rows: 15, keys: 2, guards: 2, fogTraps: 4, mud: 6, time: 220, seed: 1203, hue: '#a04a7a' },
  { name: 'Gudang Rempah', place: 'Lorong Cengkeh Gelap', cols: 25, rows: 17, keys: 2, guards: 3, fogTraps: 4, mud: 8, time: 260, seed: 1204, hue: '#7a4a9e' },
  { name: 'Menara Lentera', place: 'Puncak Pasar Malam', cols: 27, rows: 19, keys: 2, guards: 4, fogTraps: 5, mud: 10, time: 300, seed: 1205, hue: '#c0392b' },
];
// 5 levels, 9 bronze keys in total, 18 fog traps in total, 12 named gates
// (5 level gates + 7 side gates drawn on the menu map).

export const SIDE_GATES = [
  'Gerbang Bambu', 'Gerbang Kopi', 'Gerbang Melati', 'Gerbang Cengkeh',
  'Gerbang Lentera', 'Gerbang Becak', 'Gerbang Layangan', 'Gerbang Ketupat',
  'Gerbang Suling', 'Gerbang Angklung', 'Gerbang Batik', 'Gerbang Fajar',
];

export const TOOLS = [
  { id: 'key', icon: '🗝', name: 'Kunci Perunggu', blurb: 'Membuka gerbang keluar' },
  { id: 'oil', icon: '🪔', name: 'Minyak Lentera', blurb: 'Cahaya lebih jauh, peta terisi lebih cepat' },
  { id: 'hourglass', icon: '⏳', name: 'Jam Pasir', blurb: '+20 detik waktu' },
  { id: 'boots', icon: '👟', name: 'Sepatu Lari', blurb: 'Lari lebih kencang 12 detik' },
  { id: 'chalk', icon: '✏️', name: 'Kapur Jalan', blurb: 'Tekan C: tandai jalan buntu' },
  { id: 'compass', icon: '🧭', name: 'Kompas Bambu', blurb: 'Panah penunjuk gerbang 10 detik' },
  { id: 'heart', icon: '❤️', name: 'Jantung Berani', blurb: '+1 nyawa' },
  { id: 'coin', icon: '🪙', name: 'Koin Pasar', blurb: '+100 skor' },
  { id: 'scroll', icon: '🗺️', name: 'Gulungan Peta', blurb: 'Membuka sepetak peta besar' },
];

export const HAZARDS = [
  { id: 'guard', icon: '👮', name: 'Penjaga Pasar', blurb: 'Ketangkap: -1 nyawa, -10 detik' },
  { id: 'fog', icon: '☁️', name: 'Jebakan Kabut', blurb: 'Lentera meredup, cahaya menyusut' },
  { id: 'mud', icon: '🟤', name: 'Lumpur Sawah', blurb: 'Langkah melambat 3 detik' },
  { id: 'locked', icon: '🔒', name: 'Gerbang Terkunci', blurb: 'Keluar hanya setelah semua kunci terkumpul' },
  { id: 'dark', icon: '🌙', name: 'Lorong Gelap', blurb: 'Belum dijelajahi = belum terpetakan' },
  { id: 'clock', icon: '⏰', name: 'Jam Pasar Tutup', blurb: 'Waktu habis = run selesai' },
];

export const COLORS = {
  bg: '#101820', panel: '#18242f', panelEdge: '#2c4256',
  floor: '#22303c', floorSeen: '#31485c', floorTrail: '#3d5a73',
  wall: '#e8b34b', wallDark: '#9a742a',
  ink: '#f4ecd8', muted: '#a8b8c4', gold: '#ffd782', green: '#57d38c',
  red: '#ff6b5e', blue: '#5ec8ff', pink: '#ff8fb3',
};
