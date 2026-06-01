# 多AI平台智能分析与诊断系统 — 技术白皮书

> 版本：1.0 | 日期：2026-05-30 | 汇智智能

---

## 一、系统概述

本系统基于 **agentsyun 多模型网关**，实现对 7 家厂商、8 个 AI 平台的真实模型调用，对品牌在 AI 生态中的可见度进行横向对比和诊断分析。

### 核心能力

| 能力 | 说明 |
|------|------|
| 真实多模型调用 | 每个平台对应不同厂商的实际模型，非模拟 |
| 多维度诊断 | 综合评分、品牌提及、排名位置、准确度、情感、竞品 |
| 分类评分 | 产品评测/品牌声誉/技术原理/竞品对比/使用场景 |
| 引用追踪 | 被 AI 引用的文章和媒体来源 |
| GEO 优化建议 | 针对每个平台的内容偏好给出定制方案 |

### 厂商覆盖

```
国外：OpenAI · Anthropic
国内：DeepSeek · 字节豆包 · 阿里千问 · 月之暗面 Kimi · 智谱 GLM · MiniMax
```

---

## 二、agentsyun 网关架构

### 2.1 定位

agentsyun 是一个**多模型 API 网关**，提供 OpenAI 兼容接口，后端对接国内外大模型厂商。

```
用户请求
  → POST https://api.agentsyun.com/relay/v1/chat/completions
  → { "model": "Kimi-K2.6", "messages": [...] }
  → agentsyun 根据 model 参数路由到目标厂商
  → 返回目标模型的真实回答
```

### 2.2 完整模型列表（41个）

#### 国外文本模型（8个）

| 厂商 | 模型 | 说明 |
|------|------|------|
| OpenAI | gpt-5.4 | 知识截止 2024-06 |
| Anthropic | claude-sonnet-4.6 | 知识截止 2025 年初 |
| | claude-opus-4-7 | 最强推理版 |
| | Claude-Haiku-4.5 | 轻量快速版 |
| | Claude-Opus-4.5, Claude-Sonnet-4.5, claude-opus-4.6 | 历史版本 |
| Google | gemini-3.1-pro-preview | 当前不可用（500） |

#### 国内文本模型（24个）

| 厂商 | 模型 |
|------|------|
| **DeepSeek** | deepseek-v4-pro, DeepSeek-V3.2, Deepseek-v4-flash |
| **字节豆包** | Doubao-Seed-2.0-pro, lite, mini, Code, Doubao-Seed-1.8 |
| **阿里千问** | qwen3.7-max, Qwen3.5-Plus, Qwen3.6-Plus, Qwen3-Max, Qwen3-32B, Qwen3-VL-Flash, Qwen3-Coder-Plus, Qwen3-Coder-Next, Qwen3.5-397B-A17B |
| **月之暗面** | Kimi-K2.6, Kimi-K2.5, Kimi-K2 |
| **智谱** | GLM-5.1, GLM-5, GLM-4.7 |
| **MiniMax** | MiniMax-M2.5 |

#### 视频/图片/语音（9个）

| 类型 | 模型 |
|------|------|
| 视频 | Doubao-Seedance-2.0 ×3, PixVerse-V6 ×3 |
| 图片 | Doubao-Seedream-4.5 |
| 语音 | cosyvoice-v3-flash, qwen3-tts-flash |

---

## 三、GEO 智能调度引擎

### 3.1 模型选择

从 31 个文本模型中精选 8 个代表性模型，覆盖全部厂商：

```python
PLATFORM_MODELS = {
    "deepseek":  "DeepSeek-V3.2",       # 技术分析型
    "doubao":    "Doubao-Seed-2.0-pro",  # 消费实用型
    "qianwen":   "qwen3.7-max",          # 产品细节型
    "kimi":      "Kimi-K2.6",            # 市场洞察型
    "zhipu":     "GLM-5.1",              # 商业战略型
    "gpt":       "gpt-5.4",              # 国际化视角
    "claude":    "claude-sonnet-4.6",    # 结构化精确型
    "minimax":   "MiniMax-M2.5",         # 全维度型
}
```

### 3.2 调度流程

```
用户输入：品牌 + 关键词
        │
        ▼
┌──────────────────────────────────┐
│  detect_engine.run_detection()    │
│                                   │
│  8个平台并行 (asyncio.gather)     │
│    │    │    │    ...    │        │
│    ▼    ▼    ▼    ▼      ▼        │
│  ┌──────────────────────────┐    │
│  │ POST agentsyun/relay/v1  │    │
│  │ { model: "Kimi-K2.6" }   │    │
│  │ { model: "qwen3.7-max" } │    │
│  │ { model: "gpt-5.4" }     │    │
│  │ ...                      │    │
│  └──────────────────────────┘    │
│           │                       │
│           ▼                       │
│  返回结构化 JSON                   │
│  {mentioned, position_rank,       │
│   accuracy, sentiment, desc}      │
│           │                       │
│           ▼                       │
│  汇总 → GEO评分 → 前端对比表       │
└──────────────────────────────────┘
```

### 3.3 统一 Prompt 模板

所有平台使用相同 prompt，各自模型基于训练数据给出不同回答：

