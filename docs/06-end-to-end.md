<div dir="rtl">

# 6. رحلة N إلى N بالصور

[الرئيسية](../README.md) · السابق: [الإحصائيات](05-statistics.md) · التالي: [الحدود والخطة](07-limits-and-roadmap.md)

كل الأسماء والأرقام والمخزون في الصور **تجريبية**. الصور ملتقطة من تشغيل فعلي للكود الموجود في هذا المستودع، ما عدا صور اللاندنج بيج فهي لقطات من فيديو العرض.

## أ. من توقع النقص إلى عودة المتبرع

### 1. توقع النقص
![المخزون والتوقع](screenshots/01-stock-forecast.png)
رصيد O+ هو 12 كيسًا، ويتوقع الموديل احتياجًا أكبر خلال 7 أيام.

### 2. نداء جديد ومطابقة
![النداء والمطابقة](screenshots/02-new-request-matching.png)
يعرض النظام كيف انخفض العدد من 34 إلى 15 متبرعًا، واحتمال موافقة كل منهم.

### 3. النداء يصل إلى المتبرع
![تنبيه المتبرع](screenshots/03-donor-alert.png)

### 4. مراجعة ذاتية وموعد
![المراجعة والموعد](screenshots/04-screening-and-slot.png)
القرار النهائي لطبيب بنك الدم.

### 5. الحجز يظهر عند بنك الدم
![الحجز](screenshots/05-booked.png)

### 6. تأكيد التبرع
![التأكيد](screenshots/06-donation-confirmed.png)
يبدأ حساب 84 يومًا حتى الموعد التالي.

### 7. الكيس وصل إلى مريض
![وصول الكيس](screenshots/07-reached-patient.png)

### 8. التذكير بالعودة
![التذكير](screenshots/08-reminder.png)

### 9. سجل المتبرع
![السجل والشارات](screenshots/09-donor-record.png)
الشارات تقدير معنوي بلا مقابل مادي.

## ب. الرحلة نفسها على واتساب

| التسجيل بالموافقة | من النداء إلى الشكر |
| --- | --- |
| ![التسجيل](screenshots/10-whatsapp-registration.png) | ![النداء والشكر](screenshots/11-whatsapp-call-to-thanks.png) |

هذه شاشة محاكاة تستخدم كود البوت نفسه، وليست واتساب الحقيقي.

## ج. لوحة بنك الدم على السيرفر

![لوحة بنك الدم](screenshots/12-bank-admin-server.png)

سجّل 7 متبرعين تجريبيين من خلال الـ webhook. اختار النظام 5 منهم لنداء O+ في القاهرة، واستبعد متبرعًا في أسوان لبعد المسافة وآخر فصيلته A+ لعدم التوافق. وافق اثنان واعتذر واحد.

## د. تطبيق أندرويد

![رحلة التطبيق كاملة](../android-app/screenshots/n-to-n.png)

**اختبار على هاتف فعلي:** ثُبّت الإصدار 1.0.0 على هاتف realme C67 بنظام أندرويد 15، واكتملت الرحلة من إطلاق النداء إلى تذكير الـ 84 يومًا دون توقف التطبيق (31 ديسمبر 2026). هذا اختبار على جهاز واحد.

## هـ. الورك فلوهات على n8n

الصور من تشغيل فعلي على نسخة n8n محلية ببيانات اصطناعية.

| تسجيل متبرع | طلب دم ومطابقة بالموديل |
| --- | --- |
| ![تسجيل متبرع](../n8n/screenshots/01-register-donor.png) | ![مطابقة](../n8n/screenshots/02-blood-request-matching.png) |
| **ردود المتبرعين** | **سجل الرسائل** |
| ![ردود](../n8n/screenshots/03-donor-replies.png) | ![رسائل](../n8n/screenshots/03-messages-table.png) |
| **توقع النقص** | **نتيجة التوقع لكل بنك وفصيلة** |
| ![توقع](../n8n/screenshots/04-shortage-forecast.png) | ![جدول التوقع](../n8n/screenshots/04-forecast-table.png) |
| **حملة قريبة منك** | **الإشعارات بالمسافة** |
| ![حملة](../n8n/screenshots/05-campaign-near-you.png) | ![إشعارات](../n8n/screenshots/05-notifications-table.png) |
| **لوحة الحملات الشغالة** | **تجهيز البيانات** |
| ![لوحة](../n8n/screenshots/06-live-campaigns.png) | ![تجهيز](../n8n/screenshots/00-prepare-demo-data.png) |
| **وصول المتبرع بالـ QR** | |
| ![وصول](../n8n/screenshots/07-qr-checkin.png) | |

## و. اللاندنج بيج

| | |
| --- | --- |
| ![الرئيسية](screenshots/landing/01-hero.png) | ![لماذا نداء](screenshots/landing/02-why-nidaa.png) |
| ![كيف يعمل](screenshots/landing/03-how-it-works.png) | ![محاكاة الشبكة](screenshots/landing/04-network-simulation.png) |
| ![الفصائل](screenshots/landing/05-blood-groups.png) | ![المتبرعون والمستشفيات](screenshots/landing/06-donors-hospitals.png) |
| ![معاينة التطبيق](screenshots/landing/07-app-preview.png) | |

</div>
