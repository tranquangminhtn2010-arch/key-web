# Web quản lý key (Vercel + Supabase)
1. Supabase > SQL Editor: dán supabase.sql, bấm Run.
2. GitHub: tạo repo Private, tải toàn bộ file này lên (giữ nguyên thư mục api, lib, public).
3. Vercel: Add New > Project > Import repo. Framework: Other. Thêm 3 biến môi trường:
   SUPABASE_URL, SUPABASE_SERVICE_KEY (khóa secret/service_role), ADMIN_PASSWORD
4. Deploy, mở tenban.vercel.app, đăng nhập, tạo thử 1 key.
App gọi: POST /api/check  {"key":"...","device":"..."}
