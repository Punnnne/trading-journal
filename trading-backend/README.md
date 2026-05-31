# Trading Journal — Backend

Express API tự động sync dữ liệu từ Notion database.

## Endpoints

| Method | Path | Mô tả |
|--------|------|-------|
| GET | `/api/health` | Kiểm tra server còn sống |
| GET | `/api/trades` | Lấy tất cả trades từ Notion (cache 60s) |
| GET | `/api/trades?refresh=1` | Force refresh, bỏ qua cache |
| POST | `/api/trades` | Tạo trade mới trong Notion |
| DELETE | `/api/trades/:id` | Archive trade trong Notion |

### POST body example
```json
{
  "pair": "EURUSD",
  "result": "Win",
  "session": "New York",
  "type": "Buy",
  "tradeDate": "2026-05-31",
  "entryContext": "H1: BISI · m5: BSL sweep + CISD",
  "feedback": ""
}
```

## Setup local

```bash
# 1. Cài dependencies
npm install

# 2. Tạo file .env từ template
cp .env.example .env
# Điền NOTION_API_KEY và NOTION_DATABASE_ID vào .env

# 3. Chạy dev
npm run dev

# Server chạy tại http://localhost:3001
```

## Deploy lên Render.com

1. Push code lên GitHub (repo mới hoặc folder trong repo hiện có)
2. Vào [render.com](https://render.com) → **New Web Service**
3. Connect GitHub repo
4. Cấu hình:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment:** Node
5. Thêm **Environment Variables** (tab Environment):
   - `NOTION_API_KEY` = `secret_xxx...`
   - `NOTION_DATABASE_ID` = `87395cbc4e05...`
   - `ALLOWED_ORIGIN` = URL frontend của bạn
6. Click **Deploy** → Render tạo URL dạng `https://trading-journal-xxx.onrender.com`
7. Paste URL đó vào frontend (`API_BASE` trong trading-app.html)

## Lấy Notion API Key

1. Vào https://www.notion.so/my-integrations
2. **New integration** → đặt tên "Trading Journal"
3. Copy **Internal Integration Token** → đây là `NOTION_API_KEY`
4. Vào Notion database → **...** → **Add connections** → chọn integration vừa tạo

## Lấy Database ID

URL Notion của database có dạng:
```
https://www.notion.so/workspace/87395cbc4e0542f2b82191c577d19464?v=xxx
```
Phần `87395cbc4e0542f2b82191c577d19464` (không có dấu gạch ngang) là Database ID.
