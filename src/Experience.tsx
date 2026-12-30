import { useState, useEffect, useRef } from "react";
import { m as motion } from "framer-motion";
import {
  Hospital,
  ScanLine,
  BellRing,
  HeartHandshake,
  ArrowUpRight,
  MapPin,
  MessageCircle,
  UserRound,
  History,
  SlidersHorizontal,
  Droplet,
  Plus,
  Smartphone,
} from "lucide-react";
import type { Tr } from "./main";

const groups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const locations = [
  [15, 51],
  [38, 51],
  [68, 19],
  [77, 49],
  [63, 81],
  [87, 76],
  [46, 15],
  [21, 84],
  [90, 25],
];
const lines = [
  [0, 1],
  [1, 2],
  [1, 3],
  [1, 4],
  [2, 8],
  [3, 5],
  [4, 5],
  [1, 6],
  [1, 7],
];
function Network({ t, stage }: { t: Tr; stage: number }) {
  const [hover, pick] = useState<number | null>(null);
  const names = [
    t("Hospital", "المستشفى"),
    "Nidaa",
    "A+",
    "A+",
    "A+",
    t("Facility", "المركز"),
    "B-",
    "O+",
    "AB+",
  ];
  const selected = hover ?? [0, 1, 2, 5][stage];
  const info = [
    t("Requesting hospital", "المستشفى صاحب الطلب"),
    t("Matching service", "خدمة المطابقة"),
    ...Array(3).fill(t("Potential donor", "متبرع محتمل")),
    t("Screening facility", "مركز الفحص"),
  ];
  return (
    <div
      className="mapBox"
      data-stage={stage}
      onPointerMove={(e) => {
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const b = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty(
          "--tilt",
          ((e.clientX - b.left - b.width / 2) / b.width) * 10 + "deg",
        );
      }}
    >
      <div className="map">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {lines.map(([a, b], i) => {
            const path =
              "M" +
              locations[a].join(" ") +
              " Q" +
              (locations[a][0] + locations[b][0]) / 2 +
              " " +
              ((locations[a][1] + locations[b][1]) / 2 - 12) +
              " " +
              locations[b].join(" ");
            const lit =
              i === 0
                ? stage >= 1
                : i < 4
                  ? stage >= 2
                  : i === 5
                    ? stage === 3
                    : false;
            return (
              <g key={b + "-" + a} opacity={lit ? 1 : 0.22}>
                <path
                  d={path}
                  fill="none"
                  stroke={lit ? "#ff455d" : "#cdc7c9"}
                  strokeWidth=".35"
                  strokeDasharray={lit ? "" : "1 1"}
                />
                {lit && (
                  <circle r=".8" fill="#fff">
                    <animateMotion
                      dur={1.4 + i * 0.12 + "s"}
                      path={path}
                      repeatCount="indefinite"
                    />
                  </circle>
                )}
              </g>
            );
          })}
        </svg>
        {locations.map(([x, y], i) => (
          <button
            type="button"
            key={i}
            className={
              (i === selected ? "selected " : "") +
              (i === 0 ||
              (stage >= 1 && i === 1) ||
              (stage >= 2 && i < 5) ||
              (stage === 3 && i === 5)
                ? "lit"
                : "")
            }
            style={{ left: x + "%", top: y + "%" }}
            aria-label={
              names[i] + " " + (info[i] || t("Other group", "فصيلة أخرى"))
            }
            onPointerEnter={() => pick(i)}
            onFocus={() => pick(i)}
            onBlur={() => pick(null)}
            onPointerLeave={() => pick(null)}
            onClick={() => pick(i)}
          >
            {i === 0 || i === 5 ? (
              <Hospital />
            ) : i === 1 ? (
              <img src="/mark.svg" alt="Nidaa" />
            ) : (
              <bdi>{names[i]}</bdi>
            )}
          </button>
        ))}
      </div>
      <div className="mapInfo" aria-live="polite">
        <span>
          {info[selected] || t("Outside this request", "خارج هذا الطلب")}
        </span>
        <bdi>{names[selected]}</bdi>
      </div>
    </div>
  );
}
export function Journey({ t }: { t: Tr }) {
  const [stage, set] = useState(0);
  const [demo, run] = useState(0);
  useEffect(() => {
    if (demo === 0 || demo === 3) return;
    const timer = setTimeout(() => run(demo + 1), 1000);
    return () => clearTimeout(timer);
  }, [demo]);
  const host = useRef<HTMLElement>(null);
  const steps = [
    [
      t("Emergency Request", "طلب عاجل"),
      t(
        "An authorized hospital or blood bank specifies the blood type, units needed, urgency and location.",
        "تحدد الجهة الطبية المعتمدة فصيلة الدم وعدد الوحدات ودرجة الاستعجال والموقع.",
      ),
    ],
    [
      t("Intelligent Matching", "مطابقة ذكية"),
      t(
        "Nidaa filters registered profiles by requested group, proximity, availability and configured screening criteria.",
        "تبحث نداء بين المسجلين حسب الفصيلة المطلوبة والقرب والتوفر ومعايير الفحص المحددة.",
      ),
    ],
    [
      t("Instant Notifications", "تنبيهات فورية"),
      t(
        "Matching donors who opted in receive targeted alerts via authorized WhatsApp Business messaging, subject to its rules.",
        "يتلقى المتبرعون المطابقون الذين وافقوا على التنبيهات رسائل موجهة عبر واتساب للأعمال وفق سياساته ومن خلال تكامل معتمد.",
      ),
    ],
    [
      t("Real-World Impact", "استجابة على الأرض"),
      t(
        "Interested donors coordinate with the facility. Qualified professionals handle final screening and donation arrangements.",
        "يتواصل من يرغب في التبرع مع المنشأة. ويتولى المختصون الفحص النهائي وترتيبات التبرع.",
      ),
    ],
  ];
  useEffect(() => {
    const range = host.current!;
    function scroll() {
      const r = range.getBoundingClientRect();
      if (
        r.top > innerHeight ||
        r.bottom < 0 ||
        matchMedia(
          "(max-width: 850px), (max-height:630px), (prefers-reduced-motion: reduce)",
        ).matches
      )
        return;
      set(
        Math.min(
          3,
          Math.max(0, Math.floor((-r.top / (r.height - innerHeight)) * 4)),
        ),
      );
    }
    window.addEventListener("scroll", scroll);
    scroll();
    return () => window.removeEventListener("scroll", scroll);
  }, []);
  return (
    <>
      <section className="journey" id="how" ref={host}>
        <div className="hold split">
          <div>
            <div className="kicker">{t("How it works", "كيف يعمل")}</div>
            {steps.map(([name, desc], i) => {
              const Icon = [Hospital, ScanLine, BellRing, HeartHandshake][i];
              return (
                <div className="step" key={name}>
                  <button
                    aria-expanded={stage === i}
                    onClick={() => {
                      set(i);
                      if (
                        !matchMedia(
                          "(max-width: 850px), (max-height:630px), (prefers-reduced-motion: reduce)",
                        ).matches
                      ) {
                        const r = host.current!.getBoundingClientRect();
                        window.scrollTo({
                          top:
                            scrollY +
                            r.top +
                            ((r.height - innerHeight) * (i + 0.4)) / 4,
                          behavior: "instant",
                        });
                      }
                    }}
                  >
                    <small>0{i + 1}</small>
                    {name}
                    <Icon />
                  </button>
                  {stage === i && (
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                      {desc}
                    </motion.p>
                  )}
                </div>
              );
            })}
          </div>
          <Network stage={stage} t={t} />
        </div>
      </section>
      <section id="network" className="split pad">
        <div className="reveal">
          <div className="kicker">
            {t("Network simulation", "محاكاة الشبكة")}
          </div>
          <h2>
            {t(
              "One request. Multiple connections.",
              "طلب واحد يصل إلى أكثر من متبرع.",
            )}
          </h2>
          <p>
            {t(
              "Follow an A+ request across an illustrative district. Select a node to see its role. No messages are sent.",
              "تتبّع طلب فصيلة A+ في حي افتراضي. اختر نقطة لتعرف دورها. لا يتم إرسال رسائل فعلية.",
            )}
          </p>
          <button
            className="pill red"
            aria-pressed={demo > 0}
            onClick={() => run(demo ? 0 : 1)}
          >
            {demo
              ? t("Reset simulation", "إعادة الضبط")
              : t("Simulate A+ request", "محاكاة طلب A+")}
            <BellRing />
          </button>
        </div>
        <Network t={t} stage={demo} />
      </section>
    </>
  );
}

