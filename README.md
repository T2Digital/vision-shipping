# VISION SHIPPING 🚢
### Digital Maritime Freight Platform | China to Egypt
**منصة الشحن البحري المتكاملة من الصين إلى مصر**

![Next.js](https://img.shields.io/badge/Next.js-14.2.18-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue?style=for-the-badge&logo=typescript)
![Prisma](https://img.shields.io/badge/Prisma-5.22-teal?style=for-the-badge&logo=prisma)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?style=for-the-badge&logo=tailwind-css)
![PWA Ready](https://img.shields.io/badge/PWA-Enabled-gold?style=for-the-badge)

---

## 📌 About The Project (نبذة عن المنصة)
**VISION SHIPPING** is an enterprise-grade digital freight forwarding platform tailored specifically for sea freight trade corridors between China (Yiwu, Guangzhou, Ningbo, Shenzhen, Shanghai) and Egypt (Alexandria, Port Said, Ain Sokhna, Damietta).

The platform serves importers, merchants, and corporate enterprises across the complete import lifecycle:
1. **Interactive Quote Engine:** Instant CBM / container capacity calculator (20ft, 40ft, 40HC, LCL), cargo inspection, and insurance requests.
2. **Operations & Pricing Desk:** Real-time freight calculations, origin/destination charges, and formal PDF Maritime Quotation export.
3. **11-Stage Ordered Tracking:** End-to-end timeline from China factory pickup to Egyptian customs clearance and warehouse doorstep delivery.
4. **Egyptian Customs ACI / Nafeza Compliance:** Strict 19-digit ACID registration validation prior to vessel departure.
5. **Secure RBAC & Sessions:** Role-based access control (Admin, Pricing, Operations, Finance, Client) guarded with Edge Middleware and Bcrypt/JWT HttpOnly cookies.
6. **Multi-Channel Notifications:** Instant in-app alerts and WhatsApp integration triggers.
7. **Cloud Storage & PWA:** Cloudflare R2 object storage integration (with local fallback) and standalone installable Progressive Web App.
8. **Trilingual Support:** Live seamless switching between Arabic (العربية - RTL), English (LTR), and Chinese (中文 - LTR).

---

## 🛠️ Tech Stack (التقنيات المستخدمة)
- **Framework:** Next.js 14 (App Router) + React 18
- **Language:** TypeScript
- **Styling & Design System:** Tailwind CSS + Lucide Icons (Visual Identity: Deep Navy `#0A1D37`, Gold `#D4AF37`, White)
- **Database & ORM:** Prisma ORM (SQLite for local dev / PostgreSQL for production)
- **Security & Auth:** Bcrypt.js, JsonWebToken, Secure HttpOnly Cookies, Edge Middleware Guards
- **OAuth Providers:** Google OAuth 2.0 & Apple ID authentication
- **Storage:** Cloudflare R2 (S3-Compatible) with zero-egress fees + local disk fallback
- **Containerization:** Multi-stage Docker & Docker Compose

---

## 🚀 Getting Started (التثبيت والتشغيل)

### 1. Prerequisites
- Node.js >= 18.17.0
- Git

### 2. Installation
```bash
git clone https://github.com/YOUR_USERNAME/vision-shipping.git
cd vision-shipping
npm install
```

### 3. Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Fill in your secrets:
- `JWT_SECRET`: Random 32+ character string
- `CLOUDFLARE_R2_*`: (Optional) Free 10GB cloud bucket credentials
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID`: (Optional) Google OAuth credentials

### 4. Database Setup & Seeding
```bash
# Push schema to database
npx prisma db push

# Seed sample users, shipments, and quotes
node prisma/seed.js
```

### 5. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔑 Default Seed Credentials (بيانات الدخول التجريبية)

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@vision-shipping.com` | `admin` | Full system control, user management, RBAC |
| **Operations** | `ops@vision-shipping.com` | `ops` | 11-stage updater, cargo inspection uploads |
| **Pricing Desk** | `pricing@vision-shipping.com` | `pricing` | Quote reviews, sea freight costing |
| **Client / Merchant** | `ahmed@trade.com` | `123` | Client portal, quotes, tracking, bank slip uploads |

---

## 🚢 The 11 Shipping Stages (مراحل الشحن الإحدى عشرة)
1. `تم استلام طلب الشحن` (Shipment Request Received)
2. `تم تأكيد عرض السعر` (Price Quotation Confirmed)
3. `تم استلام البضاعة في الصين` (Cargo Received in China Warehouse)
4. `البضاعة قيد الفحص والتجميع` (Inspection & Consolidation)
5. `تم تجهيز الشحنة والتحميل` (Shipment Packed & Loaded)
6. `تم الحجز والشحن البحري` (Vessel Booked & Shipped)
7. `الشحنة في الطريق إلى مصر` (In Transit to Egyptian Ports)
8. `وصلت الشحنة إلى الميناء المصري` (Arrived at Egyptian Port)
9. `الإجراءات الجمركية والتخليص` (Customs Clearance & ACID Audit)
10. `جاهزة للاستلام أو التوصيل` (Ready for Pickup / Out for Delivery)
11. `تم تسليم الشحنة للعميل بنجاح` (Successfully Delivered)

---

## 🐳 Docker Deployment
```bash
# Build and run containerized platform
docker-compose up --build -d
```

---

## 📄 License
Private & Proprietary - All Rights Reserved © 2026 VISION SHIPPING.
