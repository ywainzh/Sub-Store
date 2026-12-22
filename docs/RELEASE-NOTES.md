Shadowrocket 订阅目标版本适配更新，无数据结构变更。

- **Shadowrocket 默认导出格式按客户端 build 号自动适配**：
  - `Shadowrocket` 客户端在 `2.2.94(3537)` 之前版本解析 Clash YAML 中的 `client-fingerprint: chrome` 时会错误回落为 `Chrome120`，导致新版 VLESS + REALITY 节点握手失败；
  - 后端识别到 `Shadowrocket` User-Agent 且 build 低于 `3537`（或未携带数字 build）时，自动回退下发 `V2Ray`（Base64 URI，`fp=chrome`）格式；`3537` 及以上修复版继续使用 `Shadowrocket`（YAML）格式；
  - 显式指定 `?target=Shadowrocket` / `?target=V2Ray` 的请求与其它客户端（如 Clash / Mihomo）保持不变。
- **管理面板分享目标补充 `V2Ray / URI`**：
  - 在分享详情面板客户端格式列表中新增 `V2Ray / URI` 快捷选项，方便一键复制标准 URI 订阅链接。

本次没有数据格式迁移，现有认证、订阅启停、动态地区分组、分享链接和版本回退继续保留。

服务器只下载并运行本次发布包，无需编译。通过现有在线版本管理升级即可，详见 [部署手册](https://github.com/ywainzh/Sub-Store/blob/release/deploy/README.md)。
