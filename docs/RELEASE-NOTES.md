补齐两项上游协议兼容能力，保留本项目现有功能。

- VLESS / VMess AEAD 分享链接支持 finalmask：导入、修改和导出时保留 fm 参数，并正确处理特殊字符和 JSON 对象。
- Loon 支持 chrome147 TLS profile，保留来源明确指定的 profile，并在转换为 Mihomo 时使用兼容的 chrome 指纹。
- 后端基础版本更新至 2.39.8，前端基础版本保持 2.32.2。
- 移除不再使用的 README 星标图和 Star History 定时任务。

本次没有数据格式迁移，现有认证、订阅启停、动态地区分组、分享链接和版本回退继续保留。

服务器只下载并运行本次发布包，无需编译。通过现有在线版本管理升级即可，详见 [部署手册](https://github.com/ywainzh/Sub-Store/blob/release/deploy/README.md)。
