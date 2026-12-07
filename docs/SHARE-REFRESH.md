# 订阅启停与 Clash-Full 刷新

本页用于已经存在的 `Clash-Full` 的启停、分组和刷新维护。新建单条订阅或多条订阅，
按 [订阅导入手册](SUB-IMPORT.md) 创建并检测正常后即结束，不自动进入本页的分享或客户端刷新流程。
新建一个或多个完整配置文件也遵循同一结束条件，见 [配置文件手册](CLASH-ROUTING.md)。
只有任务明确要求现有客户端同步生效时，才沿用已经保存的原分享链接刷新；不要为验收新建分享 token。

`Clash-Full` 使用 `mihomoConfig`、`sourceType: local`，通过
`Add Proxies From Subscription Operator` 从组合「大海的海」替换顶层 `proxies`。
随后通过内联 `Script Operator` 运行 [动态地区脚本](../scripts/dynamic-region-groups.js)，
从这次输出的节点重建地区分组、测速组及国旗。客户端刷新完整分享后同步节点和地区变化。

## 当前配置约定

- 注入处理器保持 `sourceType: collection`、`sourceName: 大海的海`、`position: replace`。
- 注入之后追加 `Script Operator`，`args.mode: script`、`args.content` 为脚本全文，入口为 `main(config)`。
  使用内联脚本，不在生成分享时下载脚本或查询外部地理位置服务。
- 存储模板先经过脚本的 `prepareRegionTemplate(config)`，移除固定地区组和候选引用。
  不要将生成结果中的节点或国家列表重新写死进模板。
- 地区按名称中的国家代码、国家名称和已有国旗识别，复用 `ProxyUtils.getISO`。
  无法识别的名称（例如 Fast/Balancer）及套餐提示归入「未识别地区」，不推断成美国等国家。
  识别前忽略名称中的网址和域名，避免将公告的 `.com` 误认为科摩罗的 `COM` 国家代码。
- 地区自动组和手动组直接列出本次节点的准确名称，不用宽泛正则；手动组首项为对应自动组。
  只有「全部节点」及其自动组继续使用 `include-all-proxies: true`。
- 有节点的地区生成两个组，没有节点则移除。保留 US、JP、HK、TW 的名称及优先顺序，
  其它地区按标准国家代码排序追加，未知地区放最后。节点原名和节点属性不变。
- 自动组从「自动-全部节点」继承测速 URL、interval、timeout、tolerance、lazy、hidden、
  expected-status、max-failed-times 与 `empty-fallback: REJECT`。临时测速失败不改变地区列表。
- 地区手动组使用与自动组相同的测速 URL，`interval: 0`，供客户端手动测速使用，
  不重复启动定时检测。手动选择具体节点仍会固定该节点。
- 默认节点、国外 AI、YouTube、Pixiv、游戏专用、下载软件、其他外网自动补齐地区选项。
  「日本网站」有 JP 节点时引用日本组，没有时使用 `REJECT`。
- 国家/地区图标使用 `https://flagcdn.com/w80/<小写国家代码>.png`，仅客户端加载图片；
  未识别地区复用「全部节点」的地球图标。图片加载不参与配置生成或分流。
- 不再配置从同一组合分享拉取节点的 HTTP `proxy-providers.ocean`，也不使用 `use: [ocean]`。
- 分享文件名、组合成员关系和原分享 token 保持不变。只通过管理 API 更新文件内容。

例如本次有新加坡节点时生成：

```yaml
proxy-groups:
  - name: 自动-SG新加坡
    type: url-test
    proxies: [SG-example]
    url: https://cp.cloudflare.com/generate_204
    interval: 180
    tolerance: 0
    lazy: false
    expected-status: '204'
    empty-fallback: REJECT
    icon: https://flagcdn.com/w80/sg.png
  - name: SG新加坡
    type: select
    proxies: [自动-SG新加坡, SG-example]
    url: https://cp.cloudflare.com/generate_204
    interval: 0
    icon: https://flagcdn.com/w80/sg.png
```

修改脚本后应执行后端测试，并用实际 Mihomo 内核验证生成配置和来源启停。
应用前在仓库外的私有目录备份旧文件；只通过 `PATCH /api/file/Clash-Full` 更新 `content` 和 `process`，
保留其余字段和原分享 token。完整分享、节点、分流规则和客户端验收失败时恢复旧文件。
此配置处理不需要升级服务程序，也不新增后台定时任务；变化在客户端下次更新完整订阅时生效。

