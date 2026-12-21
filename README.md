# Orbitarium

Simulasi tata surya 3D interaktif dalam bahasa Indonesia. Matahari, delapan planet, Pluto (planet katai), 19 satelit yang bisa diklik, komet Halley, Encke, dan 67P dengan ekor debu dan ekor ion, asteroid Ceres, Vesta, dan Bennu, sabuk asteroid, hujan meteor, dan suara latar prosedural. Lengkap dengan Tur Sinematik, panel penjelasan, pencarian yang memaafkan salah ketik, dan perbandingan ukuran.

Coba langsung: https://orbitarium-psi.vercel.app/

## Teknologi

- Vite, React 19, TypeScript
- three.js lewat React Three Fiber, drei, dan postprocessing (bloom)
- Shader GLSL prosedural untuk permukaan planet
- GSAP untuk gerak kamera, zustand untuk keadaan aplikasi
- Web Audio API untuk suara latar
- Deploy di Vercel

## Menjalankan di komputer sendiri

Butuh Node.js 20 atau lebih baru.

```bash
npm install
npm run dev       # server pengembangan di http://localhost:5173
npm run build     # hasil produksi di folder dist/
npm run preview   # mencoba hasil build
npm run lint      # pemeriksaan kode
```

## Deploy ke Vercel

1. Simpan proyek ini di repositori GitHub.
2. Di Vercel, pilih **Add New → Project**, lalu impor repositori itu.
3. Vercel mengenali Vite secara otomatis: build command `npm run build`, output `dist`.
4. Tidak ada variabel lingkungan atau kunci rahasia yang dibutuhkan.

Setiap push ke cabang utama akan memicu deploy baru.

## Struktur

```
src/
  data/       data semua benda langit (satu sumber data, bertipe)
    types.ts   bentuk data
    bodies.ts  Matahari, planet, Pluto: deskripsi, statistik, sejarah, fakta, misi
    moons.ts   19 satelit: ukuran, jarak, periode, penemu, komposisi
    small.ts   komet dan asteroid dengan elemen orbit Kepler
    targets.ts gabungan semua benda untuk panel, pencarian, dan label
  state/
    sim.ts    jam simulasi, posisi orbit, skala sinematik/realistis
    store.ts  status aplikasi (zustand): fokus, tur, waktu, pengaturan
  three/      adegan 3D (React Three Fiber)
    Scene.tsx        kanvas, cahaya, efek bloom, kualitas adaptif
    CameraRig.tsx    kamera: terbang melengkung, mengikuti planet
    Planet.tsx, Sun.tsx, Rings.tsx, Environment.tsx
    Minor.tsx        satelit, komet (ekor debu dan ion), asteroid
    LabelDriver.tsx  label yang tertutup benda di depannya dan tidak saling tumpang
    glsl.ts          shader permukaan prosedural, kawah, pita awan, kepadatan cincin
  lib/audio.ts  suara latar Web Audio (tanpa file musik, tidak berbunyi sendiri)
  ui/         antarmuka: bilah atas, daftar benda, waktu, tur, panel, jendela, hujan meteor
public/       favicon, gambar Open Graph, halaman 404, tekstur Bumi (lihat ASSETS.md)
```

## Mengubah data planet

Semua isi ada di `src/data/bodies.ts`. Setiap benda punya:

- `description`, `history`, `facts`, `missions`, `tourFact` untuk teks.
- `stats` untuk kartu data di panel dan `compare` untuk tabel Bandingkan Planet.
- `radiusKm`, `distanceAU`, `periodDays`, `rotationHours`, `tiltDeg`, `inclinationDeg` untuk simulasi.
- `cine.radius` dan `cine.orbit` untuk skala sinematik (ukuran yang dipadatkan agar enak dilihat).

TypeScript akan memberi tahu kalau ada kolom yang terlewat.

## Catatan

- Bumi memakai citra NASA Blue Marble dan Earth at Night (domain publik). Benda lain digambar dengan shader prosedural. Rincian sumber dan lisensi ada di `ASSETS.md`.
- Posisi planet memakai orbit lingkaran dari bujur rata-rata J2000 dan periode orbit asli. Komet dan asteroid memakai orbit elips Kepler. Ini perkiraan untuk visualisasi, bukan efemeris presisi.
- Kualitas otomatis turun saat FPS rendah dan naik lagi saat lancar. Ultra hanya bisa dipilih manual.
- Jumlah bulan planet raksasa terus bertambah seiring penemuan baru; angka di data mencantumkan tahun sumbernya.
