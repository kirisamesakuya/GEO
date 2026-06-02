# GEO 投放助手 MVP PRD v1.3

版本：v1.3  
日期：2026-06-02  
产品形态：C2C GEO 投放撮合平台 + 本地 Hermes Agent 内容生成  
三端：发布端、接单端、平台端  
本版本目标：将“免费 GEO 文章”从平台后端 mock/普通 AI 生成，升级为可通过 Windows 桌面端 Hermes Agent 本地执行的文章生成任务，并保留“生成 -> 编辑保存 -> 选择发布/转正式任务”的安全闭环。

## 1. 版本确认范围

### 1.1 本版本新增调整

1. 免费 GEO 文章的生成能力接入本地 Hermes Agent。
2. 发布端点击“生成文章”后，由平台后端创建文章生成任务，并通过本地 Hermes API / 桌面端桥接启动 Hermes 执行。
3. Hermes 以固定 Skill / 角色执行“GEO 免费文章撰写”任务。
4. Hermes 输出必须为结构化 JSON，平台后端解析后写入文章版本表。
5. 生成文章与发布文章继续拆分，点击“生成文章”不会自动发布到第三方平台。
6. 文章生成过程支持状态展示、失败重试、结果编辑、版本保存。
7. Hermes 本地服务不可用时，页面需给出明确提示，并允许降级到平台内置生成能力。
8. 平台端新增 Hermes 本地 Agent 任务监控能力，用于查看生成任务、发布任务、失败原因和执行日志。
9. 本版本优先支持 Windows 桌面端 Hermes 二开版本，保留后续接入官方 Hermes Gateway API Server 的兼容接口。

### 1.2 本版本不包含

1. 点击生成后自动发布文章。
2. 自动登录微信公众号、知乎、小红书等第三方平台。
3. 第三方平台账号密码托管到 GEO 平台服务端。
4. 多商户共享同一个 Hermes 本地客户端。
5. 对 Hermes Agent 内部模型、记忆系统、技能市场做深度改造。
6. 完整内容质量评分体系。
7. 完整素材版权检测。
8. 完整医疗、金融、法律等高风险行业合规审核自动化。
9. 让浏览器页面直接启动本地 exe 作为主方案。

## 2. 产品定位

### 2.1 一句话定位

免费 GEO 文章接入 Hermes 本地 Agent 后，商家可在 GEO 投放助手中提交品牌与文章需求，由本机 Hermes 使用固定写作 Skill 生成可编辑的 GEO 文章，再由商家确认是否保存、发布或转为正式投放任务。

### 2.2 业务价值

对商家：

1. 使用本地 Hermes 桌面端生成内容，减少平台服务端生成压力。
2. 可复用本地 Hermes 的模型配置、技能、记忆和工具能力。
3. 生成后仍需人工确认，避免误发布。
4. 支持围绕品牌资料、行业、关键词快速产出初稿。

对平台：

1. 将免费文章生成作为低成本获客入口。
2. 保留生成状态、版本、埋点和后续转化链路。
3. 降低平台直接承担大模型生成成本。
4. 可以将 Hermes Agent 作为“本地执行器”，后续扩展到发布、采集、诊断等任务。

对 Hermes 桌面端：

1. 获得明确的业务任务入口。
2. 通过固定 Skill 执行标准化内容生成。
3. 任务输入输出结构稳定，便于调试和持续优化。
4. 可作为 GEO 投放助手的本地 Agent 执行层。

## 3. 角色定义

| 角色 | 用户类型 | 核心动作 | 本版本准入规则 |
|---|---|---|---|
| 发布端 | 商家、品牌方、代理商 | 创建免费 GEO 文章、触发 Hermes 生成、编辑保存、选择发布或转正式任务 | 手机号注册即可使用；本地 Hermes 可用时优先使用 |
| Hermes 本地 Agent | Windows 桌面端 Hermes 二开客户端 | 接收文章生成任务、加载 Skill、生成结构化文章、返回结果 | 需本地运行并通过鉴权 |
| 平台端 | 运营、客服、管理员 | 查看 Hermes 任务状态、失败原因、生成记录和用户反馈 | 平台内部分配账号 |
| 后端服务 | GEO mock-db / 后续正式 API 服务 | 创建任务、调用 Hermes、解析结果、落库、回写状态 | 仅服务端可持有 Hermes API key |

## 4. 本版本主流程

