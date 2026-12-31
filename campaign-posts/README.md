# بوستات حملات نداء

`index.html` صفحة واحدة تعمل بلا سيرفر وبلا أي طلب شبكة. المستخدم يختار صورته، فيخرج بوست جاهز ومعه كلام قابل للتعديل، ثم يشاركه. الصورة لا تغادر الموبايل إلا حين يشاركها صاحبها.

- **تمبلتس:** منضم، حملة قريبة، جاهز أتبرع، اتبرعت، متطوع، بننظّم، لقبي، انضموا لينا، نقاطي، شهادتي.
- **الألقاب والصياغة للسي في:** في `src/titles.js` وحده. كلها أدوار تطوعية، واقتراح لم يُعتمد بعد.
- **مقاسات:** بوست 1080×1350، واستوري 1080×1920، والشهادة 1600×1131.
- **رابط الحملة:** يظهر QR على الصورة ورابطًا في الكلام (إيفنت فيسبوك أو نموذج تسجيل مثلًا).
- **المثال:** "جامعة تجريبية" للعرض فقط، بلا لوجو ولا شراكة، ويظهر عليه "مثال" في الصورة و"بوست تجريبي" في الكلام.

## الربط بالتطبيق

الصفحة تقرأ من الرابط، وكل القيم اختيارية:

`index.html#t=join&n=الاسم&c=الجهة&d=اليوم والساعة&p=المكان&u=رابط الحملة&g=f`

`t`: ‏`join` أو `vol` أو `org` أو `done`. ‏`g=f` للصيغة المؤنثة. القيم تُكتب بـ `encodeURIComponent`.

| قيمة إضافية | المعنى |
| --- | --- |
| `t=camp`، `ready`، `amb`، `rec`، `pts`، `cert` | حملة قريبة، جاهز أتبرع، لقبي، دعوة للانضمام، نقاطي، شهادتي |
| `r` | اللقب: `member` أو `ambassador` أو `organizer` أو `lead` |
| `s` | النقاط |
| `h`، `k`، `a` | ساعات التطوع (لصياغة السي في فقط، ولا تظهر على الشهادة لأن السيرفر لا يسجلها)، الحملات، المتبرعون الذين تم استقبالهم |
| `i` | رقم الشهادة الصادر من السيرفر |

إذا فُتحت الصفحة بقيمة `t` فلن تظهر "نقاطي" و"شهادتي" إلا مع أرقامهما، أو إذا كانت هي المطلوبة نفسها. واللقب والنقاط بلا بيانات من التطبيق، والشهادة بلا `r` و`i`، تحمل كلمة "نموذج".

**حد مهم:** من يعدّل الرابط بنفسه يستطيع كتابة أي رقم، فالصورة وحدها ليست إثباتًا. الإثبات رقم الشهادة على السيرفر: `POST /webhook/nidaa-certificate` بالجسم `{"number":"..."}`. وللـ QR مرِّر في `u` صفحة التحقق `https://shawky.arabautomators.com/webhook/nidaa-verify?n=<رقم الشهادة>` بعد ترميزها بـ `encodeURIComponent`. لا يظهر الـ QR على شهادة بلا رقم.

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

الكود في `src/index.html`، ثم `node build.mjs`. الأيقونات (`src/icons.json`) من Ionicons و QR من qrcode-generator، وكلاهما برخصة MIT.

## المراجع

- Meta. (n.d.-a). *Content publishing*. https://developers.facebook.com/docs/instagram-platform/content-publishing/
- Meta. (n.d.-b). *App development guidelines*. https://developers.facebook.com/docs/development/terms-and-policies/app-dev-guidelines/
- Meta. (n.d.-c). *Sharing to Stories*. https://developers.facebook.com/docs/instagram-platform/sharing-to-stories
- Meta. (2018, July 31). *Platform update: Publish permission*. https://developers.facebook.com/blog/post/2018/07/31/platform-update-publish-permission/
- Microsoft. (n.d.). *Posts API*. https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api
- WhatsApp. (n.d.). *How to integrate status with third-party apps*. https://faq.whatsapp.com/669870872481343/
- X. (n.d.). *Pricing*. https://docs.x.com/x-api/getting-started/pricing
