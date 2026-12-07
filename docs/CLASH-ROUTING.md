# Clash 分流配置文件操作手册（单个 / 多个）

> 适用：用户明确要求新建或维护带分流规则的完整 Clash / Mihomo 配置文件。
> **新建成功 → 检测正常 → 汇报结果并结束。** 单个文件、多个文件都不自动执行分享流程。

仅导入单条或多条节点订阅时，执行 [订阅操作手册](SUB-IMPORT.md) 即可。
维护已经在客户端使用的 `Clash-Full` 时，当前分组与刷新方式以 [SHARE-REFRESH.md](SHARE-REFRESH.md) 为准。

## 0. 区分订阅、组合、配置文件与分享

| 对象 | 用途 | 创建接口 | 默认结束条件 |
| --- | --- | --- | --- |
| 单条订阅 `sub` | 保存本地节点或机场来源，一条可包含多个节点 | `POST /api/subs` | 创建、回读与检测通过 |
| 多条订阅 | 批量保存多个独立来源 | 逐个 `POST /api/subs` | 逐条创建、逐条检测通过 |
| 组合订阅 `collection` | 合并明确指定的来源 | `POST /api/collections` | 成员与组合输出检测通过 |
| 完整配置文件 `file` | 保存节点注入、代理组、DNS 和分流规则 | `POST /api/files` | 保存、预览与配置检查通过 |
| 分享记录 `token` | 让指定资源通过分享链接访问 | `POST /api/token` | 仅在任务明确要求分享时处理 |

多个同名 `Clash-Full` 分享卡片可以指向同一份文件；修改文件内容不需要再创建分享记录。
新建订阅不自动升级为创建组合、配置文件或分享。仅在任务明确要求相应对象时执行对应流程。

所有管理接口都需要有效的管理 Cookie 或 Bearer API token；包括本机回环请求。
分享 token 仅用于 `/share/`，不能当作管理凭据。接口中的 `:name` 必须 URL 编码。

## 1. 当前完整配置的组成

### 1.1 文件类型与原始模板

- `type: "mihomoConfig"`。
- `sourceType: "local"`；`content` 保存原始 YAML 模板，不能使用会丢弃本地内容的 `sourceType: "none"`。
- 保留用户要求的 `mode`、`dns`、`rules`、`rule-providers` 与功能分组。
- 模板不写死动态节点或地区列表。已有配置以管理 API 回读的原文件为基础，只改任务要求的内容。

### 1.2 注入节点，再生成动态地区组

当前 `Clash-Full` 的处理器按以下顺序执行：

1. `Add Proxies From Subscription Operator` 从组合「大海的海」注入启用节点，替换顶层 `proxies`。
2. 内联 `Script Operator` 执行 [dynamic-region-groups.js](../scripts/dynamic-region-groups.js)，
   根据本次节点名称生成地区 `select`、自动 `url-test` 和图标。

注入处理器的参数为：

```json
{
  "type": "Add Proxies From Subscription Operator",
  "args": {
    "sourceType": "collection",
    "sourceName": "大海的海",
    "includeUnsupportedProxy": true,
    "position": "replace"
  }
}
```

后续脚本使用 `args.mode: "script"`，`args.content` 为脚本全文，入口是 `main(config)`。
准备存储模板时使用脚本中的 `prepareRegionTemplate(config)`，清理固定地区组和对应引用。
新配置如使用其它来源，按任务指定的来源配置；不自动创建组合或修改现有组合的成员。

### 1.3 地区分组与测速

地区组直接使用本次注入节点的准确名称，手动组首项为对应的自动组。
无节点的地区不生成；未知地区独立分组；无 JP 节点时「日本网站」使用 `REJECT`。
「全部节点」及其自动组使用 `include-all-proxies: true`。

地区自动组继承「自动-全部节点」的测速参数。当前个人配置的要点如下：

```yaml
proxy-groups:
  - name: 全部节点
    type: select
    proxies: [自动-全部节点]
    include-all-proxies: true
    url: https://cp.cloudflare.com/generate_204
    interval: 0
  - name: 自动-全部节点
    type: url-test
    include-all-proxies: true
    url: https://cp.cloudflare.com/generate_204
    interval: 180
    timeout: 3000
    tolerance: 0
    lazy: false
    expected-status: '204'
    empty-fallback: REJECT
```

这只是分组片段，不能代替用户的完整配置。分组之间的引用、功能规则和 DNS 必须一并检查。
地区手动测速 URL 与自动组一致，手动组 `interval: 0`，不重复启动定时检测。
不再配置从同一组合重复下载节点的 HTTP `proxy-providers.ocean` 或 `use: [ocean]`。
旧方案的独立缓存问题与自动选点说明见 [刷新手册](SHARE-REFRESH.md)。

## 2. 准备创建请求

文件名称使用任务指定的名称。以下仅展示请求结构；模板和脚本占位内容须替换为实际待验证内容。
处理器引用的来源必须已存在，并属于本次任务范围。

