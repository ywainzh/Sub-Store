# Muse 节点上传接口

接口：`POST https://sub-store.0222999.xyz/api/integrations/muse/nodes`。
使用独立的 `Authorization: Bearer <Muse密钥>`，不需要网页登录或 Cookie。
该密钥只允许此上传接口，不能读取管理数据、执行脚本、修改其他订阅或管理版本。
管理 API token、分享 token 和 Muse 密钥分别使用，不能相互替代。

## 请求模板

`Content-Type: application/json`，UTF-8 JSON：

```json
{
  "name": "Muse-香港",
  "mode": "merge",
  "dryRun": false,
  "nodes": [
    {
      "name": "Muse-HK-01",
      "type": "vless",
      "server": "your-node.example.com",
      "port": 443,
      "uuid": "11111111-1111-4111-8111-111111111111",
      "tls": true,
      "servername": "your-sni.example.com",
      "network": "tcp",
      "flow": "xtls-rprx-vision",
      "client-fingerprint": "chrome",
      "reality-opts": {
        "public-key": "YOUR_REALITY_PUBLIC_KEY",
        "short-id": "ab12"
      },
      "udp": true
    }
  ]
}
```

所有服务器地址、UUID、密码、SNI、REALITY 公钥和 short-id 必须换成实际配置。
上面是 REALITY 示例；普通 VLESS TLS 不应携带 `reality-opts`，不使用 Vision 时删除 `flow`。

| 字段 | 要求 |
| --- | --- |
| `name` | 必填，订阅名称，1–100 字符，无首尾空格、斜杠、反斜杠、控制字符；建议 `Muse-香港` 等独立名称 |
| `mode` | 可选，默认 `merge`：按节点名新增或更新，保留未上传的节点；`replace`：仅替换此 Muse 订阅的全部节点 |
| `dryRun` | 可选布尔值，默认 `false`；`true` 校验并计算结果，不写入订阅或组合 |
| `nodes` | 必填，1–500 个 Mihomo 节点对象；单个订阅最终最多 500 个节点，请求最大 512 KiB |

顶层只允许这四个字段。一次请求对应一条订阅；多条订阅分别请求，可以加入同一个组合。
`nodes` 使用对象数组，不接受节点 URI 字符串、Base64 订阅、带规则的完整 Clash 配置或远程订阅 URL。

## YAML 上传（v0.2.7 起）

同一接口、同一密钥支持 UTF-8 YAML。推荐 `Content-Type: application/yaml`，也兼容
`text/yaml`、`application/x-yaml`、`text/x-yaml`，可附加 `charset=utf-8`。
响应仍为 JSON，认证、节点校验、合并与完整分享同步行为与 JSON 上传相同。

YAML 顶层使用 `name`、`mode`、`dryRun`、`nodes`；节点列表也可用 Mihomo 常见的 `proxies` 字段。
`nodes` 与 `proxies` 只能选择一个。顶层 `name` 是 Sub-Store 订阅名称，必须提供。
不接受 `rules`、`proxy-groups`、`dns` 等完整配置字段，不覆盖现有 Clash-Full 规则。

保存为 `nodes.yaml`，将占位符替换为实际节点参数：

```yaml
name: Muse-导入节点
mode: merge
dryRun: false
proxies:
  - name: Muse-US-VLESS-01
    type: vless
    server: YOUR_NODE_SERVER
    port: 443
    uuid: "YOUR_NODE_UUID"
    tls: true
    servername: YOUR_NODE_SNI
    network: tcp
    udp: true
  - name: Muse-HK-HY2-01
    type: hysteria2
    server: YOUR_NODE_SERVER
    port: 443
    password: "YOUR_NODE_PASSWORD"
    sni: YOUR_NODE_SNI
    udp: true
```

```bash
curl --fail-with-body -X POST \
  'https://sub-store.0222999.xyz/api/integrations/muse/nodes' \
  -H 'Authorization: Bearer YOUR_MUSE_KEY' \
  -H 'Content-Type: application/yaml' \
  --data-binary @nodes.yaml
```

首次建议 `dryRun: true` 预检，再改为 `false` 正式保存。端口使用整数，布尔值使用 `true` / `false`；
密码、UUID、公钥、short-id 等建议用引号，防止纯数字或特殊字符被解析为其他类型。
支持注释，必须只有一个 YAML 文档，字段名不能重复；不使用锚点、别名、合并键或自定义标签。
原始 YAML 与转换后的请求均受 512 KiB 限制，错误不会部分保存，也不会返回节点密码或原文。

## 节点格式

每个节点必须有 `name`、`type`、`server`、`port`。
`name` 必须在当前批次唯一，最多 128 字符，不含首尾空格、斜杠和控制字符。
建议用 `Muse-HK-01`、`Muse-JP-01`、`Muse-US-01`，让动态地区脚本识别国家；名称不能识别时进入「未识别地区」。
节点名称避免与其他订阅节点或分组重复，本接口会检查当前批次、本地组合成员及模板分组，远程订阅重名仍由上传方避免。
节点名是更新依据：同名节点更新连接参数；改名后旧节点在 `merge` 下仍保留，删除旧名可用 `replace`。

`server` 为主机名或 IP，不含 `https://` 等 URL 前缀；`port` 必须为 1–65535 的整数。
布尔字段使用 `true` / `false`，不要传字符串。协议、密码、TLS、传输字段使用 Mihomo 格式：