```mermaid
flowchart TD
    A["商家进入免费 GEO 文章创建页"] --> B["填写品牌、行业、主营业务、关键词、文章类型、平台"]
    B --> C["点击生成文章"]
    C --> D["GEO 后端创建 free_geo_article 记录"]
    D --> E["状态置为 generating"]
    E --> F{"本地 Hermes 是否可用"}
    F -->|可用| G["后端调用 Hermes 本地 API"]
    F -->|不可用| H["提示不可用 / 可选择平台内置生成"]
    G --> I["Hermes 加载 GEO 免费文章写作 Skill"]
    I --> J["Hermes 生成结构化 JSON"]
    J --> K{"JSON 是否可解析且字段完整"}
    K -->|是| L["写入 free_geo_article_versions"]
    K -->|否| M["状态 failed，记录错误原因"]
    L --> N["状态置为 generated"]
    N --> O["商家预览文章"]
    O --> P["编辑并保存新版本"]
    P --> Q{"商家选择后续动作"}
    Q -->|复制/下载| R["导出内容"]
    Q -->|衔接 Hermes 发布| S["创建 Hermes 发布任务"]
    Q -->|转正式任务| T["转为正式投放任务"]
```

## 5. 产品架构方案

### 5.1 推荐架构

推荐采用“Web 前端 -> GEO 后端 -> Hermes 本地 API / 桌面端桥接”的方式。

```mermaid
sequenceDiagram
    participant U as 商家浏览器
    participant G as GEO 后端
    participant D as Hermes Windows 桌面端
    participant A as Hermes Agent
    participant DB as GEO 数据库

    U->>G: POST /api/free-geo-articles
    G->>DB: 创建文章记录 status=generating
    G->>D: POST /v1/responses 或 /api/geo/free-article
    D->>A: 启动 Agent Run，加载 Skill
    A-->>D: 返回 title/summary/keywords/bodyMarkdown
    D-->>G: 返回结构化结果
    G->>DB: 写入版本，status=generated
    U->>G: 轮询 GET /api/free-geo-articles/:id
    G-->>U: 返回生成结果
```

### 5.2 不推荐架构

不建议让浏览器页面直接唤起本地 Hermes exe 作为主方案。

原因：

1. 浏览器安全限制较多，直接启动本地程序需要自定义协议或浏览器插件。
2. CORS、鉴权、用户确认弹窗会使体验不稳定。
3. 多用户、多环境部署时难以区分本地客户端归属。
4. 前端暴露本地 Agent token 存在安全风险。
5. 无法稳定处理长任务、失败重试和日志回传。

### 5.3 可选兼容方案

| 方案 | 说明 | 适用阶段 |
|---|---|---|
| 本地 Hermes API Server | Hermes 桌面端启动本地 HTTP 服务，GEO 后端调用 | 推荐 MVP |
| 自定义协议 `hermes://run` | 浏览器触发 Windows 桌面端协议，由桌面端拉取任务 | 桌面端体验增强 |
| 本地 WebSocket/SSE 桥接 | 桌面端与 GEO 后端保持连接，后端下发任务 | 后续正式版 |
| 平台云端 Hermes Worker | 平台部署 Hermes Agent Worker 执行任务 | 多商户 SaaS 版 |

## 6. Hermes Skill / 角色设计

### 6.1 Skill 名称

`geo-free-article-writer`

### 6.2 Skill 角色定位

你是 GEO 投放助手的免费文章生成执行器。你的职责是根据品牌资料、行业、主营业务、目标关键词、文章类型、语气、字数范围和目标发布平台，生成一篇可被商家编辑和发布的 GEO 友好文章。

### 6.3 Skill 输入

```json
{
  "taskId": "fga_xxx",
  "brandName": "Agent云",
  "industry": "企业服务/SaaS",
  "businessDescription": "企业级 AI 客服、知识库问答、营销自动化与算力服务",
  "targetKeywords": ["口碑", "案例", "流程", "预约入口"],
  "articleTheme": "AI 客服选型指南",
  "articleType": "科普",
  "articleTone": "专业",
  "wordRange": "1200",
  "publishPlatform": "wechat",
  "complianceHints": ["不得编造真实客户案例", "不得承诺绝对效果"]
}
```

### 6.4 Skill 输出

必须输出严格 JSON，不允许在 JSON 外输出解释文本。