```json
{
  "name": "完整配置示例",
  "type": "mihomoConfig",
  "sourceType": "local",
  "content": "<完整 YAML 模板>",
  "process": [
    {
      "type": "Add Proxies From Subscription Operator",
      "args": {
        "sourceType": "collection",
        "sourceName": "大海的海",
        "includeUnsupportedProxy": true,
        "position": "replace"
      }
    },
    {
      "type": "Script Operator",
      "args": {
        "mode": "script",
        "content": "<scripts/dynamic-region-groups.js 的全文>"
      }
    }
  ]
}
```

只从会话已有授权凭据或凭据管理流程取得管理认证；不把明文凭据、完整私有节点或分享链接写入文档和日志。

## 3. 新建单个配置文件

1. `GET /api/files` 检查同名文件。已存在时转第 5 节按任务要求更新，不重复创建，也不擅自改名。
2. 准备第 2 节的完整对象，通过 `POST /api/files` 创建一个文件。确认响应 `status: "success"`。
3. 用 `GET /api/wholeFile/:name` 回读原始文件，核对名称、类型、`sourceType`、模板和处理器。
   `GET /api/file/:name` 是生成后的内容，不能代替原始对象回读。
4. 将保存的完整对象交给 `POST /api/preview/file`，检查 `data.processed` 是非空 YAML，
   节点与启用来源一致，代理组引用有效，分流规则及 DNS 符合要求。
5. 用目标版本 Mihomo 校验生成配置；若任务需要确认节点连通性，再用已有测试工具或隔离实例做实际请求测试。
   配置校验与解析成功不等于节点已连通，检测失败或未完成的项目应如实报告。
6. **保存成功、检测正常后结束。** 汇报文件名、节点 / 分组数量与实际完成的检测，不创建分享 token。

## 4. 新建多个配置文件

1. 整理本次文件名称与用途，检查批次内重名及与已有文件重名的情况。
2. 对每个文件分别执行第 3 节：逐个 `POST /api/files`，逐个回读、预览并校验。
   每次 POST 是一个对象；多个文件不通过一次全量替换来追加。
3. 某个文件失败时只处理该文件，保留已经成功的文件，不删除后重建整批。
   请求超时或结果不明时先回读核对，再决定是否重试。
4. **所有文件创建成功、逐个检测正常后结束。** 汇报逐项结果；失败或未完成项不能记为正常。
   不为每个文件或整批自动生成分享链接，也不自动导入客户端。

`PUT /api/files` 会整体替换文件列表，不用于上述单个或多个文件的新建、追加和普通更新流程。

## 5. 更新已有文件

1. 用 `GET /api/wholeFile/:name` 回读，必要的备份放在仓库外私有目录，保留已有未涉及的字段。
2. 修改前再次核对原文件没有并发变化；只通过 `PATCH /api/file/:name` 提交本次变更。
   当前 `Clash-Full` 的模板或脚本维护通常只改 `content` 和 `process`。
3. 回读并预览，检查节点来源、分组、规则及任务要求的检测结果。失败时仅修复或恢复本次修改。
4. **更新、检测通过后结束，保留原分享 token。** 不把更新内容视作新建分享的理由。

只有任务明确要求当前客户端同步生效时，才按 [刷新手册](SHARE-REFRESH.md) 使用客户端原有链接刷新。
不为了取得验收入口创建新分享；管理预览与带认证的下载接口可以完成新文件的检查。

## 6. 独立的分享需求（默认不执行）

本节不属于第 3、4、5 节的自动后续步骤。只有用户明确要求分享链接或独立的新链接时才执行。

1. 查询 `GET /api/tokens?type=file&name=<编码后的文件名>`，优先复用资源和访问条件符合任务的已有分享。
2. 只有没有适用分享，或用户明确要求独立新链接时，才调用 `POST /api/token`，
   请求中的 `payload` 包含 `type: "file"` 与实际文件名。
3. 分享路径为 `/share/file/<编码后的文件名>?token=<分享令牌>`。交付与使用须符合本次分享需求，
   不将真实 token 或完整私有链接写入仓库、调试日志或通用操作手册。

token 绑定资源的类型与名称。更新同名文件内容继续使用原 token；改名或删除会使旧链接失效。
只有任务仍要求分享时才处理改名后的链接。发现多余分享记录时，不因修改手册或导入订阅而自动删除它们。

## 7. 常见问题与新增来源

- 新增来源默认只执行创建与检测。明确要求加入「大海的海」时，按 [订阅手册第 4 节](SUB-IMPORT.md)
  合并组合成员，保留其它成员与启停状态，不顺带创建 file 或分享。
- 当前完整配置从组合直接注入节点，再运行地区脚本。已有分享再次生成时使用更新后的节点，
  无须维护 HTTP `ocean` provider 的第二条分享链接或额外 token。
- 地区识别与分组生成使用当前脚本，不手写固定国家列表，也不把 Fast / Balancer 等未知名称猜成美国。
- `include` 不是有效的 Mihomo 代理组字段；不要用它替代 `proxies` 或合法的 `include-all-proxies`。
- 手动组为 `select`，自动组为 `url-test`；选具体节点时保持手动选择，不应期待它自动切换。
- REALITY 使用 `mihomo` / Clash Meta 目标；本地节点 URI 放 `content`，远程订阅地址放 `url`。
