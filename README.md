# ফ্রি ইমেজ স্টুডিও
টেক্সট ছাড়া শুধু ছবি: তৈরি (text→image), ছবি→ছবি, এডিট। ক্রেডিট কার্ড লাগে না।

## Key কোথা থেকে পাবে (সব ফ্রি)
- **Cloudflare Workers AI**: dash.cloudflare.com → Account ID + API Token (Workers AI permission) → `CLOUDFLARE_KEYS=ACCOUNT_ID:TOKEN`
- **Hugging Face**: huggingface.co/settings/tokens → `HF_TOKENS=hf_...`
- **AI Horde** ও **Pollinations**: key ছাড়াই চলে (ধীর হতে পারে)

একই provider-এর একাধিক key কমা দিয়ে দেওয়া যায়, তবে শুধু নিজের বৈধ account-এর key দাও।

## Render-এ চালাও (ফ্রি)
1. এই কোড GitHub repo-তে রাখো
2. render.com → New → Web Service → repo বেছে নাও
3. Build: খালি রাখো, Start: `npm start`
4. Environment-এ `.env.example`-এর নামগুলো বসাও। `ACCESS_CODE` দিলে শুধু কোড জানা লোক ব্যবহার করতে পারবে।

## সীমাবদ্ধতা
- ফ্রি টিয়ারে দিনে/মিনিটে লিমিট আছে; একটা ব্যর্থ হলে পরের provider-এ যায়।
- "এডিট" এখন img2img পদ্ধতিতে হয়। নির্দেশ মেনে নিখুঁত এডিট (যেমন FLUX Kontext) ফ্রি-তে নির্ভরযোগ্য নয়।
- API key কখনো GitHub-এ দিও না, শুধু Render-এর Environment-এ।

## Android APK (GitHub Actions)
Actions ট্যাব → সর্বশেষ "Build APK" রান → নিচে Artifacts থেকে `free-image-studio-apk` ডাউনলোড (zip-এর ভেতরে app-debug.apk)।
অ্যাপ খুলে "কী সেট করো" চাপো → `ACCOUNT_ID:API_TOKEN` বসাও। Token অবশ্যই শুধু Workers AI permission-এর scoped token হবে, Global API Key নয়।