export function Explorer({
  t,
  group,
  setGroup,
}: {
  t: Tr;
  group: string;
  setGroup: (s: string) => void;
}) {
  return (
    <section className="paper pad split" id="types">
      <div className="reveal">
        <div className="kicker">
          {t("Blood type explorer", "استكشف الفصائل")}
        </div>
        <h2>
          {t("Eight blood groups. One network.", "ثماني فصائل. شبكة واحدة.")}
        </h2>
        <p aria-live="polite">
          <bdi>{group}</bdi> ·{" "}
          {t(
            "Group " +
              group.slice(0, -1) +
              ", Rh " +
              (group.endsWith("+") ? "positive" : "negative") +
              ". Register this type to hear about relevant requests. A blood bank must confirm compatibility.",
            "فصيلة " +
              group.slice(0, -1) +
              "، عامل ريسوس " +
              (group.endsWith("+") ? "موجب" : "سالب") +
              ". سجّل فصيلتك لتصلك الطلبات المناسبة. بنك الدم هو المسؤول عن تأكيد التوافق.",
          )}
        </p>
        <a className="pill red" href="#download">
          {t("Explore registration", "استكشف التسجيل")}
          <ArrowUpRight />
        </a>
      </div>
      <div className="groups" dir="ltr">
        {groups.map((g) => (
          <button
            key={g}
            aria-pressed={g === group}
            onClick={() => setGroup(g)}
          >
            <i />
            {g}
          </button>
        ))}
      </div>
    </section>
  );
}
export function AppPreview({ t, group }: { t: Tr; group: string }) {
  const [screen, change] = useState(2),
    [available, toggle] = useState(true);
  const items = [
    t("Registration", "التسجيل"),
    t("Blood type profile", "ملف الفصيلة"),
    t("Emergency alerts", "تنبيهات الطوارئ"),
    t("Nearby opportunities", "أماكن قريبة"),
    t("Notification history", "سجل الإشعارات"),
    t("Availability", "التوفر"),
  ];
  const Icons = [
    UserRound,
    Droplet,
    MessageCircle,
    MapPin,
    History,
    SlidersHorizontal,
  ];
  const facility = t("District blood bank", "بنك الدم بالمنطقة");
  return (
    <section id="download" className="pad split">
      <div>
        <div className="kicker">
          {t("Nidaa mobile · Preview", "تطبيق نداء · معاينة")}
        </div>
        <h2>
          {t(
            "Stay Connected. Be Ready to Save a Life.",
            "خليك على اتصال. كن مستعدًا لإنقاذ حياة.",
          )}
        </h2>
        <div className="tabs">
          {items.map((item, i) => {
            const Icon = Icons[i];
            return (
              <button
                key={item}
                aria-pressed={screen === i}
                onClick={() => change(i)}
              >
                <Icon size={18} />
                {item}
              </button>
            );
          })}
        </div>
        <p>
          {t(
            "Registration and downloads are not open yet.",
            "التسجيل والتحميل غير متاحين حاليًا.",
          )}
        </p>
        <div className="stores">
          {["App Store", "Google Play"].map((name, i) => (
            <button key={name} disabled>
              <Smartphone />
              <span>
                <small>
                  {i
                    ? t("Get it on", "احصل عليه من")
                    : t("Download on the", "حمّل من")}
                </small>
                {name}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="device">
        <div className="phone">
          <div dir="ltr" className="flex justify-between text-xs font-bold">
            <span>9:41</span>
            <span>5G ▰</span>
          </div>
          <div className="flex items-center gap-2 font-bold text-xl mt-10">
            <img width="24" src="/mark.svg" alt="" />
            Nidaa
          </div>
          <motion.div
            key={screen}
            initial={{ y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
          >
            <h3>{items[screen]}</h3>
            <div className="profile">
              <bdi>{group}</bdi>
              <span>
                {available ? t("Available", "متاح") : t("Paused", "متوقف")}
              </span>
            </div>
            {screen === 0 && (
              <>
                <div>
                  {t("Your region", "منطقتك")} · {t("Cairo", "القاهرة")}
                </div>
                <div>{t("Review consent preferences", "مراجعة الموافقات")}</div>
              </>
            )}
            {screen === 1 && (
              <>
                <div>
                  {t("Reported blood group", "الفصيلة المبلّغ عنها")}{" "}
                  <bdi>{group}</bdi>
                </div>
                <div>
                  {t("Clinical screening pending", "بانتظار الفحص الطبي")}
                </div>
              </>
            )}
            {screen === 2 && (
              <div className="chat">
                <b>WhatsApp · Nidaa</b>
                <br />
                {facility}
                <br />
                {t("Blood requested", "الفصيلة المطلوبة")} <bdi>{group}</bdi>
                <br />
                {t("Can you respond?", "هل يمكنك الاستجابة؟")}
              </div>
            )}
            {screen === 3 && (
              <>
                <div>
                  <MapPin />
                  {facility}
                </div>
                <div>{t("City hospital", "مستشفى المدينة")}</div>
              </>
            )}
            {screen === 4 && (
              <>
                <div>{t("Today · New request", "اليوم · طلب جديد")}</div>
                <div>
                  {t("Yesterday · Request closed", "أمس · اكتمل الطلب")}
                </div>
              </>
            )}
            {screen === 5 && (
              <button
                className="pill red"
                aria-pressed={available}
                onClick={() => toggle(!available)}
              >
                {available
                  ? t("Pause alerts", "إيقاف التنبيهات")
                  : t("Resume alerts", "استئناف التنبيهات")}
              </button>
            )}
          </motion.div>
          <div className="dock">
            {[Plus, BellRing, UserRound].map((Icon, index) => {
              const target = [0, 2, 1][index];
              return (
                <button
                  key={target}
                  aria-label={items[target]}
                  onClick={() => change(target)}
                >
                  <Icon />
                </button>
              );
            })}
          </div>
        </div>
        <div className="float">
          <BellRing size={18} />
          {items[screen]}
        </div>
      </div>
    </section>
  );
}
