---
name: instruksi-menulis-function
description: Aturan dokumentasi singkat yang wajib ditulis setiap kali membuat sebuah function. Gunakan setiap kali diminta menulis, membuat, atau menambahkan function/fungsi di bahasa pemrograman apa pun.
---

# Instruksi untuk Menulis Sebuah Function

Setiap kali membuat function, **selalu tambahkan dokumentasi singkat tepat di atas function tersebut** (docblock/docstring sesuai bahasa yang dipakai).

## Isi Dokumentasi

Dokumentasi wajib memuat empat bagian:

1. **Deskripsi**: satu atau dua kalimat tentang apa yang dilakukan function.
2. **Input**: setiap parameter beserta tipe, arti, dan nilai default (jika ada).
3. **Output**: tipe dan arti nilai yang dikembalikan.
4. **Contoh**: satu contoh pemanggilan beserta hasilnya.

## Aturan

- Tulis singkat, padat, dan to the point. Jangan menjelaskan hal yang sudah jelas dari nama function.
- Gunakan bahasa Indonesia, kecuali proyek memakai bahasa lain.
- Contoh harus akurat: hasilnya benar sesuai kode.
- Sesuaikan format dengan bahasa (JSDoc untuk JavaScript/TypeScript, docstring untuk Python, dst.), tetapi keempat bagian di atas tetap ada.
- Terapkan juga pada function kecil dan helper, bukan hanya function utama.

## Contoh (JavaScript / JSDoc)

```js
/**
 * Menghitung counter interval waktu (time-step) berdasarkan `STEP_SECONDS`.
 *
 * @param {number} [unixTimeSec] - Timestamp Unix dalam detik (bukan milidetik). Default: waktu sekarang.
 * @returns {number} Nilai integer counter step.
 * @example
 * getStep(1700000000); // -> 56666666 (jika STEP_SECONDS = 30)
 */
export function getStep(unixTimeSec = Math.floor(Date.now() / 1000)) {
  return Math.floor(unixTimeSec / STEP_SECONDS);
}
```