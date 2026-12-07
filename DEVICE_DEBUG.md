# 小米手环 7 NFC 真机调试记录

记录日期：2026-12-07。

## 环境

- 开发电脑：Apple Silicon Mac。
- 当前项目目录：`/Users/syl/codex-project/miband7-lab`。
- 原项目目录：`/Users/syl/cursor-project/miband7-lab`，迁移后保留。
- 真机：小米手环 7 NFC。
- 手机：Android 14。
- 官方配对 App：Zepp Life。
- 第三方表盘安装工具：Notify for Mi Band。

## 本地构建与预览

在项目根目录运行：

```sh
./build.sh
./preview.sh
```

预览地址：`http://127.0.0.1:3195`。服务是否仍在运行需现场检查。

- 表盘入口：`projects/classic-watchface/watchface/index.js`。
- 安装包：`projects/classic-watchface/dist/classic-watchface.bin`。
- 封面：`projects/classic-watchface/assets/l66/images/icon.png`。
- 迁移后已重建 `.venv`，构建通过，BIN 的 ZIP 完整性校验通过。
- 模拟器已目检画面，设备选择 `mi_band7`，画面为 192 × 490；能看到 `onInit`、`build` 日志。
- 2026-12-07 构建的 BIN SHA-256：`3e3e8285722f97ff82b33a04dcfdb0e8f7f587142da883ee23145e46c898ebbc`。

## 手机安装工具选择

最初尝试 MiBand7 表盘 App，但 Android 14 提示该应用面向旧版 Android，无法安装。未执行 ADB 跳过旧目标 SDK 限制的安装操作。

随后改用 Notify for Mi Band。用户已确认手机 App 安装成功，进入连接流程后遇到 Auth Key 要求。

新版 Zepp Life 没有在本次流程中验证出直接导入本地 BIN 的入口。示例 README 中的 `watch_skin_local` 方法注明仅适用于 Zepp Life 6.3.3 之前的版本；用户当前 Zepp Life 版本尚未确认。

## Auth Key 获取进度

Notify 提供的选项包括在线程序、其他程序、导入 magicalunicorn 身份验证密钥文件、导入 freemyband。

用户选择在线程序后，页面提供 Zepp、Xiaomi 账号选项。账号类型应与登录 Zepp Life 时实际使用的类型一致。用户已确认登录成功，但没有确认已显示、导入或保存 Auth Key。

处理原则：

- 不解除 Zepp Life 的手环绑定，不重置手环，避免改变当前配对状态及密钥。
- 连接冲突时可尝试强行停止 Zepp Life，保留绑定；此操作在本次聊天中仅作建议，未确认用户执行。
- 在线获取页面属于第三方服务；本次没有核实具体域名。
- 不在项目、日志或聊天中保存账号密码、验证码、Auth Key 或登录链接中的令牌。

## BIN 导入步骤（已提供，尚未确认完成）

1. 将 `projects/classic-watchface/dist/classic-watchface.bin` 从 Mac 传到手机，保留 `.bin` 后缀。
2. 在手机文件管理器中选中文件，使用“分享 / 发送 → Notify for Mi Band”。
3. 在 Notify 中按提示安装，等待蓝牙同步。
4. 若遇到固件限制或导入入口不同，依据实际提示继续处理。

## 当前状态与下一步

已确认：本地构建、包完整性、模拟器画面与生命周期日志；Notify 手机 App 已安装；在线密钥获取页面登录成功。

尚未确认：

- Auth Key 是否已获取并导入 Notify。
- Notify 是否成功连接手环。
- BIN 是否成功同步，以及真机是否显示表盘。
- 真机数据读取、长按编辑、点击跳转、息屏与亮屏行为。
- 真机 JS 日志或断点调试能力。本次日志验证仅针对模拟器。

下一步先确认密钥导入和 Notify 连接，再同步现有示例包，验证显示与交互。正式设计前可制作数据探测表盘，逐项核实字段在此固件上的有效性；通用 Zepp API 或模拟器支持不等于手环真机支持。

## 参考资料

- [Notify：手环 7 表盘安装](https://www.mibandnotify.com/tutorial/mi-band-7/watchfaces/install-watchface--1659.html)
- [Notify：Auth Key 获取说明](https://www.mibandnotify.com/tutorial/p/m--auth-key-code)
- [classic-watchface 项目说明](https://github.com/matusmisiak/classic-watchface)
- [Zepp OS 1.0 表盘数据类型](https://docs.zepp.com/docs/1.0/watchface/api/hmUI/widget/data_type/)