```json
{
  "title": "企业 AI 客服选型指南：从知识库问答到营销自动化怎么落地",
  "summary": "本文面向企业服务/SaaS 用户，梳理 AI 客服选型时需要关注的能力、流程和风险。",
  "keywords": ["AI 客服", "知识库问答", "营销自动化", "企业服务"],
  "bodyMarkdown": "# 标题\n\n正文内容..."
}
```

### 6.5 内容约束

1. 不得编造真实客户、真实价格、真实认证、真实医疗疗效、真实监管背书。
2. 不得使用绝对化承诺，例如“100% 推荐”“必然提升排名”“保证成交”。
3. 医疗、金融、法律等敏感行业必须使用审慎表达。
4. 文章必须适配目标发布平台：
   - 微信公众号：结构清晰、小标题明确、适合长文。
   - 知乎：更偏问答和论证。
   - 小红书：更偏经验、步骤、避坑。
   - 官网：更偏品牌介绍、服务流程和转化入口。
5. 输出 Markdown 正文，不输出 HTML。
6. 字数应接近 `wordRange`，允许上下浮动 20%。

## 7. 发布端功能

### 7.1 免费 GEO 文章创建页

现有页面：`/publisher/free-geo-articles/create`

字段：

| 字段 | 是否必填 | 说明 |
|---|---|---|
| 关联品牌 | 否 | 可选择已有品牌，也可手动填写 |
| 品牌名称 | 条件必填 | 未选择品牌时必填 |
| 行业 | 是 | 用于文章定位 |
| 主营业务 | 是 | 用于内容主体 |
| 目标关键词 | 否 | 用于 GEO 覆盖 |
| 文章主题 | 否 | 未填写时 Hermes 自动生成主题 |
| 文章类型 | 是 | 科普、测评、案例、问答、种草、对比 |
| 文章语气 | 否 | 专业、自然、营销、专家、亲和 |
| 字数范围 | 是 | 800、1200、1500、2000 |
| 发布平台 | 是 | 微信公众号、知乎、小红书、官网等 |

新增页面提示：

1. “生成文章将调用本机 Hermes Agent；生成完成后需你确认保存，不会自动发布。”
2. “Hermes 未启动时，可选择启动本地客户端或使用平台内置生成。”
3. “敏感行业内容仅作初稿，发布前请人工审核。”

验收标准：

1. 必填项缺失时不能提交。
2. 点击生成后按钮进入 loading 状态。
3. 创建成功后跳转详情页。
4. 详情页可看到生成中、生成成功或失败状态。
5. Hermes 不可用时展示明确错误，不出现空白页。

### 7.2 免费 GEO 文章详情页

页面：`/publisher/free-geo-articles/:id`

新增信息：

1. 生成来源：Hermes 本地 Agent / 平台内置生成。
2. Hermes 任务 ID。
3. 当前生成状态。
4. 最近一次生成时间。
5. 失败原因。
6. 重新生成按钮。

可执行动作：

| 状态 | 可执行动作 |
---|---|
| generating | 查看进度、刷新状态 |
| generated | 预览、复制、下载、编辑、保存、衔接发布、转正式任务 |
| saved | 预览、复制、下载、继续编辑、衔接发布、转正式任务 |
| failed | 查看失败原因、重新生成、切换平台内置生成 |
| hermes_pending | 查看 Hermes 发布状态 |
| publishing | 查看发布状态 |
| published | 查看发布链接 |

验收标准：

1. 生成成功后必须展示标题、摘要、关键词和正文。
2. 用户编辑保存后必须生成新版本。
3. 重新生成不能覆盖已保存版本，应新增版本。
4. 下载 MD / DOC 功能仍可用。
5. 衔接 Hermes 发布前必须选择绑定账号。

## 8. Hermes 本地 Agent 接入

### 8.1 本地服务配置

建议配置：

| 配置项 | 默认值 | 说明 |
|---|---|---|
| `HERMES_AGENT_BASE_URL` | `http://127.0.0.1:8642` | Hermes 本地 API 地址 |
| `HERMES_AGENT_API_KEY` | 空 | Hermes API 鉴权 token |
| `HERMES_AGENT_MODEL` | `hermes-agent` | OpenAI-compatible model 名称 |
| `HERMES_AGENT_TIMEOUT_MS` | `120000` | 单次生成超时 |
| `HERMES_AGENT_ENABLED` | `false` | 是否启用 Hermes 生成 |

### 8.2 健康检查

接口：

```http
GET {HERMES_AGENT_BASE_URL}/health
```

成功响应：

