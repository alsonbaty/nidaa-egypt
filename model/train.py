"""Train and test the Nidaa models, then write weights.json, metrics.json and parity fixtures.

Usage: python3 train.py <datasets_dir> <output_dir>
Needs: numpy pandas scikit-learn lightgbm hijridate
"""
import json
import sys
from pathlib import Path

import lightgbm as lgb
import numpy as np
import pandas as pd
from hijridate import Hijri
from sklearn.linear_model import LogisticRegression, PoissonRegressor
from sklearn.metrics import brier_score_loss, log_loss, roc_auc_score
from sklearn.model_selection import RepeatedStratifiedKFold, cross_val_predict, StratifiedKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import FunctionTransformer, StandardScaler

DATA, OUT = Path(sys.argv[1]), Path(sys.argv[2])
H = 7  # forecast horizon, days

# Calculated Umm al-Qura dates; the sighted start can differ by a day.
RAMADAN = [(Hijri(y, 9, 1).to_gregorian(), Hijri(y, 10, 1).to_gregorian()) for y in range(1426, 1456)]
RAMADAN_ISO = [[a.isoformat(), b.isoformat()] for a, b in RAMADAN]  # end is exclusive


def ramadan_flags(index):
    f = pd.Series(0.0, index=index)
    for a, b in RAMADAN:
        f[(index >= pd.Timestamp(a)) & (index < pd.Timestamp(b))] = 1.0
    return f


# ---------------------------------------------------------------- forecasting
FC_FEATURES = ["log_m7", "log_m28", "log_m91", "ram_next", "ram_last28", "sin1", "cos1"]


def windows(wide):
    """wide: daily units, one column per series. One row per (origin, series); origin t uses days <= t."""
    ram = ramadan_flags(wide.index)
    t = np.arange(90, len(wide) - H)
    cs = np.vstack([np.zeros(wide.shape[1]), wide.values.cumsum(0)])
    rs = np.concatenate([[0], ram.values.cumsum()])
    mean = lambda n: (cs[t + 1] - cs[t + 1 - n]) / n
    doy = wide.index.dayofyear.values[t] + H / 2
    k = wide.shape[1]
    df = pd.DataFrame({
        "origin": np.repeat(wide.index.values[t], k), "series": np.tile(np.arange(k), len(t)),
        "m7": mean(7).ravel(), "m28": mean(28).ravel(), "m91": mean(91).ravel(),
        "y": (cs[t + 1 + H] - cs[t + 1]).ravel(),
        "ram_next": np.repeat((rs[t + 1 + H] - rs[t + 1]) / H, k),
        "ram_last28": np.repeat((rs[t + 1] - rs[t + 1 - 28]) / 28, k),
        "sin1": np.repeat(np.sin(2 * np.pi * doy / 365.25), k),
        "cos1": np.repeat(np.cos(2 * np.pi * doy / 365.25), k)})
    for c in ("m7", "m28", "m91"):
        df["log_" + c] = np.log(df[c] + 0.1)
    return df


def wape(y, p):
    return float(np.abs(y - p).sum() / y.sum())


def week_bootstrap(te, base_p, new_p, n=2000):
    """95% interval for WAPE(base) - WAPE(new), resampling whole weeks."""
    t = pd.DataFrame({"o": te.origin, "a": np.abs(te.y - base_p), "b": np.abs(te.y - new_p), "y": te.y}).groupby("o").sum().values
    i = np.random.default_rng(0).integers(0, len(t), (n, len(t)))
    s = t[i].sum(1)
    return [round(float(x), 4) for x in np.percentile((s[:, 0] - s[:, 1]) / s[:, 2], [2.5, 97.5])]


def forecast_experiment(wide, train_end, test_start):
    df = windows(wide)
    # a training origin must have its whole 7-day target before the test starts
    tr = df[df.origin <= pd.Timestamp(train_end) - pd.Timedelta(days=H)]
    te = df[df.origin >= pd.Timestamp(test_start) - pd.Timedelta(days=1)]
    te = te[(te.origin - te.origin.min()).dt.days % H == 0]  # non-overlapping weeks
    glm = make_pipeline(StandardScaler(), PoissonRegressor(alpha=1e-4, max_iter=1000)).fit(tr[FC_FEATURES], tr.y)
    gbm = lgb.LGBMRegressor(objective="poisson", n_estimators=300, learning_rate=0.03, num_leaves=31,
                            min_child_samples=200, subsample=0.8, subsample_freq=1, random_state=0, verbose=-1)
    gbm.fit(tr[FC_FEATURES + ["series"]], tr.y, categorical_feature=["series"])
    p = {"last_week": te.m7 * H, "mean_28_days": te.m28 * H, "poisson_regression": glm.predict(te[FC_FEATURES]),
         "lightgbm": gbm.predict(te[FC_FEATURES + ["series"]])}
    # overdispersion from training residuals: var = mu + a mu^2
    mu = glm.predict(tr[FC_FEATURES])
    a = max(0.0, float((((tr.y - mu) ** 2 - mu).sum()) / (mu ** 2).sum()))
    m = p["poisson_regression"]
    upper = m + 1.2816 * np.sqrt(m + a * m ** 2)
    res = {"train_rows": len(tr), "test_rows": len(te), "test_weeks": int(te.origin.nunique()),
           "test_from": str((te.origin.min() + pd.Timedelta(days=1)).date()),
           "test_to": str((te.origin.max() + pd.Timedelta(days=H)).date()),
           "wape": {k: round(wape(te.y, v), 4) for k, v in p.items()},
           "gain_over_mean28_ci95": week_bootstrap(te, p["mean_28_days"], p["poisson_regression"]),
           "upper90_coverage": round(float((te.y <= upper).mean()), 4)}
    r = te.ram_next > 0
    if r.any():
        res["wape_ramadan_weeks"] = {k: round(wape(te.y[r], v[r]), 4) for k, v in p.items()}
    return res, glm, a