| `type` | 关键字段 |
| --- | --- |
| `vless` | `uuid` 必填；TLS 用 `tls` / `servername`；REALITY 需 `tls: true` 和 `reality-opts.public-key`，公钥为 43 字符 Base64url，short-id 为偶数长度、最多 16 位十六进制字符串 |
| `vmess` | `uuid`、`cipher` 必填，例如 `cipher: "auto"`，通常 `alterId: 0`；TLS 与 WS 参数按实际配置 |
| `trojan` | `password` 必填，通常同时设置 `sni` |
| `ss` | `cipher`、`password` 必填，例如 `aes-128-gcm` / `chacha20-ietf-poly1305`；SS2022 使用协议对应的实际 Base64 密钥 |
| `hysteria2` | `password` 必填，TLS 名称为 `sni`；启用混淆时使用 `obfs: "salamander"` 和非空 `obfs-password` |
| `tuic` | `uuid`、`password` 必填；通常设置 `sni`、`congestion-controller`、`udp-relay-mode` |
| `socks5` / `http` | 有认证时提供 `username`、`password`；HTTPS 代理按实际配置设置 `tls: true` |

完整参数可参考 [Mihomo 官方出站代理文档](https://wiki.metacubex.one/config/proxies/)。
不允许 `process`、`supported`、`resolved`、`subscriptions`、`dialer-proxy`、`underlying-proxy`、以 `_` 开头的内部字段或原型字段。
仅上传独立可用节点，不上传脚本、规则、分组、链式代理引用。

HY2 示例（替换真实连接参数）：

```json
{
  "name": "Muse-美国",
  "nodes": [
    {
      "name": "Muse-US-HY2-01",
      "type": "hysteria2",
      "server": "your-node.example.com",
      "port": 443,
      "password": "YOUR_HY2_PASSWORD",
      "sni": "your-sni.example.com",
      "udp": true
    }
  ]
}
```

## curl

将请求保存为 `nodes.json`，用实际 Muse 密钥请求：

```bash
curl --fail-with-body -X POST \
  'https://sub-store.0222999.xyz/api/integrations/muse/nodes' \
  -H 'Authorization: Bearer YOUR_MUSE_KEY' \
  -H 'Content-Type: application/json' \
  --data-binary @nodes.json
```

首次创建并保存返回 HTTP 201，更新或预检返回 HTTP 200，响应示例：

```json
{
  "status": "success",
  "data": {
    "name": "Muse-香港",
    "created": true,
    "mode": "merge",
    "dryRun": false,
    "received": 1,
    "added": 1,
    "updated": 0,
    "unchanged": 0,
    "removed": 0,
    "total": 1,
    "collection": "大海的海",
    "file": "Clash-Full",
    "validation": "mihomo-conversion",
    "connectivityChecked": false,
    "message": "导入成功，刷新原 Clash-Full 分享订阅即可同步"
  }
}
```

整批校验通过才保存，不会部分接受错误节点。重试相同请求不会重复创建订阅或组合成员。
只更新 Muse 创建的同名订阅，已有其他来源同名订阅返回 409。停用或手工修改 Muse 订阅处理流程后也返回 409，先在管理页面处理。
默认将订阅加入「大海的海」，由既有 `Clash-Full` 注入处理器与动态分组脚本同步。
原文件内容、规则、处理器和分享 token 均保留；不创建或重建分享链接。
上传成功后更新客户端原 `Clash-Full` 完整分享订阅，无需重新导入配置。
验证范围是输入格式和 Mihomo 转换，不包含真实节点连通性、出口地区或网站解锁测试。

| HTTP | 含义 |
| --- | --- |
| 400 | 请求、YAML 格式、节点参数或 Mihomo 转换无效 |
| 401 | 缺少或错误的 Muse 密钥 |
| 409 | 订阅名称冲突、手工停用/修改、节点名称冲突或目标配置异常 |
| 413 | 请求超出大小限制 |
| 415 | 未使用支持的 JSON / YAML Content-Type |
| 429 | 请求过多；每分钟最多 120 次尝试，按 `Retry-After` 等待 |
| 503 | 服务器未配置 Muse 密钥 |
| 500 | 存储或内部处理失败，请联系管理员 |

## 服务器密钥配置

在仓库外生成一份私有密钥文件，生成器不会打印密钥且不会覆盖已有文件：

```powershell
node deploy/muse-key.cjs --output "$env:USERPROFILE/.local/share/sub-store-private/muse-credentials.json"
```

生产 `/etc/sub-store/app.env` 中设置 `SUB_STORE_MUSE_TOKEN_HASH=<私有文件中的 tokenHash>`。
可选 `SUB_STORE_MUSE_COLLECTION=大海的海`、`SUB_STORE_MUSE_FILE=Clash-Full`。
未配置哈希时接口关闭。配置只存密钥 SHA-256 哈希，明文密钥仅交给 Muse，不放入 Git、URL、服务数据、导出或日志。
密钥由 Node `crypto.randomBytes(32)` 生成，哈希用等长摘要进行 `timingSafeEqual` 比较，见 [Node.js crypto 官方文档](https://nodejs.org/api/crypto.html)。
变更配置后执行 `sudo systemctl restart sub-store`。轮换时生成新的私有文件并替换哈希，旧密钥立即失效；删除哈希并重启可关闭接口。
Windows 私有目录应限制为当前用户读取。部署遵循 [发布手册](../deploy/README.md)，服务器不编译。
