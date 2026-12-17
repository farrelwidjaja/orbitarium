# Sumber aset dan lisensi

## Tekstur Bumi (`public/textures/earth/`)

| Berkas | Isi | Sumber asli | Lisensi |
| --- | --- | --- | --- |
| `day-1k/2k/4k.webp` | Permukaan Bumi siang hari | NASA Blue Marble (NASA Earth Observatory / Visible Earth) | Domain publik (citra NASA) |
| `night-1k/2k/4k.webp` | Lampu kota malam hari | NASA Earth at Night / Black Marble | Domain publik (citra NASA) |
| `water-1k/2k.webp` | Masker lautan (putih = air), untuk pantulan cahaya | Turunan citra NASA Blue Marble | Domain publik (citra NASA) |
| `topo-1k/2k.webp` | Peta ketinggian untuk relief | Turunan citra topografi NASA Blue Marble | Domain publik (citra NASA) |

Gambar diambil dari paket npm `three-globe@2.45.7` (lisensi MIT), folder `example/img`, lalu
diperkecil dan diubah ke WebP. Isi gambarnya adalah citra NASA yang berstatus domain publik.
Referensi: https://earthobservatory.nasa.gov/features/BlueMarble dan https://svs.gsfc.nasa.gov/3539

Berkas `clouds.png` dari paket yang sama sengaja **tidak** dipakai karena asal dan lisensinya tidak jelas.
Awan Bumi digambar secara prosedural.

## Tekstur prosedural

Permukaan Matahari, Merkurius, Venus, Mars, planet raksasa, Pluto, satelit, komet, dan asteroid
dibuat langsung di GPU dengan shader (noise simplex dari webgl-noise karya Ashima Arts dan
Stefan Gustavson, lisensi MIT). Tidak ada file gambar berhak cipta.

## Suara

Suara latar dibuat langsung oleh Web Audio API (osilator dan derau yang disaring).
Tidak ada file musik. Suara hanya berbunyi setelah pengguna menekan tombol Suara.

## Data

Angka planet dan satelit dari NASA Planetary Fact Sheet dan halaman NASA Science.
Elemen orbit komet dan asteroid dari JPL Small-Body Database (dibulatkan).
Posisi di aplikasi adalah simulasi edukatif: orbit planet dibuat melingkar dan ukuran serta
jarak memakai skala visual.
