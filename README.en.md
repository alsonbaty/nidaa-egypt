# 🩸 Nidaa Egypt

**Nidaa forecasts blood shortages, invites suitable nearby donors, and follows up until they return.**

<p align="center"><img src="docs/images/team/muhammad.png" alt="Muhammad Abdelhammed" width="240"></p>

<p align="center"><b><a href="https://github.com/alsonbaty">Muhammad Abdelhammed</a></b><br>Team Nidaa, with <a href="https://github.com/mohamedwaell">Mohamed Wael</a></p>

Proof of concept for the "Digital Future Makers" hackathon, Egyptian Ministry of Youth and Sports, December 2026. [العربية](README.md)

![The full journey in the Android app](docs/screenshots/app/donor-map.png)

> All donors, stock and replies in the demo are fictional. Nidaa gives no medical advice; the blood bank physician decides.

## Problem

- Egypt's Ministry of Health spokesperson puts annual need above 1.6 million units, with slightly under 1 million collected (Magdy, 2026). Other officials quote a need of 3 to 4 million, so the size of the gap is disputed.
- Among 12,606 university students in 16 countries, Egypt included, 85.4% intended to donate and 22.7% had done so. The most common reason for not donating was that no one had asked (37%; Eltewacy et al., 2024).
- Of 37 reviewed studies on donation apps, 8.8% addressed donor retention (Li et al., 2023). Nidaa targets this gap.

## How it works

1. **Forecast** each blood group's demand for the next 7 days.
2. **Match**: fixed rules exclude ineligible donors, then a model ranks the rest by the chance they accept.
3. **Call** a limited number of donors, who self-check and book a slot.
4. **Confirm** the donation at the blood bank.
5. **Return**: thank the donor, tell them when the unit reaches a patient, and remind them when they are eligible again.

**University communities are the core.** A student-led community in each university organises drives and keeps donors engaged. Creating a community, team roles, volunteer titles and a sample certificate run in the organiser app as a simulation; their server endpoints are not published, and no university is a partner yet ([Arabic page](docs/12-communities.md)).

**Coordinated campaigns.** Instead of open drives at arbitrary dates, a forecast shortage becomes a plan (which groups, how many donors, when) that a licensed blood bank approves and a university or community hosts. During a drive, the organiser logs in and shares its location with one tap; users are notified with their distance and see it on a live board. Publishing a drive and showing it by distance work as a prototype between the two apps through n8n; forecast-driven planning is designed, not built. No partnership exists yet.

**Why Nidaa?** It fits habits people already have (ready-made Facebook and Instagram posts), gives ambassadors volunteer work they can list on a CV, and replaces pen and paper with QR codes. The [post maker](campaign-posts/README.md) and QR check-in work as prototypes; the volunteering certificate is a sample that no body has endorsed.

**Product and business model (in progress or planned).** Two apps (donors, organisers), QR check-in instead of paper sheets, volunteer ambassadors, and points for volunteering, inviting and attending, never for blood, funded by partners such as labs. Points need legal review and no partner exists yet.

![Architecture](docs/images/architecture.png)

## Results

| Test | Data | Simple baseline | Model |
| --- | --- | --- | --- |
| 7-day forecast error (WAPE, lower is better) | Malaysia, **real** donations | 18.7% | **16.8%** |
| Donor return (AUC) | Taiwan, 748 **real** donors | 0.70 | **0.74** |
| Call acceptance (AUC) | Egypt, **synthetic** | 0.56 | **0.76** |

No open record-level Egyptian data was found. The method was tested on real foreign data, while the shipped weights were trained on synthetic data and **do not describe Egypt**.

## Run it

- Prototype: open `prototype/index.html` in a browser.
- Donor app: install [`nidaa-2.2.0.apk`](android-app/dist/nidaa-2.2.0.apk) (Android 7+).
- Organiser app: install [`nidaa-organizer-1.2.0.apk`](organizer-app/dist/nidaa-organizer-1.2.0.apk), then choose the option without a code.
- WhatsApp bot and blood bank console (Node.js 22.13+): `cd whatsapp-bot`, copy `.env.example` to `.env`, set `ADMIN_TOKEN`, then `npm test` and `npm start`.
- Models: `cd model && node --test test.mjs`

## Status

The demo runs end to end on fictional data. It is not connected to a live WhatsApp number or a blood bank, and its effect on donation has not been tested. Full documentation is in Arabic under [`docs/`](docs/01-problem-and-research.md), with [APA 7 references](docs/references.md).
