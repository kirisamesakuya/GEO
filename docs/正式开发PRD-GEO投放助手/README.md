# GEO 投放助手正式开发 PRD 交付包

版本：2026-06-01  
用途：给 AI 编程工具、产品、设计、前后端开发作为正式开发输入。

## 文件说明

1. `GEO投放助手_正式开发PRD.md`
   - 完整产品需求文档。
   - 覆盖产品定位、三端角色、MVP 范围、业务流程、状态机、页面需求、数据模型、接口建议、验收标准、开发计划。

2. 原型参考图
   - 发布端项目工作台：`../product-mockups/publisher/publisher-project-workspace-v2.png`
   - 发布端全状态页：`../product-mockups/publisher/publisher-all-statuses.png`
   - 接单端全状态页：`../product-mockups/provider/provider-all-statuses.png`
   - 平台端全状态页：`../product-mockups/platform/platform-all-statuses.png`

## AI 开发使用方式

建议把 `GEO投放助手_正式开发PRD.md` 作为主上下文输入给 AI 编程工具，并明确要求：

1. 先实现 MVP 主链路：入驻审核、创建项目、发布任务、任务大厅、接单、提交交付、验收。
2. 先用假数据或本地种子数据跑通三端页面，再接真实接口。
3. 所有任务状态必须按 PRD 中的状态机实现，不能各端各写一套状态。
4. AI 投放计划功能 P0 必须有入口、生成结果、汇总报告、可编辑任务草稿，但第一版可以先接 mock API。
5. 在线支付、自动发布、复杂 GEO 监测报告、复杂建站自动化不进入 MVP，先保留线下交付和人工运营入口。

## 推荐开发顺序

1. 建立角色与路由：平台端、发布端、接单端。
2. 建立核心数据模型：Project、Task、Order、ProviderProfile、OnboardingApplication、Deliverable。
3. 实现任务状态机和按钮互斥逻辑。
4. 实现发布端项目工作台。
5. 实现接单端任务大厅和我的订单。
6. 实现平台端入驻审核和订单监控。
7. 实现 AI 投放计划生成入口、报告展示和任务草稿确认。

