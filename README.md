# Orbitarium

Simulasi tata surya 3D interaktif dalam bahasa Indonesia. Matahari, delapan planet, Pluto (planet katai), sabuk asteroid, dan bulan-bulan utama, lengkap dengan Tur Sinematik, panel penjelasan, dan perbandingan planet.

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
    types.ts  bentuk data
    bodies.ts isi data: deskripsi, statistik, sejarah, fakta, misi
  state/
    sim.ts    jam simulasi, posisi orbit, skala sinematik/realistis
    store.ts  status aplikasi (zustand): fokus, tur, waktu, pengaturan
  three/      adegan 3D (React Three Fiber)
    Scene.tsx        kanvas, cahaya, efek bloom, kualitas adaptif
    CameraRig.tsx    kamera: terbang melengkung, mengikuti planet
    Planet.tsx, Sun.tsx, Rings.tsx, Environment.tsx
    glsl.ts          shader permukaan prosedural (tanpa file tekstur)
  ui/         antarmuka: bilah atas, daftar planet, waktu, tur, panel, jendela
public/       favicon, gambar Open Graph, halaman 404
```

## Mengubah data planet

Semua isi ada di `src/data/bodies.ts`. Setiap benda punya:

- `description`, `history`, `facts`, `missions`, `tourFact` untuk teks.
- `stats` untuk kartu data di panel dan `compare` untuk tabel Bandingkan Planet.
- `radiusKm`, `distanceAU`, `periodDays`, `rotationHours`, `tiltDeg`, `inclinationDeg` untuk simulasi.
- `cine.radius` dan `cine.orbit` untuk skala sinematik (ukuran yang dipadatkan agar enak dilihat).

TypeScript akan memberi tahu kalau ada kolom yang terlewat.

## Catatan

- Permukaan planet digambar dengan shader prosedural (noise), jadi tidak ada tekstur berhak cipta.
- Posisi planet memakai orbit lingkaran dari bujur rata-rata J2000 dan periode orbit asli. Ini perkiraan untuk visualisasi, bukan efemeris presisi.
- Jumlah bulan planet raksasa terus bertambah seiring penemuan baru; angka di data mencantumkan tahun sumbernya.
