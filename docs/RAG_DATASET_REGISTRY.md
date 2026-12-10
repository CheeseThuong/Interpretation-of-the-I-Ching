# RAG DATASET REGISTRY & PARSER CATALOG (MASTER PROMPT V4)

> **Parser Registry Version:** `2.0.0` (`src/lib/rag/parsers.ts`)  
> **Chunking Version:** `2.0.0`

## 1. Bảng Đăng Ký Datasets & Phân Loại Vai Trò Bằng Chứng (Evidence Role)

| Tier | Bộ sưu tập (`dataset`) | Tên tiếng Việt | Parser ID | Số tệp hợp lệ | Bản ghi thô | Tác phẩm chuẩn | Chunks | Vai trò bằng chứng (`evidence_role`) |
|---:|---|---|---|---:|---:|---:|---:|---|
| 1 | `周易` | Chu Dịch Kinh Văn & Tượng Truyện | `curated_iching_core` | 1 | 64 | 64 | 448 | `DIRECT_RULE_SOURCE` |
| 1 | `四书五经` | Đại Học, Trung Dung, Mạnh Tử | `sishuwujing_{daxue,zhongyong,mengzi}` | 3 | 16 | 16 | 233 | `DOCTRINAL_SOURCE` |
| 1 | `论语` | Luận Ngữ | `lunyu_chapters` | 1 | 20 | 20 | 97 | `DOCTRINAL_SOURCE` |
| 1 | `诗经` | Kinh Thi | `shijing_poems` | 1 | 305 | 305 | 317 | `ILLUSTRATIVE_REFERENCE` |
| 1 | `楚辞` | Sở Từ | `chuci_poems` | 1 | 65 | 65 | 143 | `ILLUSTRATIVE_REFERENCE` |
| 2 | `幽梦影` | U Mộng Ảnh | `youmengying_aphorisms` | 1 | 219 | 219 | 224 | `CULTURAL_CONTEXT` |
| 2 | `蒙学` | Cổ Văn Quan Chỉ | `mengxue_guwenguanzhi` | 1 | 222 | 222 | —* | `CULTURAL_CONTEXT` |
| 2 | `蒙学` | Đường Thi Tam Bách Thủ | `mengxue_tangshisanbaishou` | 1 | 313 | 313 | —* | `ILLUSTRATIVE_REFERENCE` |
| 2 | `蒙学` | Thiên Gia Thi (hỗ trợ nested subpoems) | `mengxue_qianjiashi` | 1 | 230 | 214** | —* | `ILLUSTRATIVE_REFERENCE` |
| 2 | `蒙学` | Ấu Học Quỳnh Lâm | `mengxue_youxueqionglin` | 1 | 33 | 33 | —* | `CULTURAL_CONTEXT` |
| 2 | `蒙学` | Thanh Luật Khải Mông | `mengxue_shenglvqimeng` | 1 | 30 | 30 | —* | `ILLUSTRATIVE_REFERENCE` |
| 2 | `蒙学` | Đệ Tử Quy | `mengxue_dizigui` | 1 | 8 | 8 | —* | `DOCTRINAL_SOURCE` |
| 2 | `蒙学` | Tăng Quảng Hiền Văn | `mengxue_zengguangxianwen` | 1 | 2 | 2 | —* | `DOCTRINAL_SOURCE` |
| 2 | `蒙学` | Văn Tự Mông Cầu (gồm bài Tự) | `mengxue_wenzimengqiu` | 1 | 5 | 5 | —* | `CULTURAL_CONTEXT` |
| 2 | `蒙学` | Chu Tử Gia Huấn | `mengxue_zhuzijiaxun` | 1 | 1 | 1 | —* | `DOCTRINAL_SOURCE` |
| 2 | `蒙学` | Tam Tự Kinh (Truyền thống & Tân biên) | `mengxue_sanzijing_{traditional,new}` | 2 | 2 | 2 (2 dị bản) | —* | `DOCTRINAL_SOURCE` |
| 2 | `蒙学` | Thiên Tự Văn & Bách Gia Tính | `mengxue_{qianziwen,baijiaxing}` | 2 | 2 | 2 | —* | `CULTURAL_CONTEXT` |
| **Tổng** | **7 bộ dữ liệu cục bộ** | — | **20 + 1 Tier 3 parsers** | **21** | **1,539** | **1,523** | **3,048** | — |

*\*Tổng toàn bộ thư mục `蒙学`: 13 tệp JSON, 850 bản ghi thô → 834 tác phẩm chuẩn (hợp nhất 16 bài thơ trùng lặp giữa Đường Thi Tam Bách Thủ và Thiên Gia Thi vào `source_aliases`, giữ nguyên 2 dị bản Tam Tự Kinh qua `edition_group: "sanzijing"`), tạo ra **1,586 chunks**.*

## 2. Bộ Sưu Tập Tier 3 Upstream (Sẵn Sàng Mở Rộng)

Parser tổng quát `tier3_generic_poetry_array` đã được đăng ký sẵn cho:
- `全唐诗`, `御定全唐詩`, `宋词`, `五代诗词`, `元曲`, `曹操诗集`, `纳兰性德`, `水墨唐诗`.
- Hiện các thư mục này **chưa được checkout** trong bản sparse-checkout cục bộ (`data_sources/chinese-poetry`). Khi người dùng chủ động materialize thêm, chỉ cần chạy `npm run rag:ingest` để nạp bổ sung mà không sửa code.

## 3. Ranh Giới Pháp Lý & Khoảng Trống Cổ Thư Chuyên Ngành

- Không có bất kỳ tệp nào trong `chinese-poetry` được gán `DIRECT_RULE_SOURCE` (đã kiểm thử tự động trong `ragPipeline.test.ts` và `rag-cli.mjs validate`).
- **Khoảng trống dữ liệu (Knowledge Gaps) ghi nhận trung thực:** Kho cục bộ hiện chưa có nguyên bản *Tử Vi Đẩu Số Toàn Thư*, *Uyên Hải Tử Bình*, *Trích Thiên Tủy*, *Mai Hoa Dịch Số*, *Kỳ Môn Độn Giáp*. Các thuật toán an sao / tính trụ / lập bàn chạy bằng engine tất định độc lập; kho `chinese-poetry` chỉ bổ trợ `DOCTRINAL_SOURCE`, `CULTURAL_CONTEXT` và `ILLUSTRATIVE_REFERENCE`.

