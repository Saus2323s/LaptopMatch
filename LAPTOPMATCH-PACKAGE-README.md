# LaptopMatch project package

هذه الحزمة تحتوي على مصدر مشروع LaptopMatch وملفات الإعداد اللازمة لتثبيت الاعتمادات وتشغيل المشروع.

## تشغيل المشروع

1. ثبّت Node.js وpnpm.
2. نفّذ `pnpm install`.
3. أنشئ ملف `.env.local` في جذر المشروع.
4. أضف متغيرات Supabase المطلوبة أدناه.
5. نفّذ `pnpm dev` للتطوير، أو `pnpm check` ثم `pnpm build` للتحقق والبناء.

## متغيرات البيئة

### مطلوبة لبيانات Supabase والمصادقة

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

### مستخدمة في تكاملات المشروع الحالية

- `VITE_ANALYTICS_ENDPOINT`
- `VITE_ANALYTICS_WEBSITE_ID`
- `VITE_FRONTEND_FORGE_API_KEY`
- `VITE_FRONTEND_FORGE_API_URL`
- `VITE_OAUTH_PORTAL_URL`
- `VITE_APP_ID`

لا توجد قيم فعلية لمتغيرات البيئة داخل الحزمة. استخدم القيم من إعدادات بيئتك الحالية. مفتاح Supabase المطلوب هنا هو Publishable Key المخصص للاستخدام من الواجهة، وليس `service_role`.

## ملفات الواجهة الأمامية (Frontend)

- `client/index.html`
- `client/src/main.tsx`
- `client/src/App.tsx`
- `client/src/index.css`
- `client/src/const.ts`
- `client/src/contexts/ThemeContext.tsx`
- `client/src/hooks/useComposition.ts`
- `client/src/hooks/useMobile.tsx`
- `client/src/hooks/usePersistFn.ts`
- `client/src/hooks/usePublicLaptopData.ts`
- `client/src/lib/public-laptop-data.ts`
- `client/src/lib/supabase.ts`
- `client/src/lib/utils.ts`
- `client/src/components/`
- `client/src/pages/Home.tsx`
- `client/src/pages/NotFound.tsx`
- `client/src/pages/AdminLogin.tsx`
- `client/src/pages/AdminDashboard.tsx`
- `client/src/pages/AdminLaptops.tsx`
- `client/src/pages/AdminLaptopDetails.tsx`
- `client/src/pages/AdminRoute.tsx`
- `client/src/pages/AuthRlsTest.tsx`
- `client/src/components/ui/`

## ملفات الخادم وتكامل Supabase

- `server/index.ts`: خادم Express للملفات الثابتة وfallback لمسارات SPA، وليس Backend API مخصصًا لبيانات اللابتوبات.
- `client/src/lib/supabase.ts`: إنشاء عميل Supabase باستخدام متغيرات البيئة.
- `client/src/lib/public-laptop-data.ts`: قراءة جداول البيانات العامة وتحويلها إلى نموذج الواجهة.
- `client/src/hooks/usePublicLaptopData.ts`: تحميل بيانات اللابتوبات وإدارة حالات التحميل والخطأ.
- `client/src/components/AdminRoute.tsx`: حماية مسارات الإدارة والتحقق من الجلسة وصلاحية `is_admin`.
- `client/src/pages/AdminLogin.tsx`: تسجيل الدخول والخروج وفحص صلاحية المسؤول.
- `client/src/pages/AdminLaptopDetails.tsx`: عمليات إدارة البيانات المرتبطة عبر Supabase للمستخدم الإداري المصادق.
- `client/src/pages/AuthRlsTest.tsx`: صفحة اختبار Auth وRLS الموجودة في المشروع.
- `scripts/public-supabase-parity.ts`: سكربت فحص تكافؤ بيانات Supabase مع المصدر المرجعي.
- `client/src/lib/supabase-config.test.ts`: اختبار إعدادات اتصال Supabase.

## ملفات الإعداد والبناء

- `package.json`
- `pnpm-lock.yaml`
- `vite.config.ts`
- `tsconfig.json`
- `tsconfig.node.json`
- `components.json`
- `template.json`
- `.prettierrc`
- `.prettierignore`
- `.gitignore`
- `patches/`
- `shared/`

## عناصر مستبعدة من الحزمة

- `node_modules/`: يعاد إنشاؤه بواسطة `pnpm install`.
- `dist/`: ناتج بناء قابل لإعادة الإنشاء بواسطة `pnpm build`.
- `.git/`: سجل Git الداخلي.
- `.manus-logs/`: سجلات تشغيل مؤقتة.
- `.project-config.json`: إعدادات بيئة Manus الخاصة وقد تتضمن قيمًا لا ينبغي مشاركتها.
- `client/public/__manus__/version.json`: ملف runtime مولد تلقائيًا.
