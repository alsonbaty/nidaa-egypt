"""Generate the Nidaa SYNTHETIC demo dataset. No row describes a real person, hospital or request.

Usage: python3 generate_synthetic.py [output_dir]
"""
import sys
from collections import deque
from pathlib import Path

import numpy as np
import pandas as pd

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parent)
rng = np.random.default_rng(2026)
START, DAYS, N_DONORS = pd.Timestamp("2024-12-01"), 730, 6000

# Published counts: Eid et al. (2022), Fayoum University Hospital blood bank.
GROUPS = ["A+", "A-", "O+", "O-", "B+", "B-", "AB+", "AB-"]
P_DONOR = np.array([3233, 267, 2223, 237, 2011, 175, 746, 46]) / 8938
P_PATIENT = np.array([2634, 300, 1962, 234, 1746, 162, 960, 36]) / 8034

# ASSUMPTIONS: rounded population weights (millions) and approximate capital-city coordinates.
GOVS = [
    ("القاهرة", 10.2, 30.04, 31.24), ("الجيزة", 9.5, 30.01, 31.21), ("القليوبية", 6.1, 30.46, 31.18),
    ("الإسكندرية", 5.5, 31.20, 29.92), ("البحيرة", 6.8, 31.03, 30.47), ("مطروح", 0.5, 31.35, 27.24),
    ("الغربية", 5.4, 30.79, 31.00), ("المنوفية", 4.7, 30.55, 31.01), ("كفر الشيخ", 3.7, 31.11, 30.94),
    ("الدقهلية", 7.0, 31.04, 31.38), ("الشرقية", 7.8, 30.59, 31.50), ("دمياط", 1.6, 31.42, 31.81),
    ("بورسعيد", 0.8, 31.26, 32.30), ("الإسماعيلية", 1.4, 30.60, 32.27), ("السويس", 0.8, 29.97, 32.55),
    ("شمال سيناء", 0.5, 31.13, 33.80), ("جنوب سيناء", 0.1, 28.24, 33.62), ("الفيوم", 4.1, 29.31, 30.84),
    ("بني سويف", 3.6, 29.07, 31.10), ("المنيا", 6.3, 28.11, 30.75), ("أسيوط", 5.0, 27.18, 31.18),
    ("سوهاج", 5.7, 26.56, 31.70), ("قنا", 3.6, 26.16, 32.72), ("الأقصر", 1.4, 25.69, 32.64),
    ("أسوان", 1.6, 24.09, 32.90), ("البحر الأحمر", 0.4, 27.26, 33.81), ("الوادي الجديد", 0.3, 25.45, 30.55),
]
g = pd.DataFrame(GOVS, columns=["governorate", "pop", "lat", "lon"])

# ASSUMPTIONS: behaviour and operations.
GAP = {"m": 84, "f": 112}  # days between donations, same rule as the prototype
SHELF_LIFE = 35            # days
MAX_KM, CONTACT_COOLDOWN, CALL_COOLDOWN = 60, 7, 14
WEEKDAY_DEMAND = np.array([1.10, 1.05, 1.10, 1.00, 0.75, 0.85, 1.10])  # Mon..Sun
RAMADAN = [("2025-03-01", "2025-03-29"), ("2026-02-18", "2026-03-19")]

# red-cell compatibility: patient group -> donor groups
GIVES = {p: [d for d in GROUPS if set(d[:-1]) - {"O"} <= set(p[:-1]) and (d[-1] == "-" or p[-1] == "+")] for p in GROUPS}


def km(lat, lon, lats, lons):
    a, b, c, d = map(np.radians, (lat, lon, lats, lons))
    h = np.sin((c - a) / 2) ** 2 + np.cos(a) * np.cos(c) * np.sin((d - b) / 2) ** 2
    return 12742 * np.arcsin(np.sqrt(h))


# ---------- donors ----------
gi = rng.choice(len(g), N_DONORS, p=g["pop"] / g["pop"].sum())
sex = rng.choice(["m", "f"], N_DONORS, p=[0.7, 0.3])
gap = np.where(sex == "m", GAP["m"], GAP["f"])
group = rng.choice(len(GROUPS), N_DONORS, p=P_DONOR)
lat = (g.lat.values[gi] + rng.normal(0, 0.10, N_DONORS)).round(2)
lon = (g.lon.values[gi] + rng.normal(0, 0.10, N_DONORS)).round(2)
age = np.clip(18 + rng.gamma(2.2, 7, N_DONORS), 18, 60).astype(int)
willing = rng.normal(0, 0.8, N_DONORS)  # hidden trait, never exported
history = []  # donor, day, source
count = np.zeros(N_DONORS, int)
last = np.full(N_DONORS, -9999)
for i in range(N_DONORS):
    day = -int(rng.integers(1, 700))
    for _ in range(rng.choice([0, 1, 2, 3, 4, 5], p=[0.30, 0.34, 0.16, 0.10, 0.06, 0.04])):
        history.append((i, day, "before_period"))
        count[i] += 1
        last[i] = max(last[i], day)
        day -= int(gap[i] + rng.exponential(120))
initial_count = count.copy()

# ---------- blood banks, stock and calls ----------
G, T = len(g), len(GROUPS)
mean = np.outer(6 + g["pop"].values * 3.0, P_PATIENT)
batches = [[deque([[0, int(np.ceil(mean[b, t] * 6))]]) for t in range(T)] for b in range(G)]
arrivals = np.zeros((DAYS + 10, G, T), int)
last_contact = np.full(N_DONORS, -9999)
last_call = np.full((G, T), -9999)
ram = np.zeros(DAYS, bool)
for a, b in RAMADAN:
    ram[(pd.Timestamp(a) - START).days:(pd.Timestamp(b) - START).days + 1] = True
