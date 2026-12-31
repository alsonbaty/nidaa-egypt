import { useState, useEffect, useRef } from "react";
import { m as motion } from "framer-motion";
import {
  Hospital,
  ScanLine,
  BellRing,
  HeartHandshake,
  ArrowUpRight,
  MapPin,
  UserRound,
  UserPlus,
  Megaphone,
  Trophy,
  Star,
  Download,
  Droplet,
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
    t("Nidaa", "نداء"),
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
              <img src="/mark.svg" alt={t("Nidaa", "نداء")} />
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
export function AppPreview({ t }: { t: Tr }) {
  const [screen, change] = useState(0);
  const items = [
    { file: "profile", Icon: UserRound, name: t("My profile", "حسابي") },
    { file: "register", Icon: UserPlus, name: t("Registration", "التسجيل") },
    { file: "map", Icon: MapPin, name: t("Donation map", "خريطة التبرع") },
    { file: "campaigns", Icon: Megaphone, name: t("Campaigns", "الحملات") },
    { file: "heroes", Icon: Trophy, name: t("Top donors", "الأبطال") },
    { file: "points", Icon: Star, name: t("My points", "رصيدك") },
  ];
  // Stable names: replace the files in public/ when a new version is out
  const apps = [
    { file: "nidaa.apk", Icon: Droplet, name: t("Donor app", "تطبيق المتبرعين") },
    {
      file: "nidaa-organizer.apk",
      Icon: Megaphone,
      name: t("Organiser app", "تطبيق المنظمين"),
    },
  ];
  return (
    <section id="download" className="pad split">
      <div>
        <div className="kicker">
          {t("Nidaa mobile · Trial version", "تطبيق نداء · نسخة تجريبية")}
        </div>
        <h2>
          {t(
            "Stay Connected. Be Ready to Save a Life.",
            "خليك على اتصال. كن مستعدًا لإنقاذ حياة.",
          )}
        </h2>
        <div className="tabs">
          {items.map(({ file, Icon, name }, i) => (
            <button
              key={file}
              aria-pressed={screen === i}
              onClick={() => change(i)}
            >
              <Icon size={18} />
              {name}
            </button>
          ))}
        </div>
        <p>
          {t(
            "For Android. This is a trial version with made-up donors and campaigns, so it sends no real blood requests. Android may ask you to allow installing from your browser.",
            "للأندرويد. دي نسخة تجريبية، والمتبرعين والحملات فيها بيانات غير حقيقية، فمش بتبعت طلبات دم فعلية. ممكن الموبايل يطلب منك تسمح بالتثبيت من المتصفح.",
          )}
        </p>
        <div className="stores">
          {apps.map(({ file, Icon, name }) => (
            <a key={file} href={"/" + file} download>
              <Icon />
              <span>
                <small>{t("Download for Android", "حمّل للأندرويد")}</small>
                {name}
              </span>
              <Download size={18} />
            </a>
          ))}
        </div>
      </div>
      <div className="device">
        <div className="phone">
          <motion.img
            key={screen}
            src={"/app/" + items[screen].file + ".webp"}
            alt={t(
              "Nidaa app screen: " + items[screen].name,
              "شاشة من تطبيق نداء: " + items[screen].name,
            )}
            width="640"
            height="1385"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          />
        </div>
        <div className="float">
          <BellRing size={18} />
          {items[screen].name}
        </div>
      </div>
    </section>
  );
}
