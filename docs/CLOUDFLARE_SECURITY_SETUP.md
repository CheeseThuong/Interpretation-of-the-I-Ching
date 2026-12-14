# HƯỚNG DẪN CẤU HÌNH BẢO MẬT CLOUDFLARE (FREE TIER 0 ĐỒNG)
## CHU DỊCH THƯ VIỆN × VERCEL — CHỐNG DDOS, CHỐNG BOT & CHỐNG LỘ THÔNG TIN

Tài liệu này hướng dẫn cấu hình thực chiến toàn bộ 5 lớp bảo vệ trên **Cloudflare Free Tier** kết hợp với kiến trúc đã được gia cố sẵn trong mã nguồn (`vercel.json`, `api/_lib/securityGuard.ts`, `TurnstileWidget.tsx`).

---

## 0. Kiến Trúc Bảo Vệ Đã Tích Hợp Sẵn Trong Mã Nguồn

Trước khi bật các luật trên Cloudflare Dashboard, ứng dụng đã kích hoạt sẵn:
- **Nhận diện IP thật sau Cloudflare Proxy:** Ưu tiên tuyệt đối `CF-Connecting-IP` (chống khóa nhầm toàn bộ proxy IP), hỗ trợ khóa tùy chọn `X-Cloudflare-Proxy-Secret` để chặn kẻ tấn công đánh thẳng vào Origin.
- **Sliding-Window Rate Limiter tầng ứng dụng:**
  - API đọc/tra cứu chung: **60 req / phút / IP**.
  - API ghi dữ liệu (`/api/admin/records` POST): **15 req / phút / IP**.
  - Đăng nhập quản trị (`/api/admin/auth` POST): **Khóa IP 15 phút sau 5 lần nhập sai liên tiếp** (`429 Too Many Requests` + `Retry-After`).
  - Tự động nâng cấp sang đếm phân tán nếu gắn `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`.
- **Anti-Payload & CSRF & Bad-Bot Guard:** Giới hạn body `32 KB` (`413 Payload Too Large`), kiểm tra `Origin`/`Referer`, bẫy Honeypot ẩn, chặn scanner UA (`sqlmap`, `nikto`, `nuclei`, `masscan`...), lọc Prototype Pollution & XSS.
- **Mã hóa PII tại tầng lưu trữ:** Dữ liệu nhạy cảm (`fullName`, `checkedPhone`, `checkedPlate`, `notes`) được mã hóa **AES-256-GCM** ở phía server trước khi lưu Cloud.
- **Cấm Cache dữ liệu riêng tư:** Toàn bộ `/api/*` gắn đủ `Cache-Control: no-store, no-cache, must-revalidate, proxy-revalidate, private`, `CDN-Cache-Control: no-store`, `Cloudflare-CDN-Cache-Control: no-store`.

---

## 1. Ẩn IP Gốc & Proxy DNS (Orange Cloud) Kết Hợp Vercel Đúng Chuẩn

Mục tiêu: Giấu địa chỉ máy chủ đích, điều hướng 100% lưu lượng đi qua mạng biên chống DDoS của Cloudflare mà **không gây lỗi vòng lặp SSL (`ERR_TOO_MANY_REDIRECTS`)** với Vercel.