## 自动组选点与手动测速

当前个人配置以最低测试延迟为优先。「自动-全部节点」使用 HTTPS Cloudflare 204 地址，
`interval: 180`、`tolerance: 0`、`lazy: false`、`expected-status: '204'`；地区自动组继承这些参数。
`timeout: 3000` 保持不变。`select` 组保留手动测速地址，`interval` 设为 `0`，避免与自动组重复定时检测。

- `tolerance: 50` 表示候选节点必须比当前节点快 **超过 50ms** 才切换，不能理解为始终选择最低延迟。
  设为 `0` 后，同一测试地址下有效延迟更低的节点优先；相同延迟无需切换。
- Mihomo 按完整测速 URL 分别保存延迟，HTTP 和 HTTPS 的结果互不等价。
  Clash Verge 2.5.2 在分组没有 URL 时默认用 HTTP Cloudflare 地址，而本配置自动组使用 HTTPS。
  因此地区手动组必须携带自动组的 URL。客户端若设置了分组自定义测速地址，应清空覆盖或使用同一地址。
- `lazy: false` 让暂时没有流量的自动组也定期刷新，减少切回该地区时使用旧结果的情况。
- Mihomo v1.19.29 的 URLTest 候选有约 10 秒缓存，测速刚结束时界面可能短暂滞后；
  应在缓存刷新后比较内核 `now` 与节点 `extra[该组 testUrl].history` 的最新有效结果。
- AI、YouTube 等手动功能组可保留各自的网站测试地址；其结果用于观察该站点响应，
  不代表地区自动组的排序。最低延迟也不等于最大带宽或网站解锁能力。
- 自动选择作用于后续连接；本配置不强制中断已经建立的连接。

2026-09-16 排查时，真实内核记录显示「自动-全部节点」当前 87ms、最低 62ms，
「自动-US美国」当前 165ms、最低 130ms，均处于旧的 50ms 容差内，且没有被手动固定。
使用同版本 Mihomo 和本机模拟代理验证：候选快约 15ms 时，50ms 容差保留旧节点，0ms 容差切换到候选。

同日已通过管理 API 更新原 `Clash-Full` 的 `content` / `process`，并在 Clash Verge 刷新原订阅。
验收保留 47 个节点、25 个分组、93 条分流规则、订阅启停状态及全部手动选点；客户端其它运行参数不变。
12:58 的实测中，全部节点、US、JP、TW、SG、未识别地区这 6 个有可用节点的自动组均选中
各组同一 URL 下的最低有效延迟（本轮分别为 53、130、70、57、282、53ms）。TR 的唯一节点测速超时，
该组没有可切换的可用节点。数值仅记录本轮结果，后续会随网络变化。
完整后端测试为 776 passing；候选完整配置已通过 Mihomo v1.19.29 的配置校验。

## 2026-09-13 历史缓存故障与验收

关闭「宝可梦」后，后端状态为 `active: false`，完整分享与组合分享均已排除它。
Clash Verge 刷新了主配置，但分组仍使用独立的 HTTP `ocean` provider：
其刷新间隔为 86400 秒，缓存停在前一天，仍有 33 个名称与停用来源匹配的节点。
因此，只检查分享响应的顶层节点或 HTTP 200 无法证明客户端分组已经更新。

改为直接使用顶层节点后，按以下链路验收：

1. `/api/subs/status` 确认手动停用状态；不要为了排障重新启用生产来源。
2. 通过管理员单条预览识别停用来源，再比较原分享响应中的节点名称或脱敏指纹。
3. 用目标 Mihomo 内核执行配置校验，并在隔离实例验证旧配置可复现残留、新配置可移除及恢复节点。
4. 在 Clash Verge 刷新原订阅，核对保存的订阅内容与分享响应一致。
5. 检查内核 `/providers/proxies` 与 `/proxies`：旧 `ocean` 不再加载，各组没有停用节点，启用节点完整保留。

本次验收保留 46 个启用节点，停用来源在分享和客户端分组中均为零；
「全部节点」包含 46 个节点加 1 个自动组，「自动-全部节点」包含 46 个节点。
订阅开关、组合、分享 token 和分流规则均保持原值。本次只修正线上文件配置，后端仍为 v0.1.3。

诊断输出只记录状态、名称、数量或哈希，不输出订阅凭据、分享 token、节点密码或完整私有配置。
