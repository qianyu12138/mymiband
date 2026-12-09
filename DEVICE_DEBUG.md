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

截至 2026-12-08，用户已确认通过 Notify 安装后的 PROBE V4 在小米手环 7 NFC 上启动成功，并完成 40 项切换测试。此前 runtime.type=2 与源码包不匹配导致的启动问题，在改为 type=0 后得到真机成功反馈。认证密钥的具体导入操作没有单独记录，但安装链路现已完成真机验证。

尚未确认：

- 长按编辑、跳转其他应用、息屏与亮屏行为。
- 真机 JS 日志或断点调试能力。本次日志验证仅针对模拟器。

## PROBE V4 真机数据结果（2026-12-08）

来源：用户反馈“8 9 10 38 39 40 不支持，其他都支持”。编号按 `projects/data-probe/watchface/index.js` 的 fields 数组从 1 开始，对应本次设备与固件，不外推到其他设备。

| 编号 | 支持读取的数据 |
| --- | --- |
| 1–7 | 小时、分钟、秒、年、月、日、星期 |
| 11 | 电量 |
| 12–13 | 步数、步数目标 |
| 14–15 | 热量、热量目标 |
| 16 | 最近一次心率 |
| 17 | 距离（米） |
| 18–19 | 今日 PAI、累计 PAI |
| 20–21 | 站立次数、站立目标 |
| 22–23 | 燃脂时长、燃脂目标 |
| 24–25 | 血氧、血氧结果码 |
| 26 | 压力 |
| 27 | 佩戴状态 |
| 28–32 | 城市、当天预报天气类型、最高温、最低温、预报天数 |
| 33–36 | 日出小时、日出分钟、日落小时、日落分钟 |
| 37 | 睡眠分段数量 |

不支持：8 农历月、9 农历日、10 节气、38 音乐标题、39 音乐歌手、40 播放状态。共 34 项支持、6 项不支持。

边界：用户未提供各项原始读数或刷新对照；“支持”记录为接口可读取反馈，不代表读数准确性及实时性已逐项核实。心率是最近测量值；睡眠仅测试分段数，未测试总时长或每段内容；当前温度不在此次 JS 探测清单中。

## 参考资料

## Sport Gauge 真机安装包（2026-12-08）

- 项目：`projects/sport-gauge`，appId 26233，版本 1.0.0，l66，runtime.type=0。
- 构建：`./build.sh projects/sport-gauge`。
- BIN：`projects/sport-gauge/dist/sport-gauge.bin`；封面：`projects/sport-gauge/assets/l66/images/icon.png`。
- 按确认的 HTML 排版移植：弧形电量、日期星期年、大时分、独立秒环、距离与步数、紧凑高低温与天气、冷暖刻度温度仪表、底部城市。
- 字体：Rajdhani SemiBold 已转为图片字形，字体和 OFL 许可保留在项目 fonts 目录，不依赖手环安装字体或联网。
- 数值：时分秒读取系统 TIME，每秒刷新；电量、步数、距离与预报每 15 秒读取一次设备已有数据，不主动联网获取天气。DISTANCE 原始米值转换为 km。
- 当前温度仍由已真机验证的 TEXT_IMG + WEATHER_CURRENT 绑定显示；没有写入示例温度或覆盖系统值。由于 JS 原始当前温度读取尚未确认，本包不绘制依赖该数值的三角指示器和范围条当前位置标记，温度数字使用中性色，冷暖刻度保持设计颜色。
- 秒环在真机上持续显示系统秒数，不提供 HTML 设计预览用的暂停时间功能。
- 本地验证：包入口和运行时匹配、ZIP 完整性、模拟器目检和每秒刷新；检查覆盖电量 100%/0%、跨日跨年、五位步数、公里换算、预报负温/零值、缺少天气与定时器清理。
- 本次运动表盘本身尚未在真机验证。安装方法沿用 Notify 导入 BIN。

2026-12-09 更新至 1.0.1（code 2）：新增 `IMG_POINTER`，原生绑定 `WEATHER_CURRENT`，透明三角指示器位于温度刻度外侧，缺失数据时不显示。此版本恢复了指针组件，但该绑定的真机进度映射尚未校准；不能声称固定 −20 至 40°C 刻度已经与原生进度一致。本地模拟器对 WEATHER_CURRENT 的进度使用天气图标索引，不能用于验证温度角度。请在真机上对照显示温度、指针位置和刻度核对。交付文件 `projects/sport-gauge/dist/sport-gauge-1.0.1.bin`。

PROBE V5（1.0.5）已移除 V4 中不支持的 6 项，保留 34 项并在第 1 项新增当前温度，共 35 项，编号与 V4 不同。当前温度使用 `TEXT_IMG` 绑定 `WEATHER_CURRENT`，不设置 `text` 覆盖绑定；显示 `VISUAL CHECK` 表示需要人工核对屏幕读数。2026-12-08 用户确认当前温度在真机上支持。该结果确认系统组件能显示当前温度，不代表已取得 JS 原始数值读取接口；具体温度数值及实时性未作对照记录。

- [Notify：手环 7 表盘安装](https://www.mibandnotify.com/tutorial/mi-band-7/watchfaces/install-watchface--1659.html)
- [Notify：Auth Key 获取说明](https://www.mibandnotify.com/tutorial/p/m--auth-key-code)
- [classic-watchface 项目说明](https://github.com/matusmisiak/classic-watchface)
- [Zepp OS 1.0 表盘数据类型](https://docs.zepp.com/docs/1.0/watchface/api/hmUI/widget/data_type/)

2026-12-09 更新至 1.0.2（code 3）：高低温改为原生 TEXT，由 JS 按实际预报值插值计算冷暖色；中间色带按当天低温至高温计算，缺少数据或范围颠倒时变灰。温度盘改用 30 段原生 ARC_PROGRESS，每段按 −20～40°C 刻度对应温度计算颜色。超出量程只限制颜色，不改变读数。当前温度数字及指针保留原生绑定，未取得 JS 当前温度原始值。ARC_PROGRESS 按官方文档的三点钟零度设置；本地模拟器实现使用十二点钟零度，不能据此校准真机角度。打包和入口行为检查已通过，真机显示待确认。

2026-12-09 用户确认，清理冗余资源前的 Sport Gauge 正式首版可以在同一只小米手环 7 NFC 上正常安装。后续出现“同步失败”，首次失败版本和失败进度尚待确认。首版安装成功是对比基线，目前没有证据将失败归因于包体积或某个 JS 控件。