my = pd.read_csv(DATA / "malaysia/donations_state.csv", parse_dates=["date"])
my = my[my.state != "Malaysia"].melt(["date", "state"], ["blood_a", "blood_b", "blood_o", "blood_ab"], "group", "units")
my_wide = my.pivot_table(index="date", columns=["state", "group"], values="units", aggfunc="sum").asfreq("D").fillna(0)
my_res, my_glm, my_a = forecast_experiment(my_wide, "2024-12-31", "2025-01-01")

sd = pd.read_csv(DATA / "synthetic/SYNTHETIC_daily_stock_demand.csv", encoding="utf-8-sig", parse_dates=["date"])
eg_wide = sd.pivot_table(index="date", columns=["bank_id", "blood_group"], values="units_requested", aggfunc="sum")
eg_res, eg_glm, eg_a = forecast_experiment(eg_wide, "2026-05-31", "2026-06-01")


def linear(pipe, names):
    s, m = pipe[0], pipe[-1]
    coef = np.ravel(m.coef_) / s.scale_
    return {"intercept": float(np.ravel(m.intercept_)[0] - (coef * s.mean_).sum()),
            "coef": dict(zip(names, map(float, coef)))}


# ---------------------------------------------------------------- matching
MT_FEATURES = ["distance_km", "prev5", "since_100d", "first_time", "past_accept", "h3", "h24", "ramadan"]
PRIOR = 4  # pseudo-contacts that shrink a donor's own acceptance rate to the average

con = pd.read_csv(DATA / "synthetic/SYNTHETIC_donor_contacts.csv", encoding="utf-8-sig", parse_dates=["date"])
req = pd.read_csv(DATA / "synthetic/SYNTHETIC_requests.csv", encoding="utf-8-sig")
con = con.merge(req[["request_id", "urgency_hours", "units_needed"]], on="request_id").sort_values("date", kind="stable")
SPLIT = pd.Timestamp("2026-06-01")
is_tr = con.date < SPLIT
base = float(con.accepted[is_tr].mean())
g = con.groupby("donor_id").accepted  # one contact per donor per week at most, so "earlier rows" = "earlier days"
con["n_before"] = g.cumcount()
con["a_before"] = g.cumsum() - con.accepted
con["past_accept"] = (con.a_before + PRIOR * base) / (con.n_before + PRIOR)
con["prev5"] = con.previous_donations.clip(upper=5)
con["first_time"] = (con.previous_donations == 0).astype(float)
con["since_100d"] = con.days_since_last_donation.clip(upper=700).fillna(0) / 100
con["h3"] = (con.urgency_hours == 3).astype(float)
con["h24"] = (con.urgency_hours == 24).astype(float)
con["ramadan"] = con.date.map(ramadan_flags(pd.date_range(con.date.min(), con.date.max())))
tr, te = con[is_tr], con[~is_tr].copy()
lr = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000)).fit(tr[MT_FEATURES], tr.accepted)
gb = lgb.LGBMClassifier(n_estimators=200, learning_rate=0.03, num_leaves=15, min_child_samples=200,
                        random_state=0, verbose=-1).fit(tr[MT_FEATURES], tr.accepted)
te["nearest_first"] = -te.distance_km
te["logistic_regression"] = lr.predict_proba(te[MT_FEATURES])[:, 1]
te["lightgbm"] = gb.predict_proba(te[MT_FEATURES])[:, 1]


