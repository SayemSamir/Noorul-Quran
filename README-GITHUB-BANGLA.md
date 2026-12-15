# Noorul Quran — GitHub Upload, App Build ar Netlify Deploy Guide

## সঠিক flow (আপনার idea প্রায় ঠিক, শুধু শেষ step বদল)

একটাই GitHub repo থেকে **দুটো জিনিস আলাদাভাবে** বের হবে:

1. **Website** → Netlify deploy (app-এর zip লাগবে না, আমাকেও কিছু দিতে হবে না)
2. **Android App (APK)** → GitHub Actions build করবে (Capacitor দিয়ে আপনার website-টাকেই app বানানো হয়)

অর্থাৎ: GitHub upload → Netlify-তে website live + Actions-এ APK ready — দুটোই এক repo থেকে।

---

## কোন version কী লাগবে (সব ready করা আছে)

| জিনিস | Version | কোথায় সেট করা |
|---|---|---|
| Node.js | 20 LTS | workflow-তে `setup-node@v4` |
| Java (JDK) | 17 (Temurin) | workflow-তে `setup-java@v4` — Capacitor 6-এর জন্য JDK 17 লাগে |
| Capacitor | 6.x | `package.json`-এ (`@capacitor/core`, `@capacitor/android`, `@capacitor/cli`) |
| Android SDK | GitHub runner-এ pre-installed (API 34/35) | নিজে কিছু লাগবে না |
| Gradle | Capacitor project-এর wrapper (auto) | `cap add android` তৈরি করবে |
| App ID | `com.gazisayem.noorulquran` | `capacitor.config.json`-এ — চাইলে বদলাতে পারেন, কিন্তু একবার নিলে পরে বদলাবেন না (Play Store-এর জন্য) |
| App version | 1.0.0 | `package.json`-এ |

আপনার PC-তে **কিছুই install করতে হবে না** — সব GitHub Actions server-এ হবে।

---

## Step 1: GitHub-এ repo বানান

1. github.com-এ login করুন → উপরে **+** → **New repository**
2. Repository name দিন, যেমন: `noorul-quran`
3. **Public** select করুন → **Create repository**

## Step 2: Website files upload করুন

আমি যে `surah-website.zip` দিয়েছি, সেটা unzip করলে ভিতরে পাবেন: `index.html`, `assets/`, `images/`, `reciters/`।

**সহজ উপায় (recommended): GitHub Desktop**
1. PC-তে [GitHub Desktop](https://desktop.github.com) install করুন, login করুন
2. **File → Clone repository** → আপনার `noorul-quran` repo নামান
3. Repo folder-এ website files + এই kit-এর files (`.github/`, `package.json`, `capacitor.config.json`, `netlify.toml`, `.gitignore`) copy করুন
4. Desktop-এ দেখাবে → summary লিখে **Commit** → **Push**

**Browser দিয়ে upload করলে:** প্রায় 900+ file আছে, browser upload ধীর হবে আর মাঝে মাঝে fail করে। তাই Desktop-ই ভালো।

> নোট: একটা file-ও 100MB-এর বড় নয় (সবচেয়ে বড় index.html ~37MB), তাই GitHub-এ কোনো সমস্যা হবে না।

## Step 3: Android App (APK) বানান — GitHub Actions

1. GitHub repo-তে **Actions** tab-এ যান
2. বামে **Build Android App** workflow select করুন
3. **Run workflow** button → **Run workflow** confirm করুন
4. সবুজ ✓ হলে (5–10 মিনিট লাগতে পারে), নিচে **Artifacts**-এ `noorul-quran-apk` zip পাবেন → download করুন
5. Zip-এর ভিতরে `app-debug.apk` — phone-এ পাঠিয়ে install করে test করুন (প্রথমবার "unknown sources" allow করতে বলবে)

প্রতিবার website-এ change করে push করলেই Actions auto-run হয়ে নতুন APK দেবে (workflow-তে push trigger দেওয়া আছে)।

## Step 4: Website Netlify-তে deploy করুন

**উপায় A — GitHub থেকে (best, auto-update):**
1. [app.netlify.com](https://app.netlify.com)-এ login → **Add new site → Import an existing project**
2. GitHub connect করে `noorul-quran` repo select করুন
3. Build settings: **Publish directory** = `.` (আগের fields খালি রাখুন — `netlify.toml` দেওয়া আছে, Netlify নিজেই পড়ে নেবে)
4. **Deploy site** → `https://your-name.netlify.app` link পেয়ে যাবেন

**উপায় B — Drag & Drop:**
Netlify dashboard → **Sites** → পুরো `surah-website` folder-টা drag করে ছেড়ে দিন।

এরপর থেকে GitHub-এ push করলেই Netlify auto-deploy করে নতুন version live করে দেবে।

## Step 5 (পরে, ঐচ্ছিক): Play Store-এর জন্য Release version

`app-debug.apk` শুধু test-এর জন্য। Play Store-এ দিতে হলে signed **AAB** লাগবে:

1. Keystore বানান (একবার): `keytool -genkey -v -keystore noorul-quran.keystore -alias noorul -keyalg RSA -keysize 2048 -validity 10000`
2. GitHub repo **Settings → Secrets and variables → Actions**-এ এই secrets দিন: `KEYSTORE_BASE64`, `KEY_ALIAS`, `KEY_STORE_PASSWORD`, `KEY_PASSWORD`
3. Workflow-তে release build-এর step যোগ করতে হবে (লাগলে আমাকে বলবেন, তৈরি করে দেব)
4. Play Console account লাগবে (one-time $25) — সেখানে AAB upload করবেন

**সতর্কতা:** keystore file আর password হারালে ওই app ID দিয়ে আর update দিতে পারবেন না। নিরাপদ জায়গায় রেখে দিন।

---

## ভবিষ্যতে change করলে কী করবেন

1. আমাকে বললেই আমি website update করে নতুন `surah-website.zip` দেব, অথবা শুধু বদলানো `index.html` দেব
2. GitHub Desktop দিয়ে ওই file repo-তে copy করে Commit + Push
3. Netlify auto-deploy হয়ে website update হয়ে যাবে
4. Actions auto-run হয়ে নতুন APK দেবে

## সমস্যা হলে

- **Actions fail হলে:** লাল ✕-এ click করে কোন step fail হলো দেখুন; screenshot আমাকে পাঠালে ঠিক করে দেব
- **Netlify deploy fail হলে:** Publish directory `.` দেওয়া আছে কিনা খেয়াল করুন
- **APK install না হলে:** phone-এ Settings → unknown apps permission দিন
