# নূরুল কুরআন — GitHub + Android APK + Website

## কীভাবে কাজ করবে
- Website: Netlify-তে এই repository-এর root folder deploy হবে।
- Android: GitHub Actions Capacitor Android project তৈরি করে installable Debug APK build করবে।
- Release: `v1.0.0`-এর মতো tag push করলে GitHub Release তৈরি হবে এবং `noorul-quran.apk` attach হবে।
- Website-এর **Download APK** button GitHub-এর latest Release থেকে APK নামাবে। আলাদা করে website folder-এ APK upload করতে হবে না।

## 1. GitHub-এ push
প্রথমে GitHub-এ `SayemSamir/Noorul-Quran` repository তৈরি/খালি রাখুন। তারপর project folder-এ PowerShell:

```powershell
git init
git branch -M main
git add .
git commit -m "Prepare Noorul Quran website and Android build"
git remote add origin https://github.com/SayemSamir/Noorul-Quran.git
git push -u origin main
```

যদি `origin` আগে থেকেই থাকে, `git remote set-url origin https://github.com/SayemSamir/Noorul-Quran.git` ব্যবহার করুন।

## 2. প্রথম APK Release তৈরি
```powershell
git tag v1.0.0
git push origin v1.0.0
```
তারপর GitHub → repository → Actions-এ `Build Android APK and publish Release` workflow দেখুন।
Build শেষ হলে GitHub → Releases-এ `Noorul Quran v1.0.0` এবং `noorul-quran.apk` থাকবে।

`workflow_dispatch` দিয়েও Actions tab থেকে manual build করা যায়। Manual run-এ APK Actions → workflow run → Artifacts থেকে পাওয়া যাবে; Release তৈরি করতে version tag push করতে হবে।

## 3. Website deploy (Netlify)
1. Netlify-তে **Add new project → Import an existing project**।
2. GitHub connect করে `SayemSamir/Noorul-Quran` select করুন।
3. Build command ফাঁকা রাখুন; Publish directory `.` দিন।
4. Deploy করুন। পরবর্তীতে `main` branch-এ push করলে website auto update হবে।

## 4. পরের version release
Website-এ পরিবর্তন করে `main`-এ push দিন, তারপর নতুন version tag দিন:

```powershell
git add .
git commit -m "Update Noorul Quran"
git push
git tag v1.0.1
git push origin v1.0.1
```
প্রতিটি নতুন Release-এর APK website-এর একই Download button থেকে পাওয়া যাবে।

## গুরুত্বপূর্ণ
- এই workflow Capacitor দিয়ে Android wrapper তৈরি করে এবং debug-signed APK দেয়; Android ফোনে install করা যাবে।
- এটি Play Store-এর production-signed AAB নয়। Play Store release চাইলে আলাদা upload-keystore এবং GitHub Secrets দিয়ে signing setup করতে হবে।
- `android/` folder workflow-এ তৈরি হয়, তাই `.gitignore`-এ রাখা হয়েছে।
- API key, password, `.env`, keystore বা signing password GitHub-এ commit করবেন না।
- Website-এর APK button কাজ করার জন্য repository অবশ্যই `SayemSamir/Noorul-Quran` হতে হবে, অথবা `index.html`-এর `repo` variable-এ নিজের owner/repository বসাতে হবে।
