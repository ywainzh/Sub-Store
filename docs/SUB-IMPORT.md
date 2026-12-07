# Sub-Store 订阅操作手册（单条 / 多条）

> 默认任务边界：**创建成功 → 检测正常 → 汇报结果并结束**。单条、多条和组合订阅均如此。
> 不自动创建分享 token、生成分享链接、新建完整配置文件或导入客户端；这些操作只在任务明确要求时执行。

“单条”指一个订阅记录，一条机场订阅可以包含多个节点；“多条”指批量导入多个订阅记录。
只有明确要求合并时才创建或更新组合订阅。完整 Clash 配置 `file` 的单个 / 批量操作，
另见 [配置文件手册](CLASH-ROUTING.md)，同样在创建、检测完成后结束。

## 0. 前置信息

| 项 | 值 |
| --- | --- |
| Sub-Store 生产服务 | `https://sub-store.0222999.xyz`（公网） |
| Sub-Store 后端 | 通过 Nginx 反代到 `127.0.0.1:3000` |
| 数据文件 | `/var/lib/sub-store/data/sub-store.json`（**不要手动改文件**，用 API） |
| 订阅导出目标 | `mihomo`/`ClashMeta`（支持 VLESS+REALITY / Hysteria2）；`Clash`(Premium) **不支持 REALITY** |

管理 API、数据导出与普通下载均要求认证，包括本机回环请求。自动化使用独立的
`Authorization: Bearer` API token；分享 token 只用于 `/share/`，不能管理订阅。
在执行环境中安全注入 `SUB_STORE_API_TOKEN`，不要把真实值写入脚本、命令历史、日志或 Git。
服务器只保存 token 哈希，不能从服务器认证文件反查明文；凭据交付与轮换见 [部署手册](../deploy/README.md)。
下列示例中的环境变量必须由执行脚本的环境提供；SSH 不会自动转发本机环境变量。
如从外部访问，注意命令行走代理会串连；测试可用 `--noproxy '*'` 或直接在服务器上执行。

---

## 1. 通用 API 端点（后端 `127.0.0.1:3000`）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/subs` | 列出全部订阅 |
| GET | `/api/subs/status` | 本地读取单条及组合的实际启用状态，不访问供应商 |
| POST | `/api/subs` | 新建单条订阅（body=一个订阅对象）；多条逐个调用 |
| GET | `/api/sub/:name` | 读取单条订阅 |
| PATCH | `/api/sub/:name` | 更新订阅，可传 `enabled`、`autoManage` 等部分字段 |
| POST | `/api/sub/:name/check` | 立即检查已保存来源，绕过旧流量缓存，返回状态及套餐信息 |
| GET | `/api/collections` | 列出组合，仅在任务涉及组合时使用 |
| POST | `/api/collections` | 新建一个组合订阅，仅在明确要求合并时使用 |
| GET | `/api/collection/:name` | 回读组合及其成员 |
| PATCH | `/api/collection/:name` | 更新已有组合，保留未要求修改的成员和字段 |
| DELETE | `/api/sub/:name` | 删除订阅 |
| POST | `/api/preview/sub` | 预览/解析订阅内容（上报节点，不写库） |
| POST | `/api/preview/collection` | 预览组合结果（body=回读的组合对象） |
| GET | `/download/:name/:target` | 导出某订阅为指定平台（如 `mihomo`） |

> `:name` 需 **URL 编码**（中文名、空格、`/` 都要 encode）。

普通新建任务不使用 `PUT /api/subs` 或 `PUT /api/collections`；它们会全量替换列表。
创建前先检查同名记录。请求超时或结果不明时先回读核对，不要直接重复 POST 或擅自加后缀重建。

### 启停与自动检测（v0.1.2 起）

`enabled` 是手动意愿，默认 `true`；远程订阅 `autoManage` 默认 `true`，纯本地订阅只支持手动启停。关闭自动检测可手动启用已到期的来源。两个字段只接受布尔值。运行状态由后端维护，不能通过导入或 PATCH 的 `active`、`reason` 等字段覆盖。

```json
{"enabled": false}
```

把以上 JSON PATCH 到单条或组合接口即可暂停输出。单条停用保留配置、组合成员关系和分享 token；组合会排除该条并继续输出其他可用节点。单条自身及整体关闭的组合下载／分享返回 `409`，重新启用后原分享链接恢复。文件页没有独立开关，文件来源和节点注入遵循同一规则。管理读取、配置导出和单条调试预览仍然可用。

状态接口返回 `data.subscriptions` 和 `data.collections`。每项包含 `name`、`enabled`、`active`、`reason`、`checkedAt`、`availableSources`、`sourceCount`、`partial`；组合还有 `firstAvailable`，单条还有 `autoManage` 和按 URL 顺序排列的 `sources`。`reason` 为 `manual`、`expired`、`exhausted`、`empty` 或 `null`，时间为毫秒时间戳。来源的 `flow.expires` 使用秒时间戳，`flow.total` 与 `flow.usage` 使用字节；仅返回供应商提供的合法字段。

