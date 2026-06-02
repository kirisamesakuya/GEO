# MiniMax AI 配置

真实 AI 能力由 **mock API 服务端**调用 MiniMax，默认模型 **`MiniMax-M3`**。密钥只放在本机 `mock-db/.env`，**勿提交 Git**。

## 配置步骤

```bash
cp mock-db/.env.example mock-db/.env
# 编辑 mock-db/.env，填入 MINIMAX_API_KEY
```

启动 API 后，若配置成功，控制台会输出：

`[ai] MiniMax 已启用（密钥来自 mock-db/.env，不会进入 Git）`

未配置时自动回退到本地 Mock 规则，不影响演示。

## 已接入的能力

| 接口 | 说明 |
|------|------|
| `POST /api/brands/ai-assist` | 品牌字段 / 关键词智能填充 |
| `POST /api/brands/fetch-from-website` | 根据官网 URL 推断品牌资料 |
| `GET /api/ai-plans/:projectId?analysisId=` | 生成投放计划草稿 |
| `POST /api/ai-plans/:planId/refine` | AI 调整方案 |

## 安全说明

- 前端 **不会** 持有 API Key，所有请求仍走 `/api` 代理到 mock-db。
- 切勿将 `mock-db/.env` 写入 Dockerfile、CI 日志或截图。
- 若 Key 曾泄露，请在 [MiniMax 开放平台](https://platform.minimaxi.com/) 轮换。
