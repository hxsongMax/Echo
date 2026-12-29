![Echo — 让每一次学习都有回响。](https://github.com/hxsongMax/Echo/raw/refs/heads/main/docs/cover.png)

[简体中文](README.md)　/　**English**　　[Download for Android](https://github.com/hxsongMax/Echo/releases/latest) · [Changelog](CHANGELOG.md)

# Echo

**You study. Echo remembers when to review.**

Write down “Math · Inscribed angles · page 86” and put your phone away. Echo schedules the next review, so your textbooks, notebooks and corrected exercises can stay on your desk.

<table>
<tr>
<td width="33%"><img src="docs/today.png" alt="Today · 今日复习"></td>
<td width="33%"><img src="docs/plan.png" alt="Plans · 复习方案"></td>
<td width="33%"><img src="docs/insights.png" alt="Insights · 学习统计"></td>
</tr>
</table>

<sub>Running app UI with fictional data, showing today’s list, schedule selection and study statistics. The current app interface is in Chinese.</sub>

## A progress ring that follows the light

In 3.0.1 the ring takes its colors from the lake, from soft gold at sunrise through ice blue and rose to silver-blue at night. A brief glint circles the ring when you finish the last task. Completed items stay visible for review.

This release also brings offline task sharing. Teachers can print a code with topics and review schedules on a worksheet. Students scan it, check the study date and select what to import. [See the QR format and examples](docs/QR.md).

## Why I built it

As a first-year communications engineering student working as a tutor, I saw how hard it was for parents to track what their children had learned, which pages were due and what they had missed. I wanted a learning app that would help students put their phones down as soon as possible.

## A week with Echo

1. Tap **＋** to record a topic or an English word count. Add a page, note or photo if useful. Paste multiple lines to create separate entries.
2. Choose days 1, 2, 5 and 7. A Monday lesson returns on Tuesday, Wednesday, Saturday and the following Monday. Fixed intervals are also available.
3. Review on paper and check off the task. Missed rounds for one item appear together. Postpone, skip or archive mastered topics without losing their history.

Use the calendar to filter subjects or add earlier lessons. Move a cover over a photo to rehearse answers. Share a daily checklist or weekly report with family. Reports omit study photos and include the full name if provided. Nicknames are used for greetings and reminders. Exam countdowns and both daily reminders are optional.

Create a task QR poster in the profile tab or scan one from the home screen. On-device recognition works with the camera or a photo. Review the dates and select items before importing. [Wire format and samples](docs/QR.md) are available for worksheet authors. Codes contain plain or compressed data, including any notes. Check for personal information before sharing. Turn off animated scenery in Settings for a still landscape.

## Install and back up

Use Android 8.0 or later with an up-to-date WebView. Download the APK and corresponding SHA-256 file from [Releases](https://github.com/hxsongMax/Echo/releases/latest). Back up before upgrading and install over the existing official version.

Echo runs offline without an account or Android Internet permission. Reminders depend on notification permissions and battery settings. Uninstalling removes local records. Store exported ZIPs privately as they contain unencrypted profile data, history and photos.

## Build on Windows

Install JDK 17, Android SDK Platform 35 and Build Tools 35.0.0. Set `JAVA_HOME` and `ANDROID_HOME`, then run from the repository root in PowerShell 7.

```powershell
./src/build.ps1
```

The script produces `Echo-local.apk` and keeps a reusable local keystore under `%LOCALAPPDATA%\EchoBuild`. Local signatures differ from official releases. Use a separate test device or emulator. The app packages Java and local WebView assets. No Node.js installation is required.

[Contributing](CONTRIBUTING.md) · [Roadmap](ROADMAP.md) · [MIT](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)