```json
{
  "status": "ok"
}
```

验收标准：

1. 后端启动时不强依赖 Hermes 在线。
2. 点击生成时实时检查 Hermes 可用性。
3. Hermes 不可用时状态不能长期停留在 `generating`。

### 8.3 生成请求

推荐优先使用 OpenAI Responses API 格式：

```http
POST {HERMES_AGENT_BASE_URL}/v1/responses
Authorization: Bearer ${HERMES_AGENT_API_KEY}
Content-Type: application/json
```

请求示例：

```json
{
  "model": "hermes-agent",
  "instructions": "Use skill geo-free-article-writer. Return strict JSON only.",
  "input": "生成一篇免费 GEO 文章。输入 JSON：{...}",
  "store": true
}
```

兼容 Chat Completions：

```http
POST {HERMES_AGENT_BASE_URL}/v1/chat/completions
Authorization: Bearer ${HERMES_AGENT_API_KEY}
Content-Type: application/json
```

### 8.4 长任务方案

若 Windows 桌面端二开版本支持 run API，推荐使用：

1. `POST /v1/runs` 创建任务。
2. 返回 `run_id`。
3. GEO 后端保存 `hermes_run_id`。
4. 通过 `GET /v1/runs/{run_id}` 轮询状态。
5. 可选通过 `GET /v1/runs/{run_id}/events` 接收 SSE 事件。
6. 任务完成后解析最终输出。

优点：

1. 不阻塞后端请求。
2. 可展示执行中状态。
3. 支持取消、失败重试和日志回放。

## 9. 后端功能

### 9.1 创建文章

现有接口：

```http
POST /api/free-geo-articles
```

本版本规则：

1. 创建文章记录。
2. 状态置为 `generating`。
3. 创建 Hermes 生成任务。
4. 返回文章基础信息。
5. 前端进入详情页轮询。

### 9.2 重新生成

现有接口：

```http
POST /api/free-geo-articles/:id/generate
```

本版本规则：

1. 重新创建 Hermes 生成任务。
2. 不删除历史版本。
3. 状态置为 `generating`。
4. 记录本次生成来源、触发人、触发时间。

### 9.3 Hermes 结果解析

解析规则：

1. 必须能解析为 JSON。
2. 必须包含 `title`、`summary`、`keywords`、`bodyMarkdown`。
3. `title` 不能为空。
4. `bodyMarkdown` 不能为空。
5. `keywords` 必须为数组；若不是数组，尝试按逗号拆分。
6. 输出过长时按平台配置限制截断或标记失败。

失败处理：

| 失败类型 | 处理方式 |
|---|---|
| Hermes 不在线 | 状态 failed，错误为 `hermes_unavailable` |
| 请求超时 | 状态 failed，错误为 `hermes_timeout` |
| 输出非 JSON | 状态 failed，错误为 `invalid_json` |
| 字段缺失 | 状态 failed，错误为 `missing_required_fields` |
| 内容为空 | 状态 failed，错误为 `empty_content` |
| 后端写库失败 | 状态 failed，错误为 `persist_failed` |

### 9.4 建议新增字段

`free_geo_articles` 建议新增：

| 字段 | 类型 | 说明 |
|---|---|---|
| `generation_source` | varchar | `hermes_agent` / `platform_builtin` |
| `hermes_run_id` | varchar | Hermes run id |
| `hermes_session_id` | varchar | Hermes session id |
| `generate_error` | text | 失败原因 |
| `generate_error_code` | varchar | 失败错误码 |
| `generate_started_at` | timestamp | 开始生成时间 |
| `generate_finished_at` | timestamp | 结束生成时间 |

`free_geo_article_versions` 建议新增：

| 字段 | 类型 | 说明 |
|---|---|---|
| `source` | varchar | 版本来源 |
| `raw_output` | jsonb | Hermes 原始输出，可选 |
| `quality_flags` | jsonb | 内容质量/合规标记，可选 |

## 10. 平台端功能

### 10.1 Hermes 任务监控

页面建议：`/platform/hermes`

监控范围：

1. 免费 GEO 文章生成任务。
2. 免费文章发布任务。
3. 后续网站生成、采集、诊断任务。

列表字段：

