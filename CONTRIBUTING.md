# Contributing

欢迎用中文或英文提交 Issue 和 Pull Request。报告问题时请提供 Echo 版本、Android 版本、复现步骤、预期结果和实际表现。请用虚构数据复现，勿上传学生资料、真实照片、备份或任何签名文件。

Keep changes focused. Build with the [local instructions](README.en.md#build-on-windows). Test the affected flow and describe what you verified. For scheduling changes, cover overdue rounds, undo and month boundaries. Include a migration case when changing saved data.

Optional UI checks use Python 3, Playwright for Python and Microsoft Edge. Run `python src/tests/host.py` with synthetic data. The native checks in `src/tests/NativeCheck.java` require a JDK, the JVM org.json library and a sample image. Keep dependencies and generated files out of Git.

By submitting code you agree to distribute your contribution under the project's MIT license.