1. Đăng ký tài khoản Cloudflare miễn phí tại [dash.cloudflare.com](https://dash.cloudflare.com), thêm tên miền của bạn (ví dụ `chudichthuvien.vn`) và đổi 2 bản ghi Nameserver tại nhà đăng ký tên miền sang Nameserver Cloudflare cấp.
2. Trên **Vercel Dashboard → Project → Settings → Domains**: thêm tên miền của bạn (`chudichthuvien.vn` và `www.chudichthuvien.vn`).
3. Trên **Cloudflare Dashboard → DNS → Records**, tạo bản ghi trỏ về Vercel:
   - Root domain (`@`): Type `A` → Value `76.76.21.21` (hoặc IP/CNAME Vercel hiển thị trong bước 2) → bật **Proxy status: Proxied (Đám mây cam — Orange Cloud)**.
   - Subdomain (`www`): Type `CNAME` → Target `cname.vercel-dns.com` → bật **Proxied (Đám mây cam)**.
4. **Lưu ý gia hạn chứng chỉ SSL Vercel (quan trọng):**
   - Trong lúc Vercel xác minh tên miền lần đầu, nếu thấy trạng thái chờ chứng chỉ, chuyển tạm sang *DNS Only* 2 phút cho Vercel cấp xong chứng chỉ Let's Encrypt rồi bật lại **Proxied (Orange Cloud)** ngay sau đó.
   - Hoặc tạo Page Rule / Cache Rule bỏ qua `/.well-known/acme-challenge/*` để Vercel tự động gia hạn chứng chỉ định kỳ ngay cả khi bật Orange Cloud.
5. **(Tùy chọn khóa chặt Origin Lock):** Vào **Rules → Transform Rules → Modify Request Header**, thêm header tĩnh `X-Cloudflare-Proxy-Secret: <chuỗi-ngẫu-nhiên-32-ký-tự>` và khai báo cùng giá trị đó vào biến `CLOUDFLARE_PROXY_SECRET` trên Vercel. Mọi request cố tình đánh trực tiếp vào URL `*.vercel.app` mà không đi qua Cloudflare sẽ bị trả `403 Forbidden`.

---

## 2. Mã Hóa Đường Truyền (SSL/TLS & HSTS)

Mục tiêu: Ngăn chặn nghe lén (MITM), hạ cấp giao thức và vòng lặp chuyển hướng.

Vào **Cloudflare Dashboard → SSL/TLS**:
1. **Overview:** Chọn chế độ **`Full (Strict)`** (tuyệt đối KHÔNG dùng `Flexible`, vì `Flexible` gây vòng lặp 308 với Vercel và không mã hóa chặng Cloudflare → Vercel).
2. **Edge Certificates:**
   - Bật **Always Use HTTPS** → `ON`.
   - Bật **Automatic HTTPS Rewrites** → `ON`.
   - **Minimum TLS Version:** Chọn **`TLS 1.2`** (hoặc `TLS 1.3`).
   - Bật **TLS 1.3** → `ON`.
   - Bật **HTTP Strict Transport Security (HSTS)** (đã có header `max-age=63072000; includeSubDomains; preload` trong `vercel.json`): bật `Enable HSTS`, `Max Age = 12 months`, `Apply to subdomains`, `No-Sniff Header`.

---

## 3. Chống DDoS, Bot Tự Động & WAF Rules (Miễn Phí Trên Free Tier)

### 3.1. Bật Bot Fight Mode
- Vào **Security → Bots** → Bật **Bot Fight Mode = ON** (tự động thách thức các bot xấu tầng mạng mà không tính phí).

### 3.2. Tạo WAF Custom Rules (Free Tier được 5 luật miễn phí)
Vào **Security → WAF → Custom rules → Create rule**:

1. **Luật 1 — Chặn quét đường dẫn nhạy cảm & file ẩn (`Block-Scanner-Paths`):**
   - Expression:
     ```text
     (http.request.uri.path contains "/.env") or
     (http.request.uri.path contains "/.git") or
     (http.request.uri.path contains "wp-login") or
     (http.request.uri.path contains "wp-admin") or
     (http.request.uri.path contains "phpinfo") or
     (http.request.uri.path contains "xmlrpc.php")
     ```
   - Action: **`Block`**.

2. **Luật 2 — Thách thức lưu lượng nghi ngờ đánh vào API (`Challenge-Suspicious-API`):**
   - Expression:
     ```text
     (http.request.uri.path starts_with "/api/") and
     (cf.threat_score gt 10 or http.user_agent eq "")
     ```
   - Action: **`Managed Challenge`**.

3. **Luật 3 — Bảo vệ cổng đăng nhập quản trị (`Protect-Admin-Auth`):**
   - Expression:
     ```text
     (http.request.uri.path eq "/api/admin/auth") and (http.request.method eq "POST")
     ```
   - Action: **`Managed Challenge`** (nếu muốn tăng tối đa bảo mật ngoài Turnstile).

### 3.3. Tạo WAF Rate Limiting Rule (Free Tier được 1 luật miễn phí)
Vào **Security → WAF → Rate limiting rules → Create rule**:
- **Rule name:** `Limit-API-Flood`
- **If incoming requests match:** `URI Path` → `starts with` → `/api/`
- **When rate exceeds:** `60 requests` per `10 seconds` (IP address)
- **Then take action:** `Block` for `10 seconds` (hoặc `Managed Challenge`).

### 3.4. Chế Độ Khẩn Cấp Khi Bị Tấn Công DDoS Quy Mô Lớn
- Vào **Overview** (hoặc **Security → Settings**) → Bật **`Under Attack Mode`**.
- Cloudflare sẽ hiển thị màn hình xác minh trình duyệt JS/Turnstile toàn cục trong 5 giây trước khi cho lưu lượng đi vào Vercel. Khi đợt tấn công chấm dứt, tắt về mức `Medium`.

---

## 4. Quy Tắc Chống Lộ Thông Tin Trên Edge Cache (CỰC KỲ QUAN TRỌNG)

> **Cảnh báo bảo mật:** Nếu cấu hình "Cache Everything" sai cách, CDN có thể lưu bản sao response của người dùng A rồi trả cho người dùng B. Mặc dù `vercel.json` và `api/_lib/securityGuard.ts` đã gửi sẵn `Cloudflare-CDN-Cache-Control: no-store`, bạn **BẮT BUỘC** vẫn phải thiết lập Cache Rule trên Cloudflare để bảo vệ 2 lớp.

Vào **Caching → Cache Rules → Create rule**:
1. **Rule name:** `Bypass-All-API-And-Admin`
2. **When incoming requests match:** Custom filter expression:
   ```text
   (http.request.uri.path starts_with "/api/") or
   (http.request.uri.path starts_with "/admin")
   ```
3. **Cache eligibility:** Chọn **`Bypass cache`**.
4. Nhấn **Deploy** và đặt luật này ở vị trí **ưu tiên số 1** (trên cùng).
5. Không bao giờ bật `Edge Cache TTL` cho đường dẫn `/api/*`. Chỉ để Cloudflare cache mặc định các tài nguyên tĩnh thuần túy (`/assets/*`, `/images/*`, `/icons/*`, `/knowledge-packs/*`).

---

## 5. Kích Hoạt Cloudflare Turnstile & Cloudflare Access (Zero Trust Free)

### 5.1. Bật Cloudflare Turnstile (Miễn phí không giới hạn — Không gây khó chịu như CAPTCHA)
1. Vào **Cloudflare Dashboard → Turnstile → Add widget**.
2. Nhập tên widget (`Chu Dich Thu Vien`), thêm tên miền web (và `localhost` nếu muốn test cục bộ), chọn Widget Mode: **`Managed`** (tự động ẩn với người dùng thật).
3. Copy 2 khóa vừa tạo và dán vào **Vercel Project → Settings → Environment Variables**:
   - `VITE_TURNSTILE_SITE_KEY` = *(Site Key công khai)*
   - `TURNSTILE_SECRET_KEY` = *(Secret Key — chỉ lưu phía server, tuyệt đối KHÔNG gắn tiền tố `VITE_`)*
4. Nhấn **Redeploy** trên Vercel. Giao diện đăng nhập quản trị (`HiddenAdminModal.tsx`) và API `api/admin/auth.ts` sẽ tự động kích hoạt xác minh Turnstile hai đầu.

### 5.2. (Tùy chọn nâng cao) Khóa Thêm Lớp OTP Email Bằng Cloudflare Zero Trust Access (Free ≤ 50 người dùng)
1. Vào **Zero Trust → Access → Applications → Add an application → Self-hosted**.
2. Đặt đường dẫn bảo vệ: `your-domain.com/api/admin/*`.
3. Tạo Policy `Allow`: chọn **Emails** = địa chỉ email cá nhân của chủ web (xác thực qua mã OTP gửi về email trước khi request kịp chạm tới `/api/admin/*`).
4. Lưu ý: Nếu bật Access cho toàn bộ `/api/admin/*`, hãy chừa ngoại lệ `POST /api/admin/records` nếu bạn muốn ghi nhận thống kê công khai, hoặc chỉ áp dụng Zero Trust Access riêng cho `/api/admin/auth`.

---

## 6. Checklist Biến Môi Trường Bảo Mật Cần Cài Trên Vercel

| Tên Biến (Vercel Environment Variables) | Phạm Vi | Mục Đích |
|---|---|---|
| `ADMIN_USERNAME` | Server-only | Tên đăng nhập cổng quản trị ẩn (mặc định `admin`) |
| `ADMIN_PASSWORD` | Server-only | Mật khẩu mạnh (hỗ trợ plaintext hoặc `sha256:<hex>`) |
| `ADMIN_SESSION_SECRET` | Server-only | Chuỗi bí mật ≥ 32 ký tự ký cookie HMAC-SHA256 & mã hóa PII AES-256-GCM |
| `VITE_TURNSTILE_SITE_KEY` | Public | Site Key công khai của Cloudflare Turnstile |
| `TURNSTILE_SECRET_KEY` | Server-only | Secret Key xác minh Turnstile phía server |
| `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` | Server-only | Bật Rate Limit phân tán toàn cụm + lưu hồ sơ Cloud không giới hạn |
| `CLOUDFLARE_PROXY_SECRET` *(tùy chọn)* | Server-only | Khóa chặn truy cập trực tiếp bỏ qua Cloudflare |
| `ALLOWED_ORIGINS` *(tùy chọn)* | Server-only | Danh sách tên miền hợp lệ cách nhau bởi dấu phẩy cho kiểm tra CSRF |

