# 🎯 SMARTMAINT - إصلاح مشاكل الاتصال | Connection Fixes

## 🔴 المشاكل التي تم حلها | Issues Fixed

### 1. عناوين localhost مشفرة بقوة | Hardcoded Localhost URLs ❌ → ✅
تم استبدال جميع العناوين المشفرة في 10 ملفات بـ API_BASE المركزي

### 2. ملف .env فارغ | Empty Configuration ❌ → ✅
تم إنشاء ملف .env صحيح مع جميع المتغيرات المطلوبة

### 3. عدم القدرة على الكشف عن اسم المضيف | No Hostname Detection ❌ → ✅
تم إضافة ذكاء في اكتشاف اسم المضيف والمنفذ تلقائياً

---

## 🚀 خطوات الإصلاع السريعة | Quick Fix Steps

### الخطوة 1: ابحث عن عنوان IP الخاص بك
```cmd
# في Windows:
ipconfig
# ابحث عن IPv4 Address (مثل 192.168.1.100)
```

### الخطوة 2: حدّث ملف `.env` في المجلد `frontend/`
افتح `frontend/.env` وأضف:
```
VITE_API_URL=http://192.168.1.100:8000
```

### الخطوة 3: شغّل الخدمات

**التطبيق الخلفي (Backend):**
```cmd
cd backend
python main.py
# يجب أن ترى: "Uvicorn running on http://0.0.0.0:8000"
```

**التطبيق الأمامي (Frontend):**
```cmd
cd frontend
npm run dev
# يجب أن ترى: "➜  http://0.0.0.0:5176"
```

### الخطوة 4: افتح من هاتفك
1. تأكد أن الهاتف على نفس شبكة WiFi
2. افتح المتصفح على الهاتف
3. اذهب إلى: `http://192.168.1.100:5176`
4. أو امسح رمز QR من صفحة `/qphone`

---

## ✅ قائمة التحقق | Verification

- [ ] يمكنك فتح `http://192.168.1.100:8000/docs` (FastAPI)
- [ ] يمكنك فتح `http://192.168.1.100:5176` (Frontend)
- [ ] الهاتف على نفس الشبكة WiFi
- [ ] لم تعد تشاهد "Connection refused"
- [ ] تطبيق SMARTMAINT يحمّل بنجاح

---

## 📝 الملفات المتغيرة | Changed Files

### Frontend:
```
✅ src/config/env.ts - تحسين الكشف عن المضيف
✅ src/Dashboard.tsx
✅ src/pages/AlertScreen.tsx
✅ src/pages/DeviceListScreen.tsx
✅ src/pages/MachineDetails.tsx
✅ src/pages/MaintenanceReportScreen.tsx
✅ src/pages/SensorDataScreen.tsx
✅ src/pages/PredictionScreen.tsx
✅ src/pages/UploadData.tsx
✅ src/pages/IPInputScreen.tsx
✅ src/components/Layout.tsx
✅ .env - ملف جديد بالإعدادات الصحيحة
✅ .env.example - نموذج للمرجع
```

### Backend:
```
✅ لا تغييرات مطلوبة (كان معدًا بشكل صحيح)
✅ .env.example - نموذج للمرجع
```

### Documentation:
```
✅ CONNECTION_FIXES.md - تفاصيل الإصلاحات
✅ MOBILE_SETUP_GUIDE.md - دليل الإعداد
✅ QUICK_FIX_GUIDE.md - هذا الملف
```

---

## 🎯 كيف يعمل الآن | How It Works Now

```
الهاتف (على نفس WiFi)
    ↓
    http://192.168.1.100:5176 ← Frontend
    ↓
    http://192.168.1.100:8000 ← Backend
    ↓
    Supabase (Cloud)
```

---

## 🔧 خيارات متقدمة | Advanced Options

### استخدام Tunnel للوصول من بعيد:
```cmd
npm install -g localtunnel

# في Terminal جديد:
lt --port 8000 --subdomain smartmaint-api

# في Terminal آخر:
lt --port 5176 --subdomain smartmaint-app

# ثم حدّث .env:
VITE_API_URL=https://smartmaint-api.loca.lt
```

---

## ⚠️ حل المشاكل | Troubleshooting

### المشكلة: "Connection Refused"
**الحل:**
1. تحقق من عنوان IP الصحيح: `ipconfig`
2. تأكد أن `.env` يحتوي على الرقم الصحيح
3. تأكد من تشغيل Backend
4. تحقق من جدار الحماية

### المشكلة: رمز QR لا يعمل
**الحل:**
1. اترك `VITE_PUBLIC_QR_URL` فارغاً
2. أو اضبطه على: `http://192.168.1.100:5176`

### المشكلة: 401/403 Errors
**السبب:** مشكلة مصادقة وليست اتصال  
**الحل:** تحقق من تسجيل الدخول والصلاحيات

---

## ✨ ملخص | Summary

تم إصلاح جميع مشاكل الاتصال:
1. ✅ استبدال جميع عناوين localhost المشفرة
2. ✅ إنشاء إعدادات مركزية للـ API
3. ✅ إضافة كشف ذكي لاسم المضيف
4. ✅ توثيق العملية الكاملة

**التطبيق الآن جاهز للوصول من الهاتف!**

---

## 📞 إذا كانت لديك مشاكل

1. تحقق من السجلات في Terminal
2. تأكد من الاتصال: `ping 192.168.1.100`
3. امسح ذاكرة المتصفح (Ctrl+Shift+Delete)
4. أعد تشغيل الخدمات
5. تأكد من أن الهاتف على نفس الشبكة (ليس شبكة الضيف)

---

**شكراً لاستخدامك SMARTMAINT! 🚀**
