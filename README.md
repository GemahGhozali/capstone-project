# Capstone Project

**Capstone Project** adalah aplikasi web yang dirancang untuk membantu mengelola seluruh alur kerja Capstone Project di Prodi D3 Teknik Informatika. Dengan aplikasi ini, seluruh proses capstone, mulai dari pembuatan tim, pengajuan proposal (secara tim), pengajuan resume (secara individu), review dan masukan dosen, hingga pencatatan hasil bimbingan, dapat dilakukan secara terpadu dalam satu platform. Aplikasi ini juga dilengkapi fitur kuesioner untuk evaluasi, penilaian mahasiswa, serta fitur monitoring progress yang memungkinkan Kaprodi memantau perkembangan setiap mahasiswa dan tim.

---

## Fitur Utama

- **Manajemen Tim:** Mahasiswa dapat membuat tim, mengundang teman menjadi anggota, dan menetapkan kategori capstone (EPD atau SM) untuk setiap anggota. Tim terdiri dari minimal 2 dan maksimal 5 orang.
- **Pengajuan Proposal:** Ketua tim dapat mengajukan proposal lengkap dengan judul, mitra, dan file PDF. Proposal akan direview oleh Dosen Capstone Project dan diberi status (menunggu, disetujui, ditolak, atau membutuhkan revisi).
- **Pengajuan Resume:** Setiap anggota tim mengajukan resume individu dengan memilih satu Dosen Pembimbing. Setelah disetujui, mahasiswa dapat memulai bimbingan dengan dosen pembimbing yang ditetapkan.
- **Catatan Bimbingan:** Mahasiswa dapat mencatat hasil setiap kegiatan bimbingan beserta bukti pendukungnya. Dosen Pembimbing memverifikasi catatan bimbingan milik mahasiswa yang dibimbinya.
- **Kuesioner:** Mahasiswa mengisi kuesioner yang dibuat oleh Kaprodi. Kuesioner terdiri dari beberapa bagian dan pertanyaan. Hasil kuesioner dapat dilihat dalam bentuk rekap oleh Kaprodi.
- **Penilaian Mahasiswa:** Kaprodi memberikan nilai capstone untuk setiap mahasiswa. Nilai ditampilkan kepada mahasiswa setelah mereka menyelesaikan pengisian kuesioner.
- **Monitoring Progress:** Kaprodi dapat memantau perkembangan mahasiswa dari segi status tim, proposal, resume, dan bimbingan secara real-time.
- **Manajemen Data Master:** Kaprodi dapat mengelola data mahasiswa, dosen, kelas, program studi hingga kuesioner.
- **Autentikasi:** Setiap pengguna login menggunakan NIM/NIP dan password. Pengguna baru wajib mengganti email dan password saat login pertama kali untuk keamanan akun.

---

## Panduan Setup Aplikasi Secara Local

### 1. Requirements

Pastikan sistem anda sudah terinstall :

- GIT
- Node.js
- NPM
- PostgreSQL

### 2. Clone Repository

```bash
git clone https://github.com/GemahGhozali/capstone-project.git
```

Struktur folder aplikasi akan memiliki hierarki seperti ini :

```
capstone-project/
├── prisma/              # skema dan migrasi database
├── public/              # aset publik (gambar, dokumen)
├── src/
│   ├── app/             # halaman dan routing aplikasi
│   │   ├── (auth)/      # halaman autentikasi (login, lupa-password, reset-akun, reset-password)
│   │   ├── (dashboard)/ # dashboard per peran: mahasiswa, dosen-capstone-project, dosen-pembimbing, kaprodi
│   │   └── api/         # endpoint API aplikasi
│   ├── features/        # modul fitur per domain (12 fitur)
│   │   ├── auth, bimbingan, dosen, kelas, kuesioner, mahasiswa,
│   │   ├── monitoring, penilaian, prodi, proposal, resume, tim
│   ├── components/      # komponen antarmuka pengguna (data, layouts, providers, ui)
│   ├── hooks/           # custom React hooks
│   ├── libs/            # pustaka pendukung (prisma, session, bcrypt, nodemailer, dll)
│   ├── types/           # tipe TypeScript
│   ├── utils/           # utilitas fungsi pendukung
│   ├── generated/       # output Prisma Client
│   └── proxy.ts         # pengamanan akses halaman aplikasi
├── docs/                # dokumentasi aturan bisnis, ERD, stack, alur aplikasi, dan UAT
├── .env
├── package.json
├── next.config.ts
└── tsconfig.json
```

