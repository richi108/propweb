veridian/
├── index.html              # หน้าเว็บหลัก (โครงสร้างทุก View + Modal)
├── styles.css              # ธีมหลัก Swiss Minimalist + Dark Mode
├── challenges.css          # สไตล์ตารางเทียบแผนสอบ
├── profile.css             # สไตล์หน้าโปรไฟล์ค่าย
├── app.js                  # ระบบกลาง (Tabs, i18n, Theme, Calculator, Modal)
├── finder.js               # หน้าอันดับกองทุน/Prop Firm + เปรียบเทียบ
├── challenges.js           # หน้าตารางเทียบแผนสอบ + ตัวกรอง/เรียง/บุ๊กมาร์ก
├── profile.js              # หน้ารวมโปรไฟล์ 12 ค่าย + รายละเอียด/กฎ/แหล่งอ้างอิง
├── plans.csv               # ฐานข้อมูลตั้งต้นแผนสอบ (แก้ไขง่ายด้วย Excel/Sheets)
├── build_challenges.py     # สคริปต์แปลง plans.csv → data/challenges.json
└── data/
    ├── firms.json          # ข้อมูลค่าย/กองทุน + Trust Score + แผน + กฎ
    ├── challenges.json     # แผนสอบแบบขยายหลายขนาดพอร์ต (สร้างจาก CSV)
    ├── disputes.json       # เคสข้อพิพาท (สถานะ/ไทม์ไลน์/แหล่งอ้างอิง)
    └── scoring.json        # น้ำหนักและนิยามเกณฑ์ให้คะแนน 4 หมวด



index.html	โครงสร้างหน้าเว็บทั้งหมด: Header, แถบนำทาง, View ทั้ง 3 หน้า, Modal ดูไทม์ไลน์, Footer และแท็ก <script> / <link>	เพิ่มลิงก์ CSS/JS, แก้ข้อความ static, เพิ่ม element ให้ Calculator/Modal
styles.css	ตัวแปรสี (CSS Variables) ของโหมดสว่าง/มืด, ฟอนต์, การ์ด Swiss (card-swiss), ปุ่ม, Donut, Density Mode	เปลี่ยนสี --bg-page, --text-primary, --border-hairline, ระยะขอบ
challenges.css	สไตล์เฉพาะตาราง "เทียบแผนสอบ": ตัวกรอง, ตาราง sticky, แถวขยาย, ปุ่มแบ่งหน้า, เมนูปรับคอลัมน์	ปรับความกว้างคอลัมน์, สีป้ายสถานะ, responsive มือถือ
profile.css	สไตล์หน้า Directory และ Profile: การ์ดหัวค่าย, Trust Score, ตารางแผน, กริดกฎ, สองคอลัมน์ข้อดี/ข้อเสีย	ปรับ layout หัวโปรไฟล์, กริดกฎ 2 คอลัมน์, ปุ่ม action
app.js	ระบบกลางของเว็บ: สลับธีม Light/Dark (localStorage), สลับภาษา 6 ภาษา (TRANSLATIONS), สลับ View/แท็บ, ฟิลเตอร์เคสข้อพิพาท, เปิด Modal ไทม์ไลน์, คำนวณ EV / โอกาสสอบผ่าน (Gambler's Ruin)	เพิ่มภาษาใน TRANSLATIONS, แก้สูตรใน calculateMetrics()
finder.js	หน้า "อันดับกองทุน": โหลด data/firms.json, แสดงสถิติด้านบน (heroStats), แถบโปรโมชั่น, ค้นหา/กรอง/เรียงตาราง, เปรียบเทียบสูงสุด 4 ค่าย, ปุ่มจำลองแผนเข้า Calculator	เพิ่มคอลัมน์ตาราง, แก้ logic เปรียบเทียบ, เพิ่มปุ่ม data-firm-profile
challenges.js	หน้า "เทียบแผนสอบ": โหลด data/challenges.json, ฟิลเตอร์ (ตลาด/ขนาด/Step/DD/ราคา/Split), เรียงหัวคอลัมน์, ซ่อน/แสดงคอลัมน์, แบ่งหน้า 10 แถว, บุ๊กมาร์ก (localStorage), ขยายแถวดูรายละเอียดเงิน, ปุ่มคัดลอกโค้ดโปร, ปุ่มจำลองแผน	เพิ่มตัวกรอง, แก้计算公式 PT:DD, ปรับ perPage
profile.js	หน้า "โปรไฟล์ค่าย": โหลด data/firms.json, สร้างหน้ารวม 12 ค่ายเรียงตาม Trust Score, หน้ารายละเอียด 4 แท็บ (ภาพรวม/แผนสอบ/กฎการสอบ/แหล่งอ้างอิง), ระบบค้นหาชื่อค่ายแบบ fuzzy + alias, auto-link ชื่อค่ายในตารางอื่นให้คลิกเปิดโปรไฟล์ได้	เพิ่ม/แก้ข้อมูลค่ายใน firms.json, เพิ่ม alias ใน ALIASES
plans.csv	ตารางตั้งต้นสำหรับป้อนข้อมูลแผนสอบ (1 แถว = 1 ประเภทแผน, หลายขนาดพอร์ตใส่ในคอลัมน์ tiers คั่นด้วย ;)	เพิ่มแถวแผนใหม่, อัปเดตราคา/กฎ/โค้ดโปร
build_challenges.py	สคริปต์ Python อ่าน plans.csv แล้วแตกแต่ละขนาดพอร์ตเป็นออบเจ็กต์ใน data/challenges.json พร้อมคำนวณ price_per_1k, discount_per_1k, pt_dd_ratio ให้อัตโนมัติ	แก้สูตรคำนวณ, เพิ่มฟิลด์ใหม่ใน JSON
data/firms.json	ฐานข้อมูลค่าย/กองทุน: ประวัติ, Trust Score/Grade, ใบอนุญาต, แผนสอบ, กฎการสอบ, ข้อดี/ข้อเสีย, แหล่งอ้างอิง, สถานะ verified และ updated_at	เพิ่มค่ายใหม่, อัปเดตคะแนน/กฎ/แหล่งที่มา
data/challenges.json	ฐานข้อมูลแผนสอบแบบแบน (แยกตามขนาดพอร์ต) ที่ build_challenges.py สร้างขึ้น ใช้กับหน้าเทียบแผนสอบ	ไม่ควรแก้มือ ให้แก้ plans.csv แล้วรันสคริปต์ใหม่
data/disputes.json	ข้อมูลเคส/ข้อพิพาท: id, market, status, title, reporter, firm, summary, timeline[], sources[], moderation_status	เพิ่มเคสใหม่, อัปเดตไทม์ไลน์/สถานะ
data/scoring.json	กำหนดน้ำหนักคะแนน 4 หมวด (reliability, value, liquidity, scalability) และคำอธิบายเกณฑ์	ปรับน้ำหนักคะแนนรวมของ Finder


🔄 การทำงานของข้อมูล (Data Flow)
text
plans.csv ──(python build_challenges.py)──► data/challenges.json ──► challenges.js (ตารางเทียบแผน)
                                                        │
data/firms.json ────────────────────────────────────────┼──► finder.js (อันดับ/เปรียบเทียบ)
                                                        └──► profile.js (โปรไฟล์ค่าย + Auto-link)
data/disputes.json ─────────────────────────────────────────────────► app.js (หน้าเคส + Donut + Modal)
data/scoring.json  ─────────────────────────────────────────────────► finder.js (คำนวณคะแนนถ่วงน้ำหนัก)