def top_half_rate(col):
    """Acceptance among the best-ranked half of each call's contacts (calls with 6+ contacts)."""
    big = te[te.groupby("request_id").request_id.transform("size") >= 6]
    rank = big.groupby("request_id")[col].rank(ascending=False, method="first")
    size = big.groupby("request_id")[col].transform("size")
    return float(big.accepted[rank <= size // 2].mean())


# bootstrap by request for the gain over nearest-first
big = te[te.groupby("request_id").request_id.transform("size") >= 6]
half = {}
for c in ("nearest_first", "logistic_regression"):
    rank = big.groupby("request_id")[c].rank(ascending=False, method="first")
    sel = big[rank <= big.groupby("request_id")[c].transform("size") // 2]
    half[c] = sel.groupby("request_id").accepted.agg(["sum", "count"])
rng = np.random.default_rng(0)
A, B = (half[c].values for c in ("nearest_first", "logistic_regression"))
boot = [(lambda i: B[i, 0].sum() / B[i, 1].sum() - A[i, 0].sum() / A[i, 1].sum())(rng.integers(0, len(A), len(A)))
        for _ in range(2000)]
mt_res = {"train_contacts": len(tr), "test_contacts": len(te), "test_from": str(SPLIT.date()),
          "test_acceptance": round(float(te.accepted.mean()), 4),
          "auc": {c: round(float(roc_auc_score(te.accepted, te[c])), 4) for c in ("nearest_first", "logistic_regression", "lightgbm")},
          "brier": {"constant": round(brier_score_loss(te.accepted, np.full(len(te), base)), 4),
                    "logistic_regression": round(brier_score_loss(te.accepted, te.logistic_regression), 4)},
          "mean_predicted": round(float(te.logistic_regression.mean()), 4),
          "acceptance_top_half": {c: round(top_half_rate(c), 4) for c in ("nearest_first", "logistic_regression", "lightgbm")},
          "top_half_gain_ci95": [round(float(x), 4) for x in np.percentile(boot, [2.5, 97.5])]}

# real donors: Taiwan
tw = pd.read_csv(DATA / "taiwan/blood_transfusion_uci.csv")
X, y = tw[["recency_months", "frequency_times", "time_months"]], tw.donated_mar2007
rfm = make_pipeline(FunctionTransformer(np.log1p), StandardScaler(), LogisticRegression())
aucs, rec = [], []
for a, b in RepeatedStratifiedKFold(n_splits=5, n_repeats=20, random_state=0).split(X, y):
    aucs.append(roc_auc_score(y.iloc[b], rfm.fit(X.iloc[a], y.iloc[a]).predict_proba(X.iloc[b])[:, 1]))
    rec.append(roc_auc_score(y.iloc[b], -X.recency_months.iloc[b]))
# identical rows can fall on both sides of a split, so repeat without them
Xd = tw.drop_duplicates()
dd = [roc_auc_score(Xd.donated_mar2007.iloc[b], rfm.fit(Xd[X.columns].iloc[a], Xd.donated_mar2007.iloc[a]).predict_proba(Xd[X.columns].iloc[b])[:, 1])
      for a, b in RepeatedStratifiedKFold(n_splits=5, n_repeats=20, random_state=0).split(Xd, Xd.donated_mar2007)]
oof = cross_val_predict(rfm, X, y, cv=StratifiedKFold(5, shuffle=True, random_state=0), method="predict_proba")[:, 1]
top = np.argsort(-oof, kind="stable")[: len(y) // 4]
tw_res = {"donors": len(tw), "duplicate_rows": int(tw.duplicated().sum()), "donated_share": round(float(y.mean()), 4),
          "auc_logistic_mean": round(float(np.mean(aucs)), 4), "auc_logistic_sd": round(float(np.std(aucs)), 4),
          "auc_logistic_mean_without_duplicates": round(float(np.mean(dd)), 4),
          "auc_recency_only": round(float(np.mean(rec)), 4),
          "donated_share_top_quarter": round(float(y.iloc[top].mean()), 4)}

# ---------------------------------------------------------------- export
weights = {"trained_on": "SYNTHETIC Egypt demo data. Do not quote its accuracy as a result about Egypt.",
           "ramadan": RAMADAN_ISO,
           "forecast": {"horizon_days": H, "min_history_days": 91, "dispersion": eg_a, **linear(eg_glm, FC_FEATURES)},
           "matching": {"base_accept": base, "prior_contacts": PRIOR, **linear(lr, MT_FEATURES)}}
metrics = {"forecast_malaysia_real_donations": my_res, "forecast_egypt_synthetic_demand": eg_res,
           "matching_egypt_synthetic": mt_res, "donor_return_taiwan_real": tw_res}
(OUT / "weights.json").write_text(json.dumps(weights, indent=1, ensure_ascii=False))
(OUT / "metrics.json").write_text(json.dumps(metrics, indent=1))

# fixtures: the JavaScript module must reproduce these numbers
w = windows(eg_wide)
fx = []
for _, r in w[w.origin >= "2026-02-01"].sample(40, random_state=1).iterrows():
    h = eg_wide.iloc[:, int(r.series)].loc[:r.origin].tail(91)
    fx.append({"date": str(r.origin.date()), "history": h.astype(int).tolist(),
               "expected": float(eg_glm.predict(pd.DataFrame([r[FC_FEATURES].astype(float)]))[0])})
cols = ["date", "distance_km", "previous_donations", "days_since_last_donation", "n_before", "a_before", "urgency_hours"]
s = te.sample(40, random_state=1)
mx = json.loads(s[cols].assign(date=s.date.dt.strftime("%Y-%m-%d"), expected=s.logistic_regression).to_json(orient="records"))
(OUT / "test_fixtures.json").write_text(json.dumps({"forecast": fx, "matching": mx}))
print(json.dumps(metrics, indent=1)); print(json.dumps({k: weights[k] for k in ("forecast", "matching")}, indent=1))
