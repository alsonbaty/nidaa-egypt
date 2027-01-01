# 🩸 Nidaa Egypt

**Nidaa forecasts blood shortages, suggests moving nearby spare units, then invites suitable donors and follows up until they return. Student communities lead it in each university.**

<p align="center">
  <a href="https://github.com/alsonbaty"><img src="docs/images/team/muhammad-framed.png" alt="Muhammad Abdelhammed, Team Nidaa" width="160"></a>
  <a href="https://github.com/mohamedwaell"><img src="docs/images/team/mohamed-wael-framed.png" alt="Mohamed Wael, Team Nidaa" width="160"></a>
</p>

Proof of concept for the "Digital Future Makers" hackathon, Egyptian Ministry of Youth and Sports, December 2026. [العربية](README.md)

> All donors, stock and replies in the demo are fictional. Nidaa gives no medical advice; the blood bank physician decides.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/svg/architecture-dark.svg">
  <img src="docs/images/svg/architecture-light.svg" alt="Nidaa architecture (labels in Arabic): communities, apps, n8n and Supabase back end, AI models, planned integrations" width="100%">
</picture>

*Labels are in Arabic. Filled dot: works now. Half dot: simulated or sample. Dashed: planned.* More diagrams (use cases, before and after, security, roadmap) are in the [Arabic README](README.md).

## Problem

- Egypt's Ministry of Health spokesperson puts annual need above 1.6 million units, with slightly under 1 million collected (Magdy, 2026). Other officials quote a need of 3 to 4 million, so the size of the gap is disputed.
- Among 12,606 university students in 16 countries, Egypt included, 85.4% intended to donate and 22.7% had done so. The most common reason for not donating was that no one had asked (37%; Eltewacy et al., 2024).
- Of 37 reviewed studies on donation apps, 8.8% addressed donor retention (Li et al., 2023). Nidaa targets this gap.

## How it works

1. **Forecast** each blood group's demand for the next 7 days.
2. **Transfer**: suggest moving spare units from nearby blood banks first.
3. **Match**: fixed rules exclude ineligible donors, then a model ranks the rest by the chance they accept.
4. **Call** a limited number of donors, who self-check and book a slot.
5. **Confirm** the donation at the blood bank.
6. **Return**: thank the donor, tell them when the unit reaches a patient, and remind them when they are eligible again.

**University communities are the core.** A student-led community in each university organises drives and keeps donors engaged. Communities, roles and points run on n8n with a Supabase database; a person reviews each new community. The listed communities are examples, and no university is a partner yet ([Arabic page](docs/12-communities.md)).

**Coordinated campaigns.** Instead of open drives at arbitrary dates, a forecast shortage becomes a plan (which groups, how many donors, when) that a licensed blood bank approves and a university or community hosts. During a drive, the organiser logs in and shares its location with one tap; users are notified with their distance and see it on a live board. Publishing a drive and showing it by distance work as a prototype between the two apps through n8n; forecast-driven planning is designed, not built. No partnership exists yet.

**Why Nidaa?** It fits habits people already have (ready-made Facebook and Instagram posts), gives ambassadors volunteer work they can list on a CV, and replaces pen and paper with QR codes. The [post maker](campaign-posts/README.md) and QR check-in work as prototypes; the volunteering certificate is a sample that no body has endorsed.

**Product and business model (in progress or planned).** Two apps (donors, organisers), QR check-in instead of paper sheets, volunteer ambassadors, and points for volunteering, inviting and attending, never for blood, funded by partners such as labs. Points need legal review and no partner exists yet.

**AI.** The model learns from past demand, donations and stock, and forecasts for each region how many units it will be short of in the next 7 days and when the shortage starts. Three steps work on synthetic Egyptian data: this regional shortage forecast (shown on the [website](https://nidaa-egypt.vercel.app/#ai)), recommended transfers from banks with spare units to nearby banks that lack them, and donor ranking. In a 26-week replay of the synthetic data, weekly transfers cut unmet units by 9.6% (6,492 to 5,872). They run in [`model/`](model/README.md), not in the app yet, and a blood bank physician decides. For critical emergencies the donor app simulates a call: donors who opted in and did not answer the notification see a ringing screen and hear a fixed script in the phone's own voice, while the app is open. No phone number is dialled and no AI listens or replies; an AI voice agent is planned. Calls stay rare because in one study they raised donation at the next drive but lowered regular donors' later donation (Bruhin et al., 2015).

**Data protection.** HTTPS in transit, AES-256 at rest (provided by Supabase), Row Level Security with no public access, SHA-256 hashes for secrets. The live database stores no phone number, national ID or blood group. Real sign-in, access logs, rate limits and a data protection licence are required before any real donor.

**Roadmap.** APKs are available now. Next come testing and a licensed blood bank partner, then the WhatsApp API after Meta's approval, then Google Play and the App Store (which needs a new iOS version), then AI emergency calls.

![The full journey in the Android app](docs/screenshots/app/donor-map.png)

## Results

| Test | Data | Simple baseline | Model |
| --- | --- | --- | --- |
| 7-day forecast error (WAPE, lower is better) | Malaysia, **real** donations | 18.7% | **16.8%** |
| Donor return (AUC) | Taiwan, 748 **real** donors | 0.70 | **0.74** |
| Call acceptance (AUC) | Egypt, **synthetic** | 0.56 | **0.76** |

No open record-level Egyptian data was found. The method was tested on real foreign data, while the shipped weights were trained on synthetic data and **do not describe Egypt**.

## Run it

- Prototype: open `prototype/index.html` in a browser.
- Donor app: install [`nidaa-2.4.1.apk`](android-app/dist/nidaa-2.4.1.apk) (Android 7+).
- Organiser app: install [`nidaa-organizer-1.3.2.apk`](organizer-app/dist/nidaa-organizer-1.3.2.apk), then choose the option without a code.
- WhatsApp bot and blood bank console (Node.js 22.13+): `cd whatsapp-bot`, copy `.env.example` to `.env`, set `ADMIN_TOKEN`, then `npm test` and `npm start`.
- Models: `cd model && node --test`

## Status

The demo runs end to end on fictional data. It is not connected to a live WhatsApp number or a blood bank, and its effect on donation has not been tested. Full documentation is in Arabic under [`docs/`](docs/01-problem-and-research.md), with [APA 7 references](docs/references.md).
