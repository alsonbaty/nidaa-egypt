import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  ArrowUp,
  Globe2,
  Play,
  Menu,
  X,
  Activity,
  Download,
  ShieldCheck,
  LockKeyhole,
  BellRing,
  ClipboardCheck,
  Copy,
  HeartHandshake,
  Hospital,
} from "lucide-react";
import {
  m as motion,
  LazyMotion,
  domAnimation,
  MotionConfig,
  useReducedMotion,
} from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import "@fontsource-variable/manrope";
import "@fontsource-variable/readex-pro";
import "./style.css";
import { Journey, Explorer, AppPreview } from "./Experience";

gsap.registerPlugin(ScrollTrigger);
export type Tr = (en: string, ar: string) => string;
const sections = [
  "mission",
  "how",
  "network",
  "donors",
  "hospitals",
  "download",
];
function Logo({ t }: { t: Tr }) {
  return (
    <a className="brand" href="#home" dir="ltr">
      <img src="/mark.svg" alt="" width="34" height="40" />
      {t("Nidaa", "نداء")}
    </a>
  );
}

function useEffects(ar: boolean) {
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    const lenis = new Lenis({
      anchors: true,
      lerp: 0.135,
      autoRaf: true,
      prevent: (el) => el.tagName === "DIALOG",
    });
    lenis.on("scroll", ScrollTrigger.update);
    const ctx = gsap.context(() => {
      gsap.utils
        .toArray<HTMLElement>(".reveal")
        .forEach((el) =>
          gsap.from(el, {
            opacity: 0,
            y: 30,
            duration: 0.78,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 93%" },
          }),
        );
      gsap.to(".storyPic", {
        yPercent: 12,
        ease: "none",
        scrollTrigger: {
          trigger: "#story",
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      });
      gsap.to(".heroCopy", {
        yPercent: -9,
        opacity: 0.22,
        ease: "none",
        scrollTrigger: {
          trigger: ".track",
          start: "top top",
          end: "bottom bottom",
          scrub: true,
        },
      });
    });
    gsap.from(".device", {
      rotate: 7,
      y: 60,
      scrollTrigger: {
        trigger: "#download",
        start: "top bottom",
        end: "center center",
        scrub: true,
      },
    });
    const cursor = document.querySelector<HTMLElement>(".pointer")!;
    let current: HTMLElement | null = null;
    function move(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      const hover = (e.target as HTMLElement).closest("a,button,summary");
      const el = hover?.classList.contains("magnet")
        ? (hover as HTMLElement)
        : null;
      cursor.classList.toggle("over", !!hover);
      gsap.to(cursor, {
        x: e.clientX,
        y: e.clientY,
        opacity: 1,
        duration: 0.25,
        overwrite: true,
      });
      if (current && current !== el)
        gsap.to(current, { x: 0, y: 0, overwrite: true });
      current = el;
      if (el) {
        const rect = el.getBoundingClientRect();
        gsap.to(el, {
          x: (e.clientX - rect.left - rect.width / 2) * 0.08,
          y: (e.clientY - rect.top - rect.height / 2) * 0.16,
          duration: 0.25,
          overwrite: true,
        });
      }
    }
    window.addEventListener("pointermove", move);
    return () => {
      window.removeEventListener("pointermove", move);
      lenis.destroy();
      ctx.revert();
    };
  }, [ar, reduce]);
  useEffect(() => {
    if (reduce || navigator.hardwareConcurrency < 4) return;
    let clean: (() => void) | undefined,
      alive = true;
    import("./scene")
      .then(({ mount }) => {
        if (alive) clean = mount(document.querySelector(".gem")!);
      })
      .catch(() => {});
    return () => {
      alive = false;
      clean?.();
    };
  }, [reduce]);
}
function App() {
  const [ar, setAr] = useState(
    () =>
      // Arabic first: English only for a visitor who chose it here
      localStorage.getItem("nidaa-language") !== "en",
  );
  const t: Tr = (en, arabic) => (ar ? arabic : en);
  const [menu, setMenu] = useState(false),
    [scrolled, setScrolled] = useState(false);
  const [modal, show] = useState(""),
    [time, setTime] = useState(0),
    [group, setGroup] = useState("A+");
  const [compare, setCompare] = useState(1),
    [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const labels = ar
    ? [
        "عن نداء",
        "كيف يعمل",
        "الشبكة",
        "للمتبرعين",
        "للمستشفيات",
        "حمّل التطبيق",
      ]
    : [
        "Our Mission",
        "How It Works",
        "Network",
        "For Donors",
        "For Hospitals",
        "Get the App",
      ];
  const film = (start = 0) => {
    setTime(start);
    show("film");
  };
  useEffects(ar);
  useEffect(() => {
    document.documentElement.lang = ar ? "ar" : "en";
    document.documentElement.dir = ar ? "rtl" : "ltr";
    document.title = ar
      ? "نداء | شبكة الطوارئ للتبرع بالدم"
      : "Nidaa | Emergency Blood Donation Network";
    const update = () => setScrolled(scrollY > 48);
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    update();
    window.addEventListener("scroll", update);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("keydown", escape);
    };
  }, [ar]);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
    setCopied(false);
  }, [modal]);
  const policies = {
    privacy: [
      t("Privacy Policy", "سياسة الخصوصية"),
      t(
        "This introduction stores your language preference in this browser. Blood group selections and the app demo stay in memory only. This site does not accept medical records or enroll donors. External sharing services have their own privacy policies.",
        "يحفظ الموقع اختيار اللغة في المتصفح فقط. لا نحفظ اختيار الفصيلة أو إعدادات العرض التجريبي بعد إعادة التحميل. لا يستقبل الموقع سجلات طبية أو يسجّل متبرعين. تخضع خدمات المشاركة الخارجية لسياساتها الخاصة.",
      ),
    ],
    terms: [
      t("Terms & Conditions", "الشروط والأحكام"),
      t(
        "This is an informational site. All requests and profiles shown are illustrations. No emergency requests are processed here. Nidaa cannot guarantee blood availability, eligibility, or a successful transfusion. Qualified clinicians are responsible for final decisions.",
        "هذا موقع تعريفي. كل الطلبات والملفات المعروضة أمثلة توضيحية. لا نستقبل حالات الطوارئ هنا. لا تضمن نداء توافر الدم أو أهلية المتبرع أو نجاح نقل الدم. القرار النهائي للفريق الطبي المختص.",
      ),
    ],
    contact: [
      t("Contact Nidaa", "تواصل مع نداء"),
      t(
        "Official contact channels are pending publication. This website cannot receive blood requests or personal medical information.",
        "سيتم نشر قنوات التواصل الرسمية عند توفرها. لا يستقبل هذا الموقع طلبات الدم أو البيانات الطبية.",
      ),
    ],
    partner: [
      t("Partner with Nidaa", "شراكة مع نداء"),
      t(
        "For hospitals, blood banks and healthcare organizations. Partner applications are not open yet. Save this introduction for your team.",
        "للمستشفيات وبنوك الدم والمؤسسات الصحية. طلبات الشراكة لم تُفتح بعد. يمكنك نسخ نبذة عن نداء لفريقك.",
      ),
    ],
  };
  const policy = policies[modal as keyof typeof policies];
  const link = location.origin + location.pathname;
  const shareText =
    t(
      "Nidaa connects authorized healthcare organizations with nearby registered blood donors.",
      "تربط نداء الجهات الطبية المعتمدة بالمتبرعين بالدم المسجلين بالقرب منها.",
    ) +
    " " +
    link;
  const comparison = compare
    ? [
        t("One verified request", "طلب واحد معتمد"),
        t("Focused matching", "مطابقة موجّهة"),
        t("Opted-in donors notified", "إخطار من وافقوا على التنبيهات"),
      ]
    : [
        t("Calls and public posts", "مكالمات ومنشورات عامة"),
        t("Manual follow-up", "متابعة يدوية"),
        t("Uncertain reach", "وصول غير مؤكد"),
      ];
  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <div dir={ar ? "rtl" : "ltr"}>
          <a href="#mission" className="skip">
            {t("Skip to content", "انتقل للمحتوى")}
          </a>
          <div className="pointer" />
          <header
            className={scrolled || menu ? "solid" : ""}
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("a")) setMenu(false);
            }}
          >
            <Logo t={t} />
            <nav
              aria-label={t("Navigation", "التنقل")}
              className={menu ? "open" : ""}
            >
              {sections.map((id, i) => (
                <a key={id} href={"#" + id}>
                  {labels[i]}
                </a>
              ))}
            </nav>
            <div className="flex items-center gap-6">
              <button
                className="lang"
                onClick={() => {
                  localStorage.setItem("nidaa-language", ar ? "en" : "ar");
                  setAr(!ar);
                  setMenu(false);
                }}
              >
                <Globe2 size={17} />
                {ar ? "English" : "العربية"}
              </button>
              <a className="pill outlineBtn appLink magnet" href="#download">
                {labels[5]}
                <Download size={16} />
              </a>
              <button
                className="menu"
                aria-label={t("Menu", "القائمة")}
                aria-expanded={menu}
                onClick={() => setMenu(!menu)}
              >
                {menu ? <X /> : <Menu />}
              </button>
            </div>
          </header>
          <main>
            <div className="track" id="home">
              <section className="hero">
                <div className="gem" aria-hidden="true">
                  <img src="/ruby.webp" alt="" />
                </div>
                <div className="heroCopy">
                  <div className="eyebrow">
                    <Activity size={23} />
                    {t("Emergency blood network", "شبكة الطوارئ للتبرع بالدم")}
                  </div>
                  <h1 key={String(ar)}>
                    <span>{t("Every Second Counts.", "كل ثانية مهمة.")}</span>
                    <span>
                      {t("Every Drop", "كل قطرة")}{" "}
                      <em>{t("Matters.", "تصنع فرقًا.")}</em>
                    </span>
                  </h1>
                  <p>
                    {t(
                      "Connecting hospitals with eligible blood donors through intelligent emergency response. Because when lives are at stake, every second matters.",
                      "نربط المستشفيات بالمتبرعين المؤهلين عبر نظام ذكي للاستجابة للطوارئ. حين تكون حياة إنسان على المحك، كل ثانية تفرق.",
                    )}
                  </p>
                  <div className="actions">
                    <a href="#donors" className="pill red magnet">
                      {t("Become a Donor", "انضم كمتبرع")}
                      <ArrowUpRight size={19} />
                    </a>
                    <a className="pill outlineBtn" href="#mission">
                      {t("Explore Our Mission", "اكتشف رسالتنا")}
                      <ArrowDown size={17} />
                    </a>
                  </div>
                </div>
                <div className="base">
                  <a href="#mission" className="flex items-center gap-3">
                    <i>
                      <ArrowDown size={16} />
                    </i>
                    {t("Scroll to explore", "مرّر للاستكشاف")}
                  </a>
                  <button onClick={() => film()}>
                    <span className="trailer">
                      <Play size={14} fill="white" />
                    </span>
                    <span>
                      {t("Watch the film", "شاهد الفيلم")}
                      <small>00:45</small>
                    </span>
                  </button>
                </div>
              </section>
            </div>
            <section className="paper pad split" id="mission">
              <div className="reveal">
                <div className="kicker">{labels[0]}</div>
                <h2>
                  {t(
                    "When an Emergency Happens, Waiting Is Not an Option.",
                    "وقت الطوارئ، الانتظار مش اختيار.",
                  )}
                </h2>
                <p>
                  {t(
                    "When a blood bank runs low or a hospital faces a sudden emergency, calling one person at a time can take too long. A nearby donor may never hear that their blood type is needed.",
                    "عند نقص مخزون الدم أو وصول حالة طارئة، قد تطول رحلة البحث بالمكالمات الفردية، وقد لا يعرف متبرع قريب أن فصيلته مطلوبة.",
                  )}
                </p>
              </div>
              <div className="compare reveal">
                <div className="switch">
                  {[
                    t("Traditional", "الطريقة التقليدية"),
                    t("With Nidaa", "مع نداء"),
                  ].map((name, i) => (
                    <button
                      key={name}
                      aria-pressed={compare === i}
                      onClick={() => setCompare(i)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <div aria-live="polite">
                  {comparison.map((item, i) => (
                    <motion.div
                      className="compareRow"
                      key={item}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                    >
                      <small>0{i + 1}</small>
                      {item}
                    </motion.div>
                  ))}
                </div>
                <div key={compare} className="metrics">
                  {[
                    t("Response time", "زمن الاستجابة"),
                    t("Donors reached", "المتبرعون المستهدفون"),
                  ].map((name) => (
                    <div key={name}>
                      <strong>—</strong>
                      {name}
                    </div>
                  ))}
                </div>
                <small>
                  {t(
                    "Verified performance figures pending.",
                    "في انتظار بيانات أداء موثّقة.",
                  )}
                </small>
              </div>
            </section>
            <Journey t={t} />
            <Explorer t={t} group={group} setGroup={setGroup} />
            <section className="sides" id="donors">
              {[HeartHandshake, Hospital].map((Icon, i) => (
                <article key={i} id={i ? "hospitals" : undefined}>
                  <Icon size={36} />
                  <div className="kicker">{labels[i + 3]}</div>
                  <h2>
                    {i
                      ? t(
                          "Find the Right Donors When Every Second Matters.",
                          "اعثر على المتبرعين المناسبين في الوقت الحاسم.",
                        )
                      : t(
                          "Your Blood Type Could Be Someone’s Second Chance.",
                          "فصيلة دمك قد تكون فرصة ثانية لشخص آخر.",
                        )}
                  </h2>
                  <p>
                    {i
                      ? t(
                          "Submit urgent requests, reach matching registered donors, manage notifications and track responses in one place during shortages.",
                          "أرسل الطلبات العاجلة للمتبرعين المسجلين المطابقين وتابع التنبيهات والردود من مكان واحد عند نقص المخزون.",
                        )
                      : t(
                          "Register with your blood type and location. Choose which alerts to receive, decide whether to respond and coordinate directly with the facility.",
                          "سجّل فصيلة دمك ومنطقتك وحدد التنبيهات التي تريد استقبالها. لك حرية الاستجابة والتنسيق مباشرة مع الجهة الصحية.",
                        )}
                  </p>
                  {i ? (
                    <button
                      className="pill outlineBtn magnet"
                      onClick={() => show("partner")}
                    >
                      {t("Partner With Us", "كن شريكًا")}
                      <ArrowUpRight />
                    </button>
                  ) : (
                    <a className="pill red magnet" href="#download">
                      {t("Join the Donor Network", "انضم لشبكة المتبرعين")}
                      <ArrowDown />
                    </a>
                  )}
                </article>
              ))}
            </section>
            <AppPreview t={t} />
            <section className="film" id="story">
              <div className="storyPic" />
              <div className="reveal">
                <div className="eyebrow">
                  {t("A Nidaa film  /  00:45", "فيلم نداء  /  00:45")}
                </div>
                <h2>
                  {t(
                    "Somewhere, Someone Is Waiting for Your Help.",
                    "في مكان ما، شخص ينتظر مساعدتك.",
                  )}
                </h2>
                <p>
                  {t(
                    "A father waits outside a hospital room. Across town, a young man sees an alert and steps out into the rain.",
                    "أب ينتظر أمام غرفة بالمستشفى. وفي الطرف الآخر من المدينة، شاب يقرأ إشعارًا ويخرج تحت المطر.",
                  )}
                </p>
                <button className="pill red" onClick={() => film()}>
                  <Play size={16} fill="currentColor" />
                  {t("Watch the film", "شاهد الفيلم")}
                </button>
                <div className="chapters">
                  {[0, 15, 29, 36].map((v, i) => (
                    <button key={v} onClick={() => film(v)}>
                      <img
                        loading="lazy"
                        src={"/" + [7, 17, 33, 39][i] + ".webp"}
                        alt=""
                      />
                      <span>
                        {
                          (ar
                            ? ["الانتظار", "الإشعار", "التبرع", "اللقاء"]
                            : ["The wait", "The alert", "Donation", "Reunion"])[
                            i
                          ]
                        }
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
            <section className="paper pad split" id="trust">
              <div>
                <div className="kicker">
                  {t("Trust & security", "الثقة والأمان")}
                </div>
                <h2>
                  {t(
                    "People first. At every step.",
                    "الإنسان أولًا. في كل خطوة.",
                  )}
                </h2>
              </div>
              <div>
                {[
                  [
                    t("Privacy & consent", "الخصوصية والموافقة"),
                    t(
                      "Donors choose to register and can decide when to be available. Only information needed to coordinate a request should be shared.",
                      "التسجيل اختياري ويحدد المتبرع وقت توفره. تقتصر مشاركة البيانات على ما يلزم لتنسيق الطلب.",
                    ),
                  ],
                  [
                    t("Authorized access", "الوصول المعتمد"),
                    t(
                      "Requests are reserved for authorized hospitals, blood banks and healthcare organizations. Confirm the facility before sharing any information.",
                      "تقتصر الطلبات على المستشفيات وبنوك الدم والجهات الصحية المعتمدة. تأكد من هوية الجهة قبل مشاركة أي معلومات.",
                    ),
                  ],
                  [
                    t("Responsible communication", "تواصل آمن ومسؤول"),
                    t(
                      "WhatsApp alerts require consent and an authorized Business integration. Keep sensitive information out of messages and use the facility’s secure channels.",
                      "تنبيهات واتساب تتطلب الموافقة وتكاملًا معتمدًا لحسابات الأعمال. تجنّب مشاركة البيانات الحساسة في الرسائل واستخدم قنوات المنشأة الآمنة.",
                    ),
                  ],
                  [
                    t("Medical screening", "الفحص الطبي"),
                    t(
                      "An alert is an invitation only. Qualified professionals confirm eligibility and compatibility. Blood availability and successful transfusion are never guaranteed.",
                      "الإشعار دعوة فقط. يحدد الفريق الطبي المختص الأهلية والتوافق. لا يمكن ضمان توافر الدم أو نجاح نقل الدم.",
                    ),
                  ],
                ].map(([q, a], i) => {
                  const Icon = [
                    LockKeyhole,
                    ShieldCheck,
                    BellRing,
                    ClipboardCheck,
                  ][i];
                  return (
                    <details key={q} open={i === 0}>
                      <summary>
                        <Icon />
                        {q}
                      </summary>
                      <p>{a}</p>
                    </details>
                  );
                })}
              </div>
            </section>
          </main>
          <footer>
            <div className="flex items-center justify-between">
              <Logo t={t} />
              <a
                className="up"
                href="#home"
                aria-label={t("Back to top", "إلى الأعلى")}
              >
                <ArrowUp />
              </a>
            </div>
            <h2>
              {t("Be Someone’s Reason to Hope.", "كن سببًا في أمل إنسان.")}
            </h2>
            <div className="links">
              {sections.map((s, i) => (
                <a key={s} href={"#" + s}>
                  {labels[i]}
                </a>
              ))}
              {["contact", "privacy", "terms"].map((s, i) => (
                <button key={s} onClick={() => show(s)}>
                  {
                    [
                      t("Contact", "تواصل معنا"),
                      policies.privacy[0],
                      policies.terms[0],
                    ][i]
                  }
                </button>
              ))}
            </div>
            <div className="links border-t border-white/15 pt-7 mt-10">
              <span>© {t("Nidaa", "نداء")}</span>
              <span>{t("Share on", "شارك على")}</span>
              {Object.entries({
                WhatsApp: "https://wa.me/?text=",
                LinkedIn:
                  "https://www.linkedin.com/sharing/share-offsite/?url=",
                X: "https://twitter.com/intent/tweet?url=",
              }).map(([name, url]) => (
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  key={name}
                  href={
                    url +
                    encodeURIComponent(name === "WhatsApp" ? shareText : link)
                  }
                >
                  {ar
                    ? { WhatsApp: "واتساب", LinkedIn: "لينكدإن", X: "إكس" }[
                        name
                      ]
                    : name}{" "}
                  ↗
                </a>
              ))}
            </div>
          </footer>
          <dialog
            ref={dialog}
            data-lenis-prevent=""
            aria-label={policy?.[0] || t("Nidaa film", "فيلم نداء")}
            onClose={() => show("")}
            onClick={(e) => {
              if (e.target === dialog.current) show("");
            }}
          >
            <button
              className="close"
              aria-label={t("Close", "إغلاق")}
              onClick={() => show("")}
            >
              <X />
            </button>
            {modal === "film" ? (
              <video
                controls
                autoPlay
                playsInline
                src="/nidaa.mp4"
                onLoadedMetadata={(e) => {
                  e.currentTarget.currentTime = time;
                }}
              />
            ) : (
              policy && (
                <div className="policy">
                  <h3>{policy[0]}</h3>
                  <p>{policy[1]}</p>
                  {modal === "partner" && (
                    <button
                      className="pill red"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(shareText);
                          setCopied(true);
                        } catch {
                          prompt(policy[0], shareText);
                        }
                      }}
                    >
                      <Copy size={17} />
                      {copied
                        ? t("Copied", "تم النسخ")
                        : t("Copy introduction", "انسخ النبذة")}
                    </button>
                  )}
                </div>
              )
            )}
          </dialog>
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
