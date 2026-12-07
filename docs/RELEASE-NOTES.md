重构前端卡片与主题界面、精简操作按钮并打通智能分享，同时同步上游 `v2.44.41` 核心协议解析与性能优化。

- 前端体验与卡片按钮精简：
  - 统一订阅、文件与分享卡片为现代卡片风格，并新增日间/夜间现代主题配色预设。
  - 订阅与文件卡片智能检测有效分享：已有分享直接「复制分享」公开 `/share/...?token=...` 链接，无分享则引导「创建分享」。
  - 去掉冗余的节点对比、克隆副本、导出配置、源配置跳转与 `⋯` 折叠菜单，每张卡片只保留核心操作。
  - 「分享」页中的「文件」分组与类型文案统一更名为「配置」。
- 后端同步上游 `v2.44.41` 核心 `proxy-utils` 协议能力与性能优化：
  - Mihomo / Clash：修复 VLESS 下行 REALITY 与 XHTTP REALITY `X25519MLKEM768` 判断，支持 XHTTP `max-receive-buffer-per-stream`、Snell v6 与 `clash` 小写目标别名。
  - Shadowrocket / URI：支持更多非标 VLESS / mieru URI，修复 Trojan / AnyTLS 密码编解码、VMess h2 多 host 与 WireGuard `allowed-ips` 解析。
  - 性能优化与多客户端支持：优化 YAML 解析与正则排序效率；同步 Surge、Loon、Quantumult X、Surfboard、sing-box 新协议支持。

本次没有数据格式迁移，现有认证、订阅启停、动态地区分组、分享链接和版本回退继续保留。

服务器只下载并运行本次发布包，无需编译。通过现有在线版本管理升级即可，详见 [部署手册](https://github.com/ywainzh/Sub-Store/blob/release/deploy/README.md)。
