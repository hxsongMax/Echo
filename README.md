![Echo — 让每一次学习都有回响。](https://github.com/hxsongMax/Echo/raw/refs/heads/main/docs/cover.png)

**简体中文**　/　[English](README.en.md)　　[下载 Android 安装包](https://github.com/hxsongMax/Echo/releases/latest)　·　[更新记录](CHANGELOG.md)

# Echo

**你负责学习，Echo 负责记住什么时候该复习。**

一本写满批注的课本，一叠订正过的试卷，还有半页没背熟的单词。它们可以留在书桌上。在 Echo 里记下「数学 · 圆周角定理 · 第 86 页」，下次复习时，就知道该翻到哪里。

<table>
<tr>
<td width="33%"><img src="docs/today.png" alt="Today · 今日复习"></td>
<td width="33%"><img src="docs/plan.png" alt="Plans · 复习方案"></td>
<td width="33%"><img src="docs/insights.png" alt="Insights · 学习统计"></td>
</tr>
</table>

<sub>实际应用前端使用虚构学习记录运行截图。依次为今日清单、方案选择和深色模式下的学习统计。</sub>

## 一款希望你尽快放下手机的学习软件

我是通信工程专业的大一学生。做家教时，我发现家长很难每天理清孩子前几天学了什么、今天该复习哪几页、上次漏了哪一项。这些问题催生了 Echo。

我希望学生记录完就能把手机放下。复习依旧可以在课本、笔记和错题本上进行，家长也能从一张清单里了解进度。

## 从一条记录开始

1. **记下内容**　点「＋」，选学科，填标题或英语词数。页码、备注、照片都可选。粘贴多行文字可以一次记下多项。
2. **看一眼日期**　选定学习后第 1、2、5、7 天复习。周一学的内容会在周二、周三、周六和下周一出现。也可以固定每隔几天复习一次。
3. **合上手机去复习**　完成后打勾。漏掉多轮时，同一条内容合并显示。可以延期、跳过或标记为已掌握，历史记录仍可查看。

| 想做什么 | 在哪里找 |
| --- | --- |
| 用照片抽背 | 在复习页拖动挡板，按住查看答案 |
| 看下周安排、补记昨天的内容 | 在日历选日期，按学科筛选 |
| 告诉家长今天的进度 | 首页分享清单，「我的」分享周报。图片不含学习照片，填写过的完整姓名会显示在报告中 |
| 修改称呼、考试和提醒 | 在「我的」点姓名修改昵称，进入设置调整考试倒计时和两次本机提醒 |

## 安装与数据

需要 Android 8.0 或以上及较新的系统 WebView。从 [Releases](https://github.com/hxsongMax/Echo/releases/latest) 下载 APK 和同名 `.sha256` 文件。升级前建议先导出 ZIP，保留原应用直接覆盖安装。

无需登录，应用未申请联网权限。通知需系统授权，省电策略可能影响准时性。学习数据保存在本机，卸载会移除本机记录。备份包含姓名、学习记录和照片，属于未加密的个人文件，请妥善保管。

## 在 Windows 构建

准备 JDK 17、Android SDK Platform 35 和 Build Tools 35.0.0，设置 `JAVA_HOME`、`ANDROID_HOME`。在仓库根目录用 PowerShell 7 执行以下命令。

```powershell
./src/build.ps1
```

输出 `Echo-local.apk`。首次构建在 `%LOCALAPPDATA%\EchoBuild` 创建个人测试密钥，后续本地构建沿用。自签构建与正式版签名不同，请使用独立测试设备或模拟器。项目采用 Java 和本地 WebView，前端资源随包提供，无需安装 Node.js。

[参与开发](CONTRIBUTING.md)　·　[后续计划](ROADMAP.md)　·　[MIT](LICENSE)　·　[第三方声明](THIRD_PARTY_NOTICES.md)
