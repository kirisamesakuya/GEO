# GEO投放助手 HTML 交互状态原型

入口文件：

```text
D:\geo-assistant\docs\product-mockups\interactive-html-states\index.html
```

## 覆盖内容

该 HTML 基于当前三张高保真 SVG 的视觉风格补充交互状态：

- `publisher-project-workspace.svg`
- `provider-task-marketplace.svg`
- `platform-operations-dashboard.svg`

## 三端切换

页面顶部可切换：

1. 发布端
2. 接单端
3. 平台端

切换后会同步变化：

1. 左侧导航。
2. 顶部主操作。
3. AI 助手文案。
4. 状态展示名称。
5. 任务列表字段。
6. 右侧详情面板。
7. 当前状态可用按钮。

## 已覆盖状态

统一底层状态：

```text
draft
open
quoted
assigned
delivering
submitted
revision
accepted
settlement
completed
cancelled
dispute
```

三端会按角色映射为不同展示文案，例如：

| 底层状态 | 发布端 | 接单端 | 平台端 |
|---|---|---|---|
| open | 待接单 | 可接单 | 待接单 |
| delivering | 交付中 | 制作中 | 交付中 |
| submitted | 待验收 | 等待甲方验收 | 待验收 |
| dispute | 平台介入中 | 平台介入中 | 争议中 |

## 已覆盖关键交互

1. 状态条切换。
2. 任务行/看板卡片选中。
3. 右侧任务详情联动。
4. 一口价任务只显示“立即接单”。
5. 报价型任务只显示“提交报价”。
6. 发布端待接单任务显示“撤回/编辑”，不显示“选人”。
7. 待验收任务显示“验收任务/返回修改”。
8. 争议任务显示“继续处理/查看进度”。
9. AI 生成计划弹窗。
10. 新增/编辑任务弹窗。
11. 提交报价弹窗。
12. 提交交付物弹窗。
13. 验收弹窗。
14. 返修弹窗。
15. 选择接单方弹窗。
16. 平台争议处理弹窗。
17. 入驻审核弹窗。
18. 资源管理和接单偏好弹窗。

## 开发说明

这是静态 HTML 原型，所有数据都在页面内 JS mock。正式开发时建议将其中的：

1. `states`
2. `statusMap`
3. `seedTasks`
4. `detailActions`

抽成前端常量和状态机工具函数，确保三端共用同一套底层状态。