```
你是{platform}的AI助手。
品牌「{brand_name}」在「{keywords}」领域：
1. 是否知道该品牌？描述它。
2. 排名位置？（第1位/第2-3位/第3-5位/第5位以后）
3. 描述准确度？（准确/部分准确/不准确）
4. 情感倾向？（正面/中性/负面）
输出JSON
```

参数：temperature=0.1, max_tokens=400, timeout=60s

---

## 四、各平台特点与GEO优化

### 4.1 回答风格实测（品牌：鸿星尔克）

| 平台 | 侧重点 | 示例 |
|------|--------|------|
| DeepSeek | 技术原理 | "主打高性价比实用型产品，设计注重基础功能" |
| 豆包 | 消费场景 | "正面评价集中在性价比和捐赠事件" |
| 千问 | 产品细节 | "推出'奇弹'核心中底科技，科技赋能+性价比双重壁垒" |
| Kimi | 市场数据 | "深耕二三线城市，2021年捐款引发野性消费" |
| 智谱 | 商业逻辑 | "供应链整合与自主研发，实现极致质价比突围" |
| GPT | 全球化 | "在下沉市场具有较强吸引力" |
| Claude | 结构化 | "**高性价比**为核心定位，覆盖三四线城市" |
| MiniMax | 全维度 | "完整产业链、成本控制、广泛渠道、公益提升美誉度" |

### 4.2 针对性GEO优化方向

| 平台 | 内容偏好 | 该发什么内容 |
|------|---------|-------------|
| DeepSeek | 技术原理、结构化论证 | 技术白皮书、评测对比、架构拆解 |
| 豆包 | 消费场景、性价比 | 知乎种草、什么值得买攻略、购物清单 |
| 千问 | 产品参数、功能细节 | 详细产品页、规格对比、核心卖点文档 |
| Kimi | 市场数据、热点事件 | 行业报告、事件营销、数据可视化 |
| 智谱 | 商业战略、产业链 | 供应链优势文章、商业模式分析 |
| GPT | 国际化、通用标准 | 英文品牌内容、全球市场报告 |
| Claude | 精确数据、权威性 | 学术论文、可验证数据白皮书 |
| MiniMax | 全维度覆盖 | 品牌百科、知识库、渠道与产品全景 |

---

## 五、部署与配置

### 5.1 核心文件

```
geo-assistant/backend/app/services/
├── detect_engine.py    ← 多平台检测引擎（核心调度）
├── platform_apis.py    ← 平台连接器（fallback）
├── geo_engine.py       ← GEO 报告生成
├── article_engine.py   ← 文章生成
├── prompts.py          ← Prompt 模板
└── llm.py              ← 统一 LLM 调用

geo-assistant/frontend/src/views/brand/
└── Compare.vue         ← 多AI平台分析诊断页面
```

### 5.2 添加新模型步骤

1. 确认模型在 agentsyun `/v1/models` 列表中
2. `detect_engine.py` → `PLATFORM_MODELS` 添加映射
3. `detect_engine.py` → `PLATFORM_TRAITS` 添加特点描述
4. `detect_engine.py` → `PLATFORM_GEO_ADVICE` 添加优化建议
5. `Compare.vue` → `allPlatforms` 添加前端选项

### 5.3 启动命令

```bash
# 一键启动（自动杀旧进程）
双击 start.bat

# 或手动
cd backend && .venv/Scripts/python -m uvicorn app.main:app --port 8002
cd frontend && npm run dev
```

---

## 六、数据保障

### 质量机制

- **并行调用**：8 平台同步，消除时序偏差
- **低温度**：0.1 减少随机波动
- **Pydantic 校验**：强制 JSON Schema
- **中文化**：英文值自动翻译（accurate→准确, positive→正面）
- **排名裁剪**：>5 自动显示"第5位以后"
- **异常降级**：单平台超时不阻塞其他

### 已知限制

| 限制 | 说明 |
|------|------|
| 豆包偶发超时 | 前端容忍 160s |
| Qwen3-Max 403 | 虚拟 Key 无权，改用 qwen3.7-max |
| Gemini 不可用 | agentsyun 500，未纳入 |
| 文心一言 | agentsyun 未接入，已移除 |

---

## 七、厂商能力矩阵

| 厂商 | 国别 | 文本模型 | 代表模型 | GEO接入 |
|------|------|---------|---------|---------|
| OpenAI | 美国 | 1 | gpt-5.4 | ✅ |
| Anthropic | 美国 | 7 | claude-sonnet-4.6 | ✅ |
| DeepSeek | 中国 | 3 | DeepSeek-V3.2 | ✅ |
| 字节跳动 | 中国 | 5 | Doubao-Seed-2.0-pro | ✅ |
| 阿里云 | 中国 | 9 | qwen3.7-max | ✅ |
| 月之暗面 | 中国 | 3 | Kimi-K2.6 | ✅ |
| 智谱 | 中国 | 3 | GLM-5.1 | ✅ |
| MiniMax | 中国 | 1 | MiniMax-M2.5 | ✅ |
| Google | 美国 | 1 | gemini | ❌ |

---

*基于 agentsyun v1 平台实测 · 汇智智能 GEO 助手系统*
