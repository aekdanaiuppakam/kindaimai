# กินได้มั้ย? (KinDaiMai) 🐱🍲

เว็บแอปวางแผนงบค่ากินรายวันและเก็บเงินสำหรับมื้อพิเศษแบบเห็นภาพก่อนจ่ายจริง พร้อม **น้องส้ม (แมวส้มแอนิเมชัน)** ที่เปลี่ยนอารมณ์ตามภาวะเงินคงเหลือต่อวันแบบสดๆ

🌐 **Live Demo:** https://kindaimai-three.vercel.app

## ฟีเจอร์หลัก
- **น้องส้มมาสคอตแอนิเมชัน 6 อารมณ์:** แฮปปี้ / สู้ภารกิจ / เหงื่อตก / ซึมกอดมาม่า / วิญญาณหลุด / ดีใจ (จิ้มลูบหัวรับกำลังใจได้)
- **จำลองมื้อพิเศษแบบ Real-time:** เลือกเมนูฮิตหรือลากแถบราคาและจำนวนวัน เทียบ 3 โหมดพร้อมกัน (เป้าภารกิจพิเศษ / ถัวทั้งเดือน / แผนงบกันตาย)
- **การ์ดแยก "เป้าภารกิจพิเศษ":** แสดงช่วงวันเก็บเงินและงบที่จะกลับมาปกติหลังครบกำหนด พร้อมแถบความคืบหน้า
- **เช็กอินรายวัน & เติมงบ (+):** ทบส่วนต่างเมื่อใช้ประหยัด เติมรายได้เสริมได้ พร้อมปุ่มย้อนกลับ (Undo) และการ์ดสรุปผลงานรอบนี้
- **นับวันตามปฏิทินอัตโนมัติ:** ผูกกับวันเงินเดือนออก/วันสิ้นรอบ ข้ามวันแล้ววันเหลืออัปเดตเอง
- **Google Login + Supabase Cloud Sync:** ล็อกอินด้วยบัญชี Google เพื่อซิงก์ข้อมูลข้ามมือถือและคอมพิวเตอร์ ปลอดภัยด้วย Row Level Security (RLS)
- **Mobile-First + PWA Ready:** แถบนำทาง 3 แท็บสำหรับมือถือ ปักลงหน้าโฮมใช้งานเหมือนแอปได้

## การรันในเครื่อง (Local Development)
```bash
npm install
cp .env.example .env.local
# ใส่ VITE_SUPABASE_URL และ VITE_SUPABASE_ANON_KEY ใน .env.local
npm run dev
```

## การตั้งค่า Supabase
1. รันสคริปต์ [`supabase/schema.sql`](./supabase/schema.sql) ใน Supabase **SQL Editor**
2. เปิด Google Provider ใน **Authentication → Sign In / Providers → Google**
3. เพิ่มโดเมนของเว็บใน **Authentication → URL Configuration** (`Site URL` และ `Redirect URLs`)

## Tech Stack
- React 19 + Vite 6
- Supabase Auth (Google OAuth) + PostgreSQL (RLS)
- Pure SVG + CSS Keyframes Animation (Zero heavy animation runtime)
- Deployed on Vercel
