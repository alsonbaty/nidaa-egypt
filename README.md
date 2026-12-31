<div dir="rtl">

# 🩸 نداء مصر

**منصة تتوقع نقص الدم قبل حدوثه، وتنقل الفائض القريب، ثم تدعو المتبرع المناسب وتتابعه حتى يعود. ويقودها مجتمع طلابي في كل جامعة.**

[جرّب التطبيق](#التجربة-والتنزيل) · [المعمارية](#المعمارية) · [حالات الاستخدام](#حالات-الاستخدام) · [خارطة الطريق](#خارطة-الطريق) · [كل المستندات](#المستندات) · [English](README.en.md)

| المشكلة | الحل | ما يعمل الآن |
| --- | --- | --- |
| احتياج يتجاوز 1.6 مليون كيس سنويًا، ويُجمع أقل قليلًا من مليون (مجدي، 2026) | توقع النقص، ونقل الفائض، ودعوة المتبرع الأنسب، ومتابعته | تطبيقان لأندرويد، وخادم على n8n وSupabase، وموديلات باختباراتها |

> إثبات فكرة لهاكاثون «صناع المستقبل الرقمي»، وزارة الشباب والرياضة، ديسمبر 2026. **المتبرعون والمخزون بيانات تجريبية، ولا يوجد شريك قائم بعد.** القرار الطبي لطبيب بنك الدم.

## المعمارية

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/diagrams/architecture-dark.svg">
  <img src="docs/images/diagrams/architecture-light.svg" alt="معمارية نداء: مجتمعات الجامعات، ثم الواجهات، ثم n8n وSupabase، ثم محرك القرار: يتوقع وينقل ويدعو ويتصل، وعلى الجانب طبقة الحماية" width="100%">
</picture>

التفاصيل والقرارات التقنية في [صفحة المعمارية](docs/03-architecture.md).

## لماذا نداء؟

- **لا أحد يطلب من الراغبين.** في 16 دولة منها مصر، ينوي 85.4% من الطلاب التبرع وتبرع 22.7%، وأكثر الأسباب شيوعًا أن أحدًا لم يطلب منهم (Eltewacy et al., 2024).
- **حملات كثيرة بلا تنسيق كافٍ.** 8,373 حملة في نصف سنة جمعت 194,522 كيسًا (زيدان، 2026)، أي نحو 23 كيسًا للحملة وفق حسابنا. نداء يحوّل النقص المتوقع إلى [خطة حملة](docs/08-coordinated-campaigns.md): أي فصائل، وكم متبرعًا، ومتى.
- **المتبرع لا يُتابَع.** من 37 دراسة عن تطبيقات التبرع، تناولت 8.8% فقط الاحتفاظ بالمتبرع (Li et al., 2023). نداء يخبره بأثر تبرعه ويذكّره بموعد عودته.

## مجتمعات الجامعات: القلب

**نداء يكبر بمجتمع طلابي في كل جامعة، وليس بالإعلانات.** المجتمع ينظم الحملات ويدعو الناس، وكل متطوع يحصل على لقب وسجل بحملاته الفعلية.

| عضو | سفير | منظّم حملات | قائد مجتمع |
| --- | --- | --- | --- |
| يحضر ويدعو أصحابه | ينشر الحملة ويستقبل المتبرعين | ينسق مع بنك الدم | يقود جامعته لعام دراسي |

![مجتمعات الجامعات في تطبيق المتبرع](docs/screenshots/app/donor-community.png)

إنشاء المجتمع والانضمام والأدوار والنقاط تعمل على الخادم، ويراجع إنسان كل مجتمع جديد. المجتمعات الظاهرة أمثلة. النقاط على الحضور والتطوع، **وليست مقابلًا للدم** (قانون رقم 8، 2021). التفاصيل في [مجتمعات نداء](docs/12-communities.md).

## الذكاء الاصطناعي

| الخطوة | ماذا تفعل؟ | الحالة |
| --- | --- | --- |
| توقع النقص | تقدّر احتياج كل فصيلة في كل بنك دم خلال 7 أيام | تعمل على بيانات اصطناعية لمصر |
| النقل بين بنوك الدم | تقترح نقل الفائض إلى أقرب بنك ناقص، دون أن ينزل البنك المعطي عن احتياجه المتوقع | تعمل في [`model/`](model/README.md)، ولم تدخل التطبيق بعد |
| ترتيب المتبرعين | تستبعد غير المناسب بقواعد ثابتة، ثم ترتب الباقي باحتمال الموافقة | تعمل على بيانات اصطناعية لمصر |
| مكالمة الطوارئ | ترن لمن **وافق مسبقًا** ولم يرد على الإشعار في الحالات الحرجة | محاكاة داخل التطبيق: نص ثابت بصوت الهاتف |
| وكيل صوتي يتحدث | يسمع رد المتبرع ويكمل الحوار | مخطط، ولا يتصل نداء برقم أحد اليوم |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/diagrams/transfers-dark.svg">
  <img src="docs/images/diagrams/transfers-light.svg" alt="نتيجة اقتراح النقل بين بنوك الدم على بيانات اصطناعية: 6,492 كيسًا غير متوفر بلا نقل، و5,872 مع اقتراح أسبوعي" width="100%">
</picture>

| اختبار الموديلات | البيانات | طريقة بسيطة | موديل نداء |
| --- | --- | --- | --- |
| خطأ توقع 7 أيام (الأقل أفضل) | ماليزيا، تبرعات **حقيقية** | 18.7% | **16.8%** |
| توقع عودة المتبرع، AUC | تايوان، 748 متبرعًا **حقيقيًا** | 0.70 | **0.74** |
| توقع قبول النداء، AUC | مصر، بيانات **اصطناعية** | 0.56 | **0.76** |

لم نجد بيانات مصرية مفتوحة على مستوى السجل، فاختبرنا الطريقة على بيانات أجنبية حقيقية، ودرّبنا أوزان العرض على بيانات اصطناعية **لا تصف الواقع المصري**. التفاصيل في [البيانات والموديل](docs/04-data-and-model.md) و[الإحصائيات](docs/05-statistics.md).

## حالات الاستخدام

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/diagrams/use-cases-dark.svg">
  <img src="docs/images/diagrams/use-cases-light.svg" alt="حالات الاستخدام: متبرع جديد ومنتظم، ومنظم، وسفير، وجامعة، وبنك دم، وحالة طارئة، وحالة كل جزء" width="100%">
</picture>

## التجربة قبل نداء ومعه

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/diagrams/experience-dark.svg">
  <img src="docs/images/diagrams/experience-light.svg" alt="التجربة قبل نداء ومعه للشخص الجديد وللمنظمات" width="100%">
</picture>

## نداء بالصور

**الخريطة هي الشاشة الرئيسية**

![الخريطة والبحث والطريق](docs/screenshots/app/donor-map.png)

**بنك الدم يتوقع النقص ويرسل النداء**

![توقع ونداء وترتيب وردود](docs/screenshots/app/call-1.png)

**المتبرع يراجع نفسه ويحجز**

![النداء والمراجعة والحجز](docs/screenshots/app/call-2.png)

**أول مرة تتبرع وأنت أمام الحملة: كود واسم فقط**

![تسجيل سريع](docs/screenshots/app/donor-quick.png)

**المنظم ينشر موقعه بضغطة ويسجل الحضور بلا ورق**

![تطبيق المنظمين](docs/screenshots/app/organiser-1.png)

**حالة حرجة: مكالمة داخل التطبيق (محاكاة)**

![مكالمة الطوارئ](docs/screenshots/app/emergency-call.png)

كل الشاشات بالترتيب، ومعها واتساب ولوحة بنك الدم وصفحة التعريف، في [رحلة نداء كاملة](docs/06-end-to-end.md).

**الأتمتة على n8n**

| طلب دم ومطابقة بالموديل | حملة قريبة منك |
| --- | --- |
| ![مطابقة](n8n/screenshots/02-blood-request-matching.png) | ![حملة](n8n/screenshots/05-campaign-near-you.png) |
| **توقع النقص يوميًا** | **الإشعارات بالمسافة (محاكاة)** |
| ![توقع](n8n/screenshots/04-shortage-forecast.png) | ![إشعارات](n8n/screenshots/05-notifications-table.png) |

## حماية بيانات المتبرعين

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/diagrams/security-dark.svg">
  <img src="docs/images/diagrams/security-light.svg" alt="مسار البيانات والبروتوكولات والتشفير وما لا نحفظه والمخطط" width="100%">
</picture>

لا يوجد نظام بلا مخاطر، ولذلك نقلل ما نحفظه من الأساس، ونغلق القاعدة على باب واحد. لا نستقبل متبرعين حقيقيين قبل تنفيذ الجزء المخطط. التفاصيل القانونية والتقنية في [الأمان والصلاحيات](docs/10-security-and-access.md).

## خارطة الطريق

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/diagrams/roadmap-dark.svg">
  <img src="docs/images/diagrams/roadmap-light.svg" alt="خارطة الطريق: APK، ثم اختبار وشراكة، ثم WhatsApp API، ثم المتاجر، ثم مكالمات الذكاء الاصطناعي" width="100%">
</picture>

شروط الانتقال بين المراحل، وحدود النموذج الحالي، في [الحدود والخطة](docs/07-limits-and-roadmap.md).

## التجربة والتنزيل

| ماذا؟ | كيف؟ |
| --- | --- |
| تطبيق المتبرع | نزّل [`nidaa-2.4.1.apk`](android-app/dist/nidaa-2.4.1.apk)، أندرويد 7 أو أحدث |
| تطبيق المنظمين | نزّل [`nidaa-organizer-1.3.2.apk`](organizer-app/dist/nidaa-organizer-1.3.2.apk)، ثم «جرّب من غير كود» |
| بلا هاتف أندرويد | نزّل المستودع وافتح `prototype/index.html` في المتصفح |
| بوستات الحملات | افتح `campaign-posts/index.html` في المتصفح |

<details>
<summary><b>للمطورين: تشغيل الخادم والموديلات</b></summary>

<div dir="ltr">

```bash
# خادم واتساب ولوحة بنك الدم: http://localhost:3000/admin
cd whatsapp-bot        # Node.js 22.13+
cp .env.example .env   # اكتب ADMIN_TOKEN من 16 حرفًا أو أكثر
npm test && npm start

# الموديلات واقتراح النقل
cd model
node --test
node replay-transfers.mjs

# صفحة التعريف، من المجلد الرئيسي
npm install && npm run dev
```

</div>

</details>

## المستندات

| المستند | المحتوى |
| --- | --- |
| [المشكلة والبحث](docs/01-problem-and-research.md) | الأرقام والدراسات وما جُرّب من قبل |
| [إثبات الفكرة](docs/02-proof-of-concept.md) | ما يعمل الآن، وسيناريو العرض |
| [المعمارية](docs/03-architecture.md) | المكونات والقرارات |
| [البيانات والموديل](docs/04-data-and-model.md) · [الإحصائيات](docs/05-statistics.md) | المصادر والنتائج والرسوم |
| [رحلة نداء كاملة](docs/06-end-to-end.md) | كل الشاشات بالترتيب |
| [الحدود والخطة](docs/07-limits-and-roadmap.md) | ما ينقصنا ومراحل التنفيذ |
| [تنسيق الحملات](docs/08-coordinated-campaigns.md) · [مجتمعات نداء](docs/12-communities.md) | العمل مع الجامعات |
| [المنتج ونموذج العمل](docs/09-product-and-business.md) | السفراء والنقاط والتمويل |
| [الأمان والصلاحيات](docs/10-security-and-access.md) · [ربط الجهات](docs/11-institution-api.md) | الحماية وواجهة API المقترحة |
| [المراجع](docs/references.md) | بأسلوب APA 7 |

<details>
<summary><b>محتويات المستودع</b></summary>

| المسار | المحتوى |
| --- | --- |
| [`android-app/`](android-app/README.md) · [`organizer-app/`](organizer-app/README.md) | سورس التطبيقين وملفات الـ APK |
| [`n8n/`](n8n/README.md) | 13 مسار عمل جاهزة للاستيراد، وملف قاعدة Supabase، مع الصور |
| [`model/`](model/README.md) · [`data/`](data/README.md) | الموديلات والبيانات والاختبارات |
| [`whatsapp-bot/`](whatsapp-bot/README.md) | خادم المحادثة ولوحة بنك الدم |
| [`campaign-posts/`](campaign-posts/README.md) · [`prototype/`](prototype/index.html) | أداة البوستات، والتطبيق في المتصفح |
| `src/` و`public/` و`index.html` | صفحة التعريف: React وTypeScript وVite وthree.js |

</details>

## الفريق

<p align="center">
  <a href="https://github.com/alsonbaty"><img src="docs/images/team/muhammad.png" alt="محمد عبد الحميد، فريق نداء" width="240"></a>
  <a href="https://github.com/mohamedwaell"><img src="docs/images/team/mohamed-wael.png" alt="محمد وائل، فريق نداء" width="240"></a>
</p>

</div>