---

### 3. Setup Aplikasi

#### 3.1 Install Dependencies

```bash
npm install
```

#### 3.2 Setup Environment Variables

Buat file `.env` di root project, lalu sesuaikan isinya dengan contoh berikut :

```env
# Aplikasi
NODE_ENV=development
APP_URL=http://localhost:3000

# Database
DATABASE_URL="postgresql://[user]:[password]@[host]:[port]/[database_name]?schema=public"

# Email SMTP
EMAIL_SERVER_HOST=smtp.gmail.com
EMAIL_SERVER_PORT=465
EMAIL_SERVER_USER=your_email@gmail.com
EMAIL_SERVER_PASSWORD=your_app_password
EMAIL_FROM=your_email@gmail.com

# Sesi
SESSION_SECRET=your_session_secret
```

Untuk variabel `DATABASE_URL`, `SESSION_SECRET`, `EMAIL_SERVER_USER`, dan `EMAIL_SERVER_PASSWORD` bisa disesuaikan sesuai kebutuhan.

#### 3.3 Setup Database (Prisma)

Pastikan database PostgreSQL di komputer lokal sudah berjalan, lalu jalankan perintah berikut :

```bash
npx prisma migrate dev
npx prisma generate
```

#### 3.4 Jalankan Aplikasi

```bash
npm run dev
```

Aplikasi akan berjalan di :

```text
http://localhost:3000
```

Halaman login terletak di root (`/`).

---

## Tech Stack

| Komponen           | Pilihan                   |
| ------------------ | ------------------------- |
| Framework          | Next.js (App Router)      |
| Styling & UI       | Tailwind CSS, shadcn/ui   |
| Form Validation    | React Hook Form           |
| Schema Validation  | Zod                       |
| Data Mutation      | Next.js Server Action     |
| State Management   | Tanstack Query            |
| Database           | PostgreSQL                |
| ORM                | Prisma                    |
| Session Management | JWT (jose)                |
| Penyimpanan File   | Folder publik (`public/`) |
| Pengiriman Email   | Nodemailer + SMTP         |

---

## Flow Utama Capstone Project

Alur kerja utama dalam aplikasi ini adalah sebagai berikut :

### 1. Masuk dan Aktivasi Akun

Pengguna login menggunakan NIM/NIP dan password di halaman utama. Jika akun baru, pengguna wajib mengubah email dan password terlebih dahulu sebelum dapat mengakses halaman utama sesuai dengan perannya (Mahasiswa, Dosen, atau Kaprodi).

### 2. Manajemen Tim

Mahasiswa yang belum memiliki tim dapat membuat tim baru dan menjadi ketua. Ketua kemudian mengundang teman-teman untuk bergabung ke dalam tim. Setelah semua anggota menyetujui undangan, tim resmi terbentuk.

### 3. Pengajuan Proposal

Ketua tim mengajukan proposal lengkap dengan judul, mitra, dan file PDF. Proposal akan direview oleh Dosen Capstone Project. Jika disetujui, tim terkunci dan anggota dapat melanjutkan ke tahap resume. Jika ditolak atau membutuhkan revisi, ketua dapat mengajukan proposal kembali.

### 4. Pengajuan Resume

Setiap anggota tim mengajukan resume individu dengan memilih satu Dosen Pembimbing. Setelah resume disetujui oleh dosen pembimbing, mahasiswa mendapatkan dosen pembimbing tetap dan dapat mulai membuat catatan bimbingan.

### 5. Catatan Bimbingan

Mahasiswa mencatat hasil setiap kegiatan bimbingan beserta bukti pendukungnya. Dosen Pembimbing memverifikasi catatan bimbingan milik mahasiswa yang dibimbinya. Kaprodi dapat memantau semua catatan bimbingan secara umum.

### 6. Kuesioner

Kaprodi membuat dan menerbitkan kuesioner. Mahasiswa yang resume-nya sudah disetujui dapat mengisi kuesioner yang sedang aktif. Setelah diselesaikan, jawaban kuesioner dikunci dan dapat dilihat rekapnya oleh Kaprodi.

### 7. Penilaian dan Monitoring

Kaprodi memberikan nilai capstone kepada mahasiswa dan memantau progres perkembangan setiap mahasiswa dari segi tim, proposal, resume, dan bimbingan.