检测间隔为 30 分钟，最多两条来源并发。手动关闭项不定期检查，自动停用项继续检查以便恢复。下载前复用最近检测，过期才刷新；`POST /api/sub/:name/check` 可立即重查已保存来源。查询参数 `noFlow` 不绕过启停规则。已保存的 `noFlow` 配置仍表示不查询套餐信息；无法获得信息的来源不会被新判为额度用尽。

多个 URL 分别判断，混合本地内容保留。有效到期时间已到或合法正总额度被上传／下载之和用尽才自动停用；缺失、负数、非法值、零额度和网络失败不能解除已有停用判定。恢复须取得相关限制解除的新信息。组合不以首个成员的流量决定整组状态，仅用首个实际可用来源的流量做显示和透传。

Clash／小火箭在下次更新订阅时同步节点变化。旧版 **v0.1.1 及更早版本不执行这些启停规则**，回退旧版可能重新输出已停用来源。

---

## 2. 订阅的两种核心类型

| `source` | 含义 | 节点来源字段 | 典型用法 |
| --- | --- | --- | --- |
| `"local"` | 本地手动录入 | `content`（放分享链接/节点文本） | 手填单节点（VLESS/Hysteria2/Vmess 等）|
| `"url"` | 远程 URL | `url`（远程地址，去拉取） | 机场/远程 SJIP 链接 |

> 关键坑：**用 `source:"local"` 时，VLESS/Hy2 节点要放进 `content`，不要用 `url`。**
> 若把 vless 放进 `source:"url"` 的 `url` 字段，Sub-Store 会把它当远程 HTTP 订阅去下载 → 报 500。

---

## 3. 新建单条订阅

1. 确定名称、来源和本次要验证的节点。先 `GET /api/subs` 检查是否已有同名订阅。
   已存在则按任务要求复用或 `PATCH /api/sub/:name`，不要覆盖与本次无关的配置。
2. 本地节点使用 `source: "local"` 和 `content`；远程机场使用 `source: "url"` 和 `url`。
   启用字段是布尔值 `enabled`，不是 `enable`。
3. `POST /api/subs` 提交一个对象，确认创建成功，再 `GET /api/sub/:name` 回读保存结果。
4. 按第 5 节检查来源状态、节点解析和任务要求的连通性；失败则修正本次记录并复测，或如实报告失败。
5. **创建成功且检测正常后结束。** 汇报订阅名、节点数量、实际完成的检测；不执行分享步骤。

### 3.1 本地单节点示例（VLESS+REALITY）

```bash
ssh oracle_vm 'python3 - <<PY
import json, os, urllib.request, urllib.parse
name = "节点名"
vl = "vless://UUID@服务器:端口?encryption=none&security=reality&sni=www.example.com&fp=chrome&pbk=PUBLIC_KEY&sid=SHORT_ID&type=tcp&headerType=none#节点名"
body = {"name": name, "source": "local", "content": vl, "enabled": True, "ignoreFailedRemoteSub": False}
req = urllib.request.Request("http://127.0.0.1:3000/api/subs",
      data=json.dumps(body).encode(), headers={"Content-Type":"application/json", "Authorization": "Bearer " + os.environ["SUB_STORE_API_TOKEN"]})
result = json.loads(urllib.request.urlopen(req, timeout=12).read())
if result.get("status") != "success":
    raise RuntimeError("Subscription creation failed")
print(json.dumps({"name": name, "created": True}, ensure_ascii=False))
PY'
```

Hysteria2 单节点使用同样结构，`content` 改为 hy2 URI：
```
hysteria2://密码%2B编码@服务器:8443?sni=服务器域名&alpn=h3#节点名
```
> 密码里的 `+` 要 URL 编码为 `%2B`；否则分节可能被拆错。

---

### 3.2 远程 URL 订阅示例

向 `POST /api/subs` 发送以下结构，实际名称和 URL 使用任务提供的值，认证方式见第 0 节：

```json
{
  "name": "机场订阅示例",
  "source": "url",
  "url": "https://subscription.example.com/replace-with-authorized-source",
  "enabled": true,
  "autoManage": true
}
```

---

## 4. 新建多条订阅

### 4.1 批量导入多个独立订阅

1. 列出本次名称与来源，检查批次内重名及与已有订阅重名的情况。
2. 对每条记录分别执行第 3 节的创建、回读与检测。`POST /api/subs` 每次只接收一个对象，
   不把数组当作单条请求，也不使用全量替换接口来追加订阅。
3. 逐条记录创建和检测结果。一条失败只处理该条；保留已经成功的记录，不删除后重建整批。
   检测失败或尚未完成的项目不能记为“正常”。
4. **全部记录创建成功、逐条检测正常后结束。** 汇报每条名称、节点数量和检测结果。
   不自动合并组合、不新建完整配置文件，也不逐条或统一生成分享链接。

### 4.2 明确要求合并时：建立或更新组合订阅

仅当任务明确要求“合并”“创建组合”或“加入某个组合”时执行；成员订阅先按上面的流程检测。

