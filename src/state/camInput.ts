/**
 * Perintah zoom dari tombol di layar (dan tombol + / − pada papan ketik).
 * Ditulis oleh UI, dibaca dan dihabiskan oleh CameraRig setiap frame.
 *
 * - pending: sisa langkah zoom yang belum dijalankan, dalam satuan log jarak.
 *   Positif berarti mendekat (memperbesar).
 * - hold: arah zoom terus-menerus saat tombol ditahan (1 mendekat, −1 menjauh, 0 diam).
 */
export const CAM_INPUT = { pending: 0, hold: 0 as -1 | 0 | 1 }

/** Satu klik mengubah jarak kamera sekitar 1,4 kali. */
export const ZOOM_STEP = Math.log(1.4)

export function zoomStep(dir: 1 | -1) {
  CAM_INPUT.pending += dir * ZOOM_STEP
}
