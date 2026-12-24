# WORLDLY — Understand the World. Stay Informed.

## 1. Kompyuterda ishga tushirish
1. Node.js 20.12 yoki yangirog‘ini o‘rnating (nodejs.org).
2. Shu papkada: `npm install`
3. `.env.example` faylini `.env` deb nusxalang.
4. `npm run dev` va brauzerda http://localhost:3000

Kalitlarsiz ham yangiliklar, qidiruv va saqlash (brauzerda) ishlaydi.

## 2. Akkauntlar (Supabase)
1. supabase.com da loyiha oching.
2. SQL Editor’da `supabase/schema.sql` matnini ishga tushiring.
3. Project Settings > API: Project URL va **anon** kalitni `.env` ga yozing (service_role kalitini yozmang).
4. Authentication > URL Configuration: Site URL = sayt manzili, Redirect URLs ga `<manzil>/account` qo‘shing (parol tiklash uchun).

## 3. AI (pullik, ixtiyoriy)
console.anthropic.com dan kalit oling: `ANTHROPIC_API_KEY`. Xarajat limitini belgilab qo‘ying.

## 4. Internetga chiqarish (Vercel)
Kodni GitHub’ga yuklang, vercel.com da import qiling, `.env` dagi qiymatlarni Environment Variables ga kiriting va Deploy bosing. Keyin domen ulaysiz.

## Cheklovlar
- Yangiliklar nashrlarning RSS lentalaridan olinadi: sarlavha, qisqa parcha, rasm va asl havola. To‘liq matn ko‘chirilmaydi, shuning uchun AI xulosa ham parchalarga asoslanadi.
- Har bir nashrning RSS foydalanish shartlarini, ayniqsa tijoriy foydalanishdan oldin, tekshiring.
- “Turli manbalar” sarlavha o‘xshashligi bo‘yicha topiladi va ba’zan xato qilishi mumkin. Bu fakt-tekshiruv emas.
- Obuna emaillari Supabase’dagi `subscribers` jadvaliga yig‘iladi; xat yuborish xizmati ulanmagan.
- Ko‘rishlar soni oddiy hisoblagich, sun’iy oshirishdan himoyalanmagan.
- AI so‘rov limiti server xotirasida; Vercel’da u qat’iy kafolat emas.

Manbalarni `server/feeds.js` da o‘zgartirasiz. Testlar: `npm test`.
