Pictures used by the AfricanShops emails (reg-265). Served at https://www.africanshops.org/mail/<file>.
The mail builder (libs/contract/src/mail-design in africanshops-microservices) references them through MAIL_ASSET_BASE_URL.
mail-banner-brand.png / mail-banner-security.png: banner art (1072x420), the title and logo are live text on top.
mail-logo-tile.png (68x68), mail-support.png (184x184, transparent).
Do not rename or move: sent emails keep pointing at these paths.

banner-<tone>-<title-slug>.png (1072x420): the baked banners (logo, 'AfricanShops' and the title inside the picture; tone security = near-black, brand = orange).
They are rendered by scripts/mail/build-banners.py in africanshops-microservices from libs/contract/src/mail-design/banner-titles.ts. Add a title there, run the script,
add the PNG here, promote customer-web BEFORE the backend (the backend uses a banner picture only for a listed title).
mail-banner-brand.png, mail-banner-security.png and mail-logo-tile.png are the first-round pictures, no longer used by new mails but kept: mails already sent point at them.
