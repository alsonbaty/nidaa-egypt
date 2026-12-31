# تطبيق نداء لأندرويد

`dist/nidaa-1.0.0.apk` (أقل من 300 كيلوبايت، أندرويد 7 فأحدث). التطبيق هو البروتوتايب نفسه داخل WebView، ويعمل كاملًا بلا إنترنت.

## ماذا يثبت

| الخطوة | داخل التطبيق |
| --- | --- |
| 1. توقع النقص | موديل Poisson regression يتوقع احتياج 7 أيام لكل فصيلة |
| 2. إرسال النداء | القواعد الطبية تستبعد أولًا، ثم موديل logistic regression يرتب المتبرعين ويقترح كم واحدًا نكلم |
| 3. رد المتبرع | مراجعة ذاتية ثم حجز ميعاد |
| 4. تأكيد التبرع | بنك الدم يؤكد، والمتبرع تصله رسالة شكر |
| 5. التذكير | بعد 84 يومًا للرجال أو 112 للسيدات (World Health Organization [WHO], 2012) |

## حدوده الآن

- المتبرعون والمخزون وردود المتبرعين الآخرين **محاكاة**، ولا يوجد اتصال بسيرفر أو واتساب.
- الموديلان متدربان على **داتا اصطناعية**، فالنسب للعرض ولا تصف مصر.
- التطبيق لا يطلب أي صلاحية، حتى الإنترنت. ما يكتبه المستخدم يبقى على جهازه.

## الملفات

| المسار | المحتوى |
| --- | --- |
| `web/index.html` | الواجهة والمحاكاة |
| `web/model/` | الموديلان والأوزان، نسخة من `../model/` |
| `web/fonts/` | Alexandria وIBM Plex Sans Arabic برخصة SIL OFL |
| `app/src/main/` | مشروع أندرويد: `MainActivity.java` والأيقونة والـ manifest |
| `tools/build-web.mjs` | يجمع `web/` في ملف واحد داخل `assets/` |
| `screenshots/` | صور التجربة من أول النداء إلى التذكير، ومجمّعة في `n-to-n.png` |

## البناء

على Ubuntu 24.04 مع Node 22 وJDK 17 أو 21:

```bash
sudo apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java zip
KEYSTORE=/path/nidaa-release.jks KEYSTORE_PASS_FILE=/path/keystore.pass ./build.sh
```

للإصدار التالي: `VERSION_NAME=1.1.0 VERSION_CODE=2`، وبنفس المفتاح حتى يتحدث التطبيق فوق القديم. **ملف المفتاح وكلمة السر لا يُرفعان على GitHub.**

## وضعه على اللاندنج بيج

ضع الـ APK في `public/` ثم:

```html
<a href="/nidaa-1.0.0.apk" download>حمّل نداء لأندرويد</a>
```

عند التثبيت يطلب أندرويد السماح بالتثبيت من المتصفح، وقد يظهر تنبيه Play Protect لأن التطبيق ليس على Google Play.

## المرجع

World Health Organization. (2012). *Blood donor selection: Guidelines on assessing donor suitability for blood donation*.
