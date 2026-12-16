# BeSauce VocabQuest — Gamified Vietnamese–English Vocabulary Arcade

Ứng dụng học từ vựng Tiếng Anh–Tiếng Việt theo phong cách **Tactile EdTech Arcade** tích hợp **11 Mini-Games**, đồ họa **SVG tùy chỉnh**, hệ thống **SRS**, **Rương Gacha**, **Đấu trường 1v1 4 Hệ Phái**, và đăng nhập đa tài khoản độc lập.

A highly interactive, gamified Vietnamese–English vocabulary web application featuring **11 mini-games**, custom animated **SVG game art**, Spaced Repetition (**SRS**), a **Gacha Treasure Vault**, a **4-Trait 1v1 PvP Arena**, and seamless per-user authentication.

---

## Tính năng nổi bật / Key Features

- **Đăng nhập & Đăng ký thống nhất (Unified Auth):** Lưu tách biệt từng tài khoản học viên (`vocab_users_db`, `vocab_data_<username>`, `vocab_current_session`) ngay trên trình duyệt mà không cần cấu hình server, đồng thời tự động đồng bộ Cloud khi có biến môi trường Firebase/Supabase trong `.env`.
- **Quản lý từ vựng thông minh:** Thư mục, Bộ từ, thêm từ nhanh, **Smart Bulk Import** (dán từ Excel/Word/Quizlet với bảng xem trước trực tiếp), gắn sao từ khó (`★`), và **SRS 3 cấp độ** (*Mới học / Đang nhớ / Đã thuộc*).
- **Multi-Set Study Scope + Tùy chỉnh Thời lượng:** Gộp nhiều bộ từ cùng lúc, lọc từ gắn sao/chưa thuộc, chọn thời gian (`1p / 3p / 5p / Vô tận`) và độ khó (`Dễ / Trung bình / Khó`).
- **11 Mini-Games + Gacha Vault:**
  - *Classic & Review:* Flashcard 3D, Match (bấm giờ mili-giây), Multiple Choice, Tinder Swipe.
  - *Listening & Spelling:* Spelling / Dictation (tối ưu giọng US/UK trên Safari & Mobile), Crossword tự sinh lưới giao nhau.
  - *Action, Arcade & RPG (100% Custom SVG Art):* Word Rain (đếm ngược 5s + 5 làn chống đè chữ), Zombie Defense (Tháp pháo xoay + Laser 5x + Bom 10x), Boss Battle RPG (mở khóa Skin), Endless Runner (Parallax SVG).
  - *Multiplayer:* 1v1 Arena với 4 Hệ Phái chiến thuật (*Saboteur*, *Guardian*, *Speedster*, *Illusionist*).
- **Tối ưu Mobile & iPad:** Thanh điều hướng đáy trên Mobile (`< 768px`), thanh cạnh thu gọn trên iPad (`768px–1024px`), hỗ trợ bàn phím ảo (`100dvh`) và sao lưu/khôi phục `.json`.

---

## 1. Chạy ứng dụng trên máy cá nhân / Run Locally

Yêu cầu / Prerequisites: **Node.js 18+** (khuyên dùng Node 20).

```bash
# Cài đặt thư viện / Install dependencies
npm install

# Khởi chạy môi trường phát triển / Start dev server
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`.

Để kiểm tra bản build production / Build for production:

```bash
npm run build
npm run preview
```

---

## 2. Đẩy mã nguồn lên GitHub / Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: BeSauce VocabQuest"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```

---

## 3. Triển khai miễn phí chỉ với 1 cú nhấp / 1-Click Deployment

Dự án đã được cấu hình sẵn `base: './'`, `vercel.json`, `public/_redirects`, và `.github/workflows/deploy.yml` để hoạt động ngay mà không gặp lỗi `404` khi tải lại trang.

### Cách A: Vercel (Khuyên dùng / Recommended)
1. Truy cập [vercel.com/new](https://vercel.com/new) và chọn **Import Git Repository**.
2. Chọn kho GitHub chứa dự án này.
3. Giữ nguyên cài đặt mặc định (**Framework:** `Vite`, **Build Command:** `npm run build`, **Output Directory:** `dist`) và nhấn **Deploy**.

### Cách B: GitHub Pages (Tự động qua GitHub Actions)
1. Đẩy mã nguồn lên nhánh `main` của kho GitHub.
2. Vào **Settings → Pages → Build and deployment → Source** và chọn **GitHub Actions**.
3. Workflow `.github/workflows/deploy.yml` sẽ tự động build và xuất bản trang web tại `https://<your-username>.github.io/<your-repo-name>/`.

### Cách C: Netlify
1. Truy cập [app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project**.
2. Chọn repository GitHub (`Build command: npm run build`, `Publish directory: dist`) và nhấn **Deploy site**.

---

## 4. Đồng bộ Cloud tùy chọn / Optional Cloud Sync (`.env`)

Mặc định ứng dụng hoạt động hoàn toàn offline với dữ liệu tách biệt theo từng tài khoản. Nếu muốn tự động đồng bộ dữ liệu lên Cloud, hãy sao chép `.env.example` thành `.env` (hoặc thêm vào Environment Variables trên Vercel/Netlify):

```env
# Firebase Realtime Database
VITE_FIREBASE_DATABASE_URL=https://your-project-default-rtdb.firebaseio.com
VITE_FIREBASE_API_KEY=your-firebase-key

# Hoặc Supabase / Or Supabase
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```