1. 用 `GET /api/collections` 检查目标组合。新组合使用 `POST /api/collections`，例如：

   ```json
   {
     "name": "组合示例",
     "subscriptions": ["订阅 A", "订阅 B"],
     "enabled": true
   }
   ```

2. 加入已有组合时，先 `GET /api/collection/:name`，按要求合并并去重成员列表，
   再 `PATCH /api/collection/:name`。保留原成员顺序、其它成员及未要求修改的字段。
3. 回读组合，将保存的对象交给 `POST /api/preview/collection`，检查输出节点与启用成员一致，
   处理器没有误删节点，停用来源没有混入；同时核对 `/api/subs/status` 中的组合状态。
4. **组合保存成功、检测正常后结束。** 组合也不自动创建分享 token、完整配置文件或客户端订阅。

---

## 5. 创建后的检测（单条、多条共用）

先回读保存对象，再预览，确认保存结果能解析出预期节点。不要只检查 HTTP 200：
部分解析错误会返回空列表，必须检查 `status`、`data.processed` 的数量与关键协议字段。

```python
import json, os, urllib.request, urllib.parse

name = "订阅名"
base = os.environ.get("SUB_STORE_BASE_URL", "http://127.0.0.1:3000")
headers = {
    "Content-Type": "application/json",
    "Authorization": "Bearer " + os.environ["SUB_STORE_API_TOKEN"],
}
encoded_name = urllib.parse.quote(name, safe="")
saved = json.loads(urllib.request.urlopen(urllib.request.Request(
    base + "/api/sub/" + encoded_name, headers=headers), timeout=30).read())
if saved.get("status") != "success":
    raise RuntimeError("Subscription read-back failed")
preview = json.loads(urllib.request.urlopen(urllib.request.Request(
    base + "/api/preview/sub", data=json.dumps(saved["data"]).encode(),
    headers=headers), timeout=30).read())
nodes = preview.get("data", {}).get("processed")
if preview.get("status") != "success" or not isinstance(nodes, list) or not nodes:
    raise RuntimeError("Subscription parsing failed or returned no nodes")
print(json.dumps({"name": name, "parsed_nodes": len(nodes)}, ensure_ascii=False))
```

- **来源状态**：远程来源可用 `POST /api/sub/:name/check` 立即检查，再核对 `/api/subs/status`。
  本地节点不要求机场流量信息。没有套餐信息不等于节点不可用，也不要为通过检测强行启用已停用来源。
- **参数检查**：比较节点数量、类型及必要连接参数；检查 REALITY、Hy2 等字段是否保留。
  需要验证目标格式时，用带管理认证的 `GET /download/:name/mihomo`，不需要分享链接。
- **连通性检查**：`/check` 是来源状态与套餐检测，预览是解析检测，都不是节点测速。
  任务需要证明节点能连接时，用已有测试工具或隔离的 Mihomo 完成实际请求；`mihomo -t` 仅校验配置格式。
  未实测、超时或失败要分别注明，不能把“已创建 / 可解析”写成“节点已连通”。
- **输出**：只记录状态、名称、节点数量及脱敏错误，不打印完整响应、订阅凭据、节点密码或 token。

检测完成即结束，不为了检测创建临时分享、刷新生产客户端或改动无关订阅。

---

## 6. 从公网或本机调用

公网请求使用 `https://sub-store.0222999.xyz/api/...`，服务器本机使用 `http://127.0.0.1:3000/api/...`，
两者都需要管理认证。不要修改全局代理设置来执行导入；需要直连时只为本次请求指定代理策略。

上面的 Python 示例可通过 `SUB_STORE_BASE_URL` 选择入口。SSH 不会自动转发本机环境变量。

---

## 7. 重要事项与后续操作边界

- **UUID 必须和服务器 xray 完全一致**：导入 VLESS 节点时，客户端靠 UUID 匹配用户。
  错一位就 → 连接超时（误认为节点坏）。
  在获授权的服务器配置中核对 `clients[0].id`，只输出是否一致，不打印完整私有配置。
- **REALITY 必须用 mihomo/ClashMeta 目标**，普通 Clash(Premium) 不支持 → 连 REJECT/超时。
- 连接地址、端口与凭据以当前服务器和任务提供的信息为准，不沿用历史示例值。
- 本地单节点放 `content`，远程订阅放 `url`；两者勿混。
- 改订阅用 PATCH，只提交本次要改的字段；名称保持不变时沿用原分享 token。
- 新增来源不自动加入「大海的海」或其它已有组合；任务明确要求加入时才按第 4.2 节操作。
- 分享是独立需求。只有明确要求分享时，才查询并优先复用适用的已有 token；
  不因为单条、多条、组合订阅创建或检测成功就调用 `POST /api/token`。
- 用户明确要求维护完整分流配置或同步客户端时，分别参阅 [配置文件手册](CLASH-ROUTING.md)
  和 [现有配置刷新手册](SHARE-REFRESH.md)。这些不是普通新建订阅任务的默认后续步骤。
