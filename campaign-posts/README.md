# بوستات حملات نداء

`index.html` صفحة واحدة تعمل بلا سيرفر وبلا أي طلب شبكة. المستخدم يختار صورته، فيخرج بوست جاهز ومعه كلام قابل للتعديل، ثم يشاركه. الصورة لا تغادر الموبايل إلا حين يشاركها صاحبها.

- **تمبلتس:** منضم، متطوع، بننظّم، اتبرعت.
- **مقاسات:** بوست 1080×1350، واستوري 1080×1920.
- **رابط الحملة:** يظهر QR على الصورة ورابطًا في الكلام (إيفنت فيسبوك أو نموذج تسجيل مثلًا).
- **المثال:** "جامعة المنصورة الجديدة" للعرض فقط، بلا لوجو ولا شراكة، ويظهر عليه "مثال" في الصورة و"بوست تجريبي" في الكلام.

## الربط بالتطبيق

الصفحة تقرأ من الرابط، وكل القيم اختيارية:

`index.html#t=join&n=الاسم&c=الجهة&d=اليوم والساعة&p=المكان&u=رابط الحملة&g=f`

`t`: ‏`join` أو `vol` أو `org` أو `done`. ‏`g=f` للصيغة المؤنثة. القيم تُكتب بـ `encodeURIComponent`.

في أندرويد: أضف `android/ShareBridge.java` و`android/PostProvider.java`، ثم:

```java
web.addJavascriptInterface(new ShareBridge(this), "NidaaShare");
```

```xml
<provider android:name=".PostProvider" android:authorities="eg.nidaa.app.share"
    android:exported="false" android:grantUriPermissions="true" />
```

واختيار الصورة يحتاج `WebChromeClient.onShowFileChooser`. زر الرجوع: `nidaaPostBack()` ترجع `true` إذا أغلقت شيئًا مفتوحًا.

الكود يُترجم على android-23 وينتج dex، **ولم يُجرَّب بعد على موبايل**.

## ما الذي يتم بضغطة واحدة

الضغطة الواحدة تفتح التطبيق المختار والصورة فيه والكلام منسوخ. ضغطة النشر الأخيرة تبقى للمستخدم.

| المنصة | النشر التلقائي على حساب شخصي |
| --- | --- |
| فيسبوك | لا. أُلغي إذن `publish_actions`، والبديل نوافذ المشاركة (Meta, 2018) |
| إنستجرام | واجهة النشر موثقة للحسابات المهنية (Meta, n.d.-a) |
| واتساب | لم نجد واجهة توثق النشر التلقائي على الاستيتس. لواتساب واجهة "Share to Status" لأندرويد، ولم نتمكن من فتح تفاصيلها (WhatsApp, n.d.) |
| لينكدإن | ممكن بعد تسجيل دخول المستخدم بإذن `w_member_social` (Microsoft, n.d.)، ويحتاج سيرفر |
| إكس | ممكن بتسجيل دخول ومقابل مادي: 0.015 دولار للبوست، و0.20 دولار إذا كان فيه رابط (X, n.d.) |

Meta تطلب أن يكون أي كلام مقترح قابلًا للتعديل قبل المشاركة (Meta, n.d.-b)، ولذلك الكلام هنا في خانة مفتوحة. فتح ستوري فيسبوك أو إنستجرام مباشرة يحتاج Facebook App ID (Meta, n.d.-c).

## التعديل

الكود في `src/index.html`، ثم `node build.mjs`. الأيقونات من Ionicons و QR من qrcode-generator، وكلاهما برخصة MIT.

## المراجع

- Meta. (n.d.-a). *Content publishing*. https://developers.facebook.com/docs/instagram-platform/content-publishing/
- Meta. (n.d.-b). *App development guidelines*. https://developers.facebook.com/docs/development/terms-and-policies/app-dev-guidelines/
- Meta. (n.d.-c). *Sharing to Stories*. https://developers.facebook.com/docs/instagram-platform/sharing-to-stories
- Meta. (2018, July 31). *Platform update: Publish permission*. https://developers.facebook.com/blog/post/2018/07/31/platform-update-publish-permission/
- Microsoft. (n.d.). *Posts API*. https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api
- WhatsApp. (n.d.). *How to integrate status with third-party apps*. https://faq.whatsapp.com/669870872481343/
- X. (n.d.). *Pricing*. https://docs.x.com/x-api/getting-started/pricing