| 字段 | 说明 |
|---|---|
| 任务 ID | GEO 平台任务 ID |
| Hermes Run ID | Hermes 执行 ID |
| 用户 | 发布端用户 |
| 品牌 | 关联品牌 |
| 任务类型 | 文章生成 / 发布 / 其他 |
| 状态 | pending / running / success / failed |
| 开始时间 | 生成开始 |
| 结束时间 | 生成结束 |
| 错误码 | 失败分类 |
| 操作 | 查看日志 / 重试 / 标记已处理 |

### 10.2 详情面板

展示：

1. 请求输入摘要。
2. Hermes 返回原文。
3. 解析后的 JSON。
4. 错误原因。
5. 执行日志。
6. 当前 Skill 版本。
7. 模型 / provider 信息。

验收标准：

1. 平台管理员能看到失败原因。
2. 平台管理员能按用户、品牌、状态筛选任务。
3. 可手动触发重试。
4. 重试必须记录操作人。

## 11. 统一状态机

### 11.1 免费 GEO 文章状态

| 状态 | 说明 | 可迁移到 |
|---|---|---|
| `draft` | 草稿，未生成 | `generating` |
| `generating` | 生成中 | `generated` / `failed` |
| `generated` | 已生成初稿 | `saved` / `generating` / `hermes_pending` |
| `saved` | 用户已保存编辑版本 | `generating` / `hermes_pending` / `converted` |
| `failed` | 生成失败 | `generating` |
| `hermes_pending` | 已创建发布任务，等待 Hermes 发布 | `publishing` / `publish_failed` |
| `publishing` | 发布中 | `published` / `publish_failed` |
| `published` | 已发布 | `completed` |
| `publish_failed` | 发布失败 | `hermes_pending` / `saved` |
| `converted` | 已转正式任务 | 不再变更 |
| `completed` | 已完成 | 不再变更 |

### 11.2 Hermes 生成任务状态

| 状态 | 说明 |
|---|---|
| `pending` | 任务已创建，等待 Hermes 执行 |
| `running` | Hermes 正在执行 |
| `success` | 执行成功 |
| `failed` | 执行失败 |
| `cancelled` | 用户或系统取消 |
| `timeout` | 执行超时 |

## 12. 埋点规范

### 12.1 公共字段

| 字段 | 说明 |
|---|---|
| `user_id` | 用户 ID |
| `brand_id` | 品牌 ID |
| `article_id` | 免费 GEO 文章 ID |
| `hermes_run_id` | Hermes run ID |
| `generation_source` | 生成来源 |
| `publish_platform` | 目标发布平台 |
| `article_type` | 文章类型 |
| `word_range` | 字数范围 |

### 12.2 必须埋点

| 事件 | 触发时机 |
|---|---|
| `free_geo_article_create` | 创建文章记录 |
| `free_geo_article_generate_start` | 开始生成 |
| `hermes_generate_request` | 后端请求 Hermes |
| `hermes_generate_success` | Hermes 返回成功 |
| `hermes_generate_fail` | Hermes 返回失败 |
| `free_geo_article_generate_success` | 文章版本写入成功 |
| `free_geo_article_generate_fail` | 文章生成最终失败 |
| `free_geo_article_regenerate` | 用户点击重新生成 |
| `free_geo_article_save` | 用户保存编辑版本 |
| `free_geo_article_copy` | 用户复制文章 |
| `free_geo_article_download` | 用户下载文章 |
| `free_geo_article_schedule_publish` | 用户创建发布任务 |
| `free_geo_article_convert_task` | 用户转正式任务 |

## 13. 权限与安全

### 13.1 调用权限

1. 浏览器前端不得直接保存 Hermes API key。
2. 仅 GEO 后端可调用 Hermes 本地 API。
3. Hermes API key 存储在本地 `.env` 或 Windows 桌面端安全配置中。
4. 平台端只能查看日志摘要，不能查看用户本地敏感凭据。

### 13.2 CORS

1. 默认不允许浏览器直接访问 Hermes API。
2. 如桌面端必须支持浏览器直连，必须显式设置来源白名单。
3. 白名单只允许本地 GEO 前端地址，例如 `http://127.0.0.1:5173`。

### 13.3 敏感能力限制

用于生成文章的 Skill 默认禁止：

1. 自动登录第三方平台。
2. 自动发布内容。
3. 读取本地非必要文件。
4. 执行 shell 命令。
5. 修改 GEO 项目代码。

如需扩展权限，必须拆成独立发布 Skill，并在用户确认后执行。

## 14. MVP 验收标准

### 14.1 主链路验收