stock_rows, req_rows, con_rows = [], [], []
for d in range(DAYS):
    wd = (START + pd.Timedelta(days=d)).dayofweek
    season = 1 + 0.08 * np.sin(2 * np.pi * (d - 100) / 365)
    need = rng.poisson(mean * WEEKDAY_DEMAND[wd] * season * rng.gamma(12, 1 / 12, (G, T)))
    routine = rng.poisson(np.outer(mean.sum(1), P_DONOR) * 0.93 * (0.75 if ram[d] else 1) * rng.gamma(4, 1 / 4, (G, 1)))
    for b in range(G):
        for t in range(T):
            q, called = batches[b][t], int(arrivals[d, b, t])
            expired = 0
            while q and d - q[0][0] >= SHELF_LIFE:
                expired += q.popleft()[1]
            if routine[b, t] + called:
                q.append([d, int(routine[b, t]) + called])
            left = int(need[b, t])
            while left and q:
                use = min(left, q[0][1])
                q[0][1] -= use
                left -= use
                if not q[0][1]:
                    q.popleft()
            end = sum(x[1] for x in q)
            stock_rows.append((d, b, t, int(need[b, t]), int(need[b, t]) - left, left, int(routine[b, t]), called, expired, end))
            if end < 2 * mean[b, t] and d - last_call[b, t] >= CALL_COOLDOWN and d < DAYS - 3:
                last_call[b, t] = d
                units = int(np.clip(np.ceil(4 * mean[b, t]) - end, 1, 12))
                hours = int(rng.choice([3, 24, 72], p=[0.2, 0.5, 0.3]))
                rid = len(req_rows)
                dist = km(g.lat[b], g.lon[b], lat, lon)
                # stock is replenished with the same group only
                ok = np.flatnonzero((group == t) & (dist <= MAX_KM) & (d - last >= gap) & (d - last_contact >= CONTACT_COOLDOWN))
                wave = ok[np.argsort(dist[ok])][: max(6, units * 4)]
                got = 0
                for i in wave:
                    since = d - last[i] if count[i] else np.nan
                    z = (-1.3 + willing[i] - 0.022 * dist[i] + 0.22 * min(count[i], 5)
                         - (0.0015 * min(since, 700) if count[i] else 0.5) + (0.35 if hours == 24 else 0)
                         - (0.5 if hours == 3 else 0) - (0.3 if ram[d] else 0))
                    yes = rng.random() < 1 / (1 + np.exp(-z))
                    gave = bool(yes and got < units and rng.random() < 0.75)
                    con_rows.append((rid, i, d, round(float(dist[i]), 1), since, count[i], int(yes), int(gave)))
                    last_contact[i] = d
                    if gave:
                        got += 1
                        arrivals[d + 1, b, t] += 1
                        history.append((i, d, "nidaa_call"))
                        count[i] += 1
                        last[i] = d
                req_rows.append((rid, d, b, t, units, hours, len(wave), got))

# ---------- export ----------
date = lambda s: (START + pd.to_timedelta(np.asarray(s), unit="D")).strftime("%Y-%m-%d")
did = lambda s: [f"SYN-D{x:05d}" for x in s]
bid = lambda s: [f"SYN-B{x + 1:02d}" for x in s]
rid_ = lambda s: [f"SYN-R{x:05d}" for x in s]
gr = np.array(GROUPS)


def save(name, df):
    df["is_synthetic"] = 1
    df.to_csv(OUT / f"SYNTHETIC_{name}.csv", index=False, encoding="utf-8-sig")
    print(name, df.shape)


save("donors", pd.DataFrame({
    "donor_id": did(range(N_DONORS)), "sex": sex, "age": age, "blood_group": gr[group],
    "governorate": g.governorate.values[gi], "lat": lat, "lon": lon,
    "donations_before_period": initial_count, "donations_total": count,
    "last_donation_date": [date([x])[0] if x > -9999 else "" for x in last]}))
save("blood_banks", pd.DataFrame({
    "bank_id": bid(range(G)), "bank_name": "بنك دم تجريبي - " + g.governorate, "governorate": g.governorate,
    "lat": g.lat, "lon": g.lon}))
s = pd.DataFrame(stock_rows, columns=["d", "b", "t", "units_requested", "units_issued", "units_unmet",
                                      "units_received_routine", "units_received_calls", "units_expired", "stock_end"])
s.insert(0, "date", date(s.pop("d"))); s.insert(1, "bank_id", bid(s.pop("b"))); s.insert(2, "blood_group", gr[s.pop("t")])
save("daily_stock_demand", s)
r = pd.DataFrame(req_rows, columns=["r", "d", "b", "t", "units_needed", "urgency_hours", "donors_contacted", "units_donated"])
r.insert(0, "request_id", rid_(r.pop("r"))); r.insert(1, "date", date(r.pop("d")))
r.insert(2, "bank_id", bid(r.pop("b"))); r.insert(3, "blood_group", gr[r.pop("t")])
save("requests", r)
c = pd.DataFrame(con_rows, columns=["r", "i", "d", "distance_km", "days_since_last_donation", "previous_donations", "accepted", "donated"])
c.insert(0, "request_id", rid_(c.pop("r"))); c.insert(1, "donor_id", did(c.pop("i"))); c.insert(2, "date", date(c.pop("d")))
save("donor_contacts", c)
h = pd.DataFrame(history, columns=["i", "d", "source"]).sort_values(["d", "i"])
h.insert(0, "donor_id", did(h.pop("i"))); h.insert(1, "date", date(h.pop("d")))
save("donations", h)
