# TOEIC 500 Studio (20 Câu Chuyện · Paraphrase Chuẩn Đề Mới)

Ứng dụng web luyện **509 từ vựng TOEIC** (trích xuất từ 20 câu chuyện gốc), tích hợp:
- **IPA US & UK** + **1.359 file Audio Neural MP3 (US/UK/AU)** tạo sẵn bằng `edge-tts`.
- **1.198 từ đồng nghĩa / Paraphrase TOEIC mới nhất** kèm từ loại, IPA và mẹo ra đề.
- **Word Family (Part 5)**, **Collocations**, và **câu ví dụ công sở chuẩn TOEIC**.
- **5 module học tập:** Tổng quan & Bảng thi đua nhóm, 20 Câu chuyện tương tác, Smart Flashcard (SRS SM-2), Phòng luyện đề TOEIC (Paraphrase / Listening / Part 5), Từ điển & Sổ từ hay sai.
- **Chế độ Dual-Mode:** Chạy ngay **Local Mode** (lưu `localStorage`, không cần cấu hình) hoặc bật **Cloud Group Mode** (Supabase + Cloudflare R2 + Vercel, 0đ/tháng cho nhóm ~10 người).

---

## 1. Chạy thử ngay trên máy (Local Mode)

```powershell
cd e:\Hoctuvung\web
bun run dev
```

Mở trình duyệt tại `http://localhost:3000`. Toàn bộ 20 câu chuyện, 509 từ vựng và 1.359 file MP3 đã sẵn sàng.

---

## 2. Kích hoạt Tài khoản & Đồng bộ nhóm (~10 người, 0đ/tháng)

### Bước A: Thiết lập Supabase (Database + Auth)
1. Tạo 1 project miễn phí tại [supabase.com](https://supabase.com).
2. Vào **SQL Editor** → chạy toàn bộ nội dung file `supabase/schema.sql`.
3. Tiếp tục chạy file `supabase/seed.sql` để nạp 20 câu chuyện, 509 từ vựng và 1.198 từ đồng nghĩa.
4. *(Khuyên dùng cho nhóm nội bộ)* Vào **Authentication → Providers → Email** (hoặc bật chế độ Invite-Only để quản lý ~10 thành viên).
5. Copy **Project URL** và **anon public key** vào `web/.env.local` (xem mẫu `web/.env.local.example`).

### Bước B: Lưu trữ Audio trên Cloudflare R2 (Khuyên dùng khi deploy)
1. Tạo bucket R2 miễn phí trên [Cloudflare](https://dash.cloudflare.com) và bật **Public Development URL** (10 GB miễn phí, 0đ băng thông).
2. Upload toàn bộ thư mục `web/public/audio` (`words/` và `examples/`) lên bucket.
3. Điền URL bucket vào biến `NEXT_PUBLIC_AUDIO_BASE_URL` trong `.env.local` / Vercel Environment Variables.

### Bước C: Deploy miễn phí lên Vercel
1. Đẩy thư mục `web/` lên GitHub (nếu đã upload audio lên R2 thì có thể thêm `public/audio` vào `.gitignore` để repo siêu nhẹ).
2. Import repo trên [vercel.com](https://vercel.com), thêm 3 biến môi trường ở trên → bấm **Deploy**.
