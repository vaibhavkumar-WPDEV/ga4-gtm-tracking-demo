# Conversion Tracking Demo: GA4 + Google Tag Manager

A working demo of lead tracking for a local service business, the kind of setup most small business sites need and many get wrong.

**Live demo:** https://vaibhavkumar-wpdev.github.io/ga4-gtm-tracking-demo/

## What you can try

- **Live demo.** A sample business site on the left, a tag inspector on the right. Accept or reject cookies, click the phone number, download the price list, open the chat, send the quote form. Each action pushes a real `dataLayer` event, and the inspector shows what Tag Manager would send to GA4 and Google Ads.
- **Tracking plan.** Every event, when it fires, its parameters, and whether it is a GA4 key event or a Google Ads conversion.
- **Lead report.** A Looker Studio style page with sample data: visit-to-lead funnel, leads by channel, leads per day. Each chart has hover details and a table view.

## What it shows

- GA4 recommended events (`generate_lead`, `file_download`, `scroll`) plus clear custom events (`click_to_call`, `form_start`, `chat_open`, `faq_open`).
- **Consent Mode v2.** All four signals (`ad_storage`, `analytics_storage`, `ad_user_data`, `ad_personalization`) start as denied and update from the cookie banner. Before consent, tags only send cookieless pings.
- **Enhanced conversions without leaking personal data.** The email and phone are normalised the way Google asks and hashed with SHA-256 in the browser. Only the Google Ads tag reads `user_data`; GA4 never receives personal data.
- **Leads counted on the thank-you state,** not on the button click, so failed submissions are not counted.
- A custom channel group that splits Google Business Profile clicks out with UTM tags.

## Notes

No tag is actually loaded and nothing is sent anywhere. This page has no analytics of its own.

Plain HTML, CSS and JavaScript, no build step. Open `index.html` through any local web server (hashing needs `localhost` or HTTPS).

The business, phone number, prices and report numbers are all made up.

## License

MIT. Fira Sans is used under the SIL Open Font License (see `FONT-LICENSE-OFL.txt`).