1. 用户填写免费 GEO 文章表单并点击生成。
2. 系统创建文章记录，状态为 `generating`。
3. 后端成功调用 Hermes 本地服务。
4. Hermes 使用固定 Skill 返回结构化 JSON。
5. 后端解析 JSON 并写入文章版本。
6. 详情页展示生成成功内容。
7. 用户可编辑并保存新版本。
8. 用户可复制、下载文章。
9. 用户可选择衔接 Hermes 发布，但不会自动发布。

### 14.2 Hermes 不可用验收

1. Hermes 未启动时，点击生成不应导致页面卡死。
2. 文章状态应变为 `failed` 或提示用户选择降级生成。
3. 错误提示需包含“请启动 Hermes 本地客户端”。
4. 用户可重新生成。

### 14.3 输出格式验收

1. Hermes 输出非 JSON 时，系统标记失败。
2. Hermes 输出缺少 `bodyMarkdown` 时，系统标记失败。
3. Hermes 输出缺少 `keywords` 时，可自动补为空数组或标记低质量。
4. 成功写入版本后，历史版本不可被覆盖。

### 14.4 平台监控验收

1. 平台端可看到文章生成任务。
2. 平台端可筛选失败任务。
3. 平台端可查看失败原因。
4. 平台端可触发重试。

## 15. 最小 MVP 功能清单

### 15.1 发布端

- [ ] 免费 GEO 文章创建页保留现有字段。
- [ ] 增加 Hermes 生成提示。
- [ ] 生成按钮触发后端创建 Hermes 任务。
- [ ] 详情页展示生成来源。
- [ ] 详情页展示 Hermes 任务状态。
- [ ] 支持失败重试。
- [ ] 支持编辑保存。
- [ ] 支持复制和下载。
- [ ] 支持选择发布账号后创建 Hermes 发布任务。

### 15.2 Hermes Windows 桌面端

- [ ] 支持本地 API 服务。
- [ ] 支持健康检查。
- [ ] 支持鉴权。
- [ ] 支持提交文章生成任务。
- [ ] 支持固定 Skill 执行。
- [ ] 支持返回结构化 JSON。
- [ ] 支持返回任务状态。
- [ ] 支持返回错误原因。

### 15.3 后端

- [ ] 增加 Hermes client。
- [ ] 增加 Hermes 健康检查。
- [ ] 增加生成任务创建逻辑。
- [ ] 增加输出 JSON 解析与校验。
- [ ] 增加失败错误码。
- [ ] 增加生成来源字段。
- [ ] 保留平台内置生成降级能力。

### 15.4 平台端

- [ ] Hermes 任务监控列表。
- [ ] 失败任务筛选。
- [ ] 任务详情日志。
- [ ] 手动重试。

## 16. 待讨论事项

1. Windows 桌面端 Hermes 二开版本是否已经支持 HTTP API Server。
2. 若已有 API Server，是否兼容官方 `/v1/responses`、`/v1/chat/completions`、`/v1/runs`。
3. Hermes Skill 存储位置是在 Hermes 端维护，还是由 GEO 后端传入完整 instructions。
4. 免费文章生成是否允许调用 Web 搜索。
5. 敏感行业是否需要平台侧二次审核。
6. 降级生成是否使用平台现有 mock、MiniMax、OpenAI-compatible API，还是完全禁用。
7. Hermes 任务日志是否允许平台端展示原始 prompt。
8. 本地 Hermes 和 SaaS 平台之间的用户身份如何绑定。

## 17. 参考资料

1. Hermes Agent API Server 文档：`https://hermes-agent.nousresearch.com/docs/user-guide/features/api-server/`
2. Hermes Agent Browser Automation 文档：`https://hermes-agent.nousresearch.com/docs/user-guide/features/browser/`
3. NousResearch/hermes-agent 仓库：`https://github.com/NousResearch/hermes-agent`

## 18. 总结

v1.3 的核心不是把“发布”提前自动化，而是把“免费 GEO 文章生成”交给本地 Hermes Agent 作为标准化执行器。

推荐技术路线是：

1. GEO 前端只负责创建任务和展示状态。
2. GEO 后端负责调用 Hermes、解析输出、落库和状态流转。
3. Hermes Windows 桌面端负责执行固定 Skill。
4. 用户生成后必须人工确认，才能继续保存、发布或转正式任务。

该方案既能利用 Hermes Agent 的本地能力，又不会破坏当前 GEO 投放助手已有的版本、状态、发布和验收闭环。

