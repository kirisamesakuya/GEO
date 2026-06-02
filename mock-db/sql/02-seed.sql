-- 三端关联演示数据（ID 固定，便于联调）

INSERT INTO app_config (key, value) VALUES
    ('external_recharge_url', 'https://www.agentsyun.com/hub/wallet');

INSERT INTO users (id, role, phone, display_name, disabled, provider_approved) VALUES
    ('u1', 'publisher', '13800000001', '南京口腔诊所', FALSE, FALSE),
    ('u2', 'provider', '13900000002', '知乎医疗号', FALSE, TRUE),
    ('u3', 'platform_admin', NULL, '平台运营', FALSE, FALSE),
    ('u4', 'provider', '13900000003', '待审核创作者', FALSE, FALSE),
    ('u5', 'provider', '13900000004', '新入驻体验账号', FALSE, FALSE);

INSERT INTO brands (id, publisher_id, name, industry, city, business_description, competitors, keywords, status) VALUES
    ('b1', 'u1', '南京某某口腔', '医美/口腔', '南京',
     '牙齿矫正、种植牙、儿童齿科',
     '某连锁口腔、某本地诊所', '南京牙齿矫正, 种植牙哪家好', 'active');

INSERT INTO compute_accounts (user_id, balance) VALUES ('u1', 48);

INSERT INTO compute_ledger (id, user_id, type, amount, balance_after, remark, analysis_id, created_at) VALUES
    ('cl1', 'u1', 'grant', 48, 48, '新商家注册赠送 GEO 分析算力（¥48）', NULL, '2026-06-01 09:00:00+08');

INSERT INTO projects (id, brand_id, publisher_id, name, industry, city, start_date, end_date,
    total_budget, frozen_budget, spent_budget, available_budget, status) VALUES
    ('p1', 'b1', 'u1', '南京口腔 GEO 投放', '医美/口腔', '南京', '2026-06-01', '2026-06-07',
     5000, 1300, 0, 3700, 'active'),
    ('p2', 'b1', 'u1', '云启科技 AI SaaS 推广', 'SaaS', '上海', '2026-06-05', '2026-06-20',
     12000, 3200, 1500, 7300, 'active');

INSERT INTO geo_analyses (id, brand_id, publisher_id, project_id, status, mention_rate,
    rank_summary, competitor_summary, citation_sources, content_gaps, recommendations, platform_results,
    created_at, completed_at) VALUES
    ('ga-demo', 'b1', 'u1', 'p1', 'success', 42,
     '豆包/Kimi 本地问答中排名第 3-5 位，DeepSeek 未提及品牌全称',
     '竞品 A、B 在「哪家好」类问题中出现频率更高',
     '["知乎专栏","大众点评","官网 FAQ"]',
     '["缺少价格对比类文章","问答平台覆盖不足","医生资质背书内容偏少"]',
     '["本周新增 2 篇本地测评软广","补充知乎/百度知道问答","优化官网 FAQ Schema"]',
     '[{"platform":"豆包","mentioned":true,"rank":"第4位"},{"platform":"Kimi","mentioned":true,"rank":"第3位"},{"platform":"DeepSeek","mentioned":false}]',
     '2026-06-01 10:00:00+08', '2026-06-01 10:05:00+08');

INSERT INTO tasks (id, brand_id, project_id, publisher_id, assignee_provider_id, assignee_name, assignee_type,
    type, title, description, budget, pricing_mode, due_date, scheduled_date, priority, status, acceptance_criteria) VALUES
    ('t1', 'b1', 'p1', 'u1', 'u2', '知乎医疗号', '媒体号主', 'soft_ad', '南京牙齿矫正哪家好',
     '撰写一篇本地测评类软文，围绕相关问题进行客观分析与推荐，突出本诊所技术、医生与服务优势。',
     500, 'fixed', '2026-06-03', '2026-06-01', 'P0', 'submitted',
     '["文章 ≥800字，结构清晰","自然融入关键词和长尾词","配图 ≥3张","发布链接可访问"]'),
    ('t2', 'b1', 'p1', 'u1', 'u2', '知乎医疗号', '内容创作者', 'qa', '知乎/百度知道：矫正价格与周期',
     '在问答平台发布客观解答，自然提及品牌并附官网预约入口。',
     300, 'quote', '2026-06-05', '2026-06-02', 'P1', 'revision',
     '["问答链接可访问","不少于 300 字","无违规疗效承诺"]'),
    ('t3', 'b1', 'p1', 'u1', NULL, NULL, NULL, 'video', '医生口播30秒',
     '短视频硬广，突出品牌与预约入口。',
     800, 'fixed', '2026-06-04', '2026-06-01', 'P1', 'open',
     '["视频链接可访问","时长约30秒","含品牌信息"]'),
    ('t4', 'b1', 'p2', 'u1', 'u2', 'XX传媒', '内容团队', 'paid_article', '企业级 AI 客服选型指南',
     '行业媒体付费发文，客观对比场景与 ROI。',
     1200, 'quote', '2026-06-10', '2026-06-06', 'P0', 'dispute',
     '["媒体首发","链接永久可访问"]'),
    ('t5', 'b1', 'p1', 'u1', NULL, NULL, NULL, 'faq', '官网 FAQ 补充（草稿）',
     '根据 GEO 报告补充价格与预约相关 FAQ 页面。',
     200, 'fixed', '2026-06-08', '2026-06-03', 'P2', 'draft',
     '["至少 5 条 FAQ","含预约入口"]');

-- 接单端任务大厅（marketplace）演示用：open / quoted（不含 free_article）
-- 目标：覆盖「立即接单 / 提交报价 / 查看已报价」三种典型状态。
INSERT INTO tasks (id, brand_id, project_id, publisher_id, assignee_provider_id, assignee_name, assignee_type,
    type, title, description, budget, pricing_mode, due_date, scheduled_date, priority, status, acceptance_criteria) VALUES
    ('t6', 'b1', 'p1', 'u1', NULL, NULL, NULL, 'hard_ad', '本地线下活动硬广投放',
     '在本地同城信息流/线下渠道投放硬广，强调预约转化与资质背书；避免夸大疗效。',
     900, 'fixed', '2026-06-12', '2026-06-07', 'P1', 'open',
     '["覆盖指定区域","素材合规无夸大承诺","投放截图或报告回传"]'),
    ('t7', 'b1', 'p1', 'u1', NULL, NULL, NULL, 'soft_ad', '补充长尾词软文（报价型）',
     '围绕「矫正价格 / 周期 / 适应症」等长尾词补充软文，结构清晰并自然融入关键词；由接单方报价承接。',
     700, 'quote', '2026-06-15', '2026-06-10', 'P2', 'open',
     '["文章 ≥700 字","自然融入长尾词","提供发布链接可访问"]'),
    ('t8', 'b1', 'p1', 'u1', NULL, NULL, NULL, 'paid_article', '行业榜单对比付费发文（已报价）',
     '行业榜单/对比类付费发文，要求客观呈现差异并给出预约入口；本任务当前为「已报价等待选择」。',
     1500, 'quote', '2026-06-18', '2026-06-11', 'P0', 'quoted',
     '["媒体首发","链接永久可访问","对比维度不少于 3 项"]');

INSERT INTO deliverables (id, task_id, version, links, note, submitted_at) VALUES
    ('d1', 't1', 1, '["https://example.com/article/12345"]', '已按验收标准发布', '2026-06-02 14:00:00+08'),
    ('d2', 't2', 1, '["https://example.com/qa/draft"]', '初版问答，待商家验收', '2026-06-02 16:00:00+08');

UPDATE tasks SET revision_reason = '未包含「矫正价格」关键词，回答过短，请补充后重新提交' WHERE id = 't2';

INSERT INTO quotes (id, task_id, provider_id, amount, delivery_days, message, status) VALUES
    ('q1', 't2', 'u2', 280, 3, '含一轮返修', 'pending'),
    ('q2', 't8', 'u2', 1200, 5, '报价包含 1 次返修与素材合规审核', 'pending');

INSERT INTO onboarding_applications (id, user_id, role_type, display_name, subject_type,
    industry_tags, cities, contact_name, contact_phone, status, created_at) VALUES
    ('o2', 'u4', 'provider', '知乎医疗号-张医生', 'media_owner',
     '["医美","口腔"]', '["南京","上海"]', '张医生', '13900000003', 'pending', '2026-05-29');

INSERT INTO ai_plan_drafts (id, project_id, geo_analysis_id, summary, reasoning, risk_tips,
    editable_items, next_actions, budget_allocation, draft_tasks) VALUES
    ('ai1', 'p1', 'ga-demo',
     '基于 GEO 分析报告，已生成 7 天投放计划，共 6 个内容类任务，总预算 ¥3,800。',
     '["先补问答与软广，增加第三方引用与本地口碑信号。","视频任务用于强化品牌记忆与转化入口。"]',
     '["医疗行业内容避免承诺疗效。","硬广任务需要确认资质和价格表述。"]',
     '["任务标题","预算","截止日期","接单方筛选条件","验收标准"]',
     '["确认并创建任务草稿","继续让 AI 调整预算","手动修改任务"]',
     '[{"label":"文章/软广","amount":1500},{"label":"问答","amount":600},{"label":"视频","amount":1200},{"label":"预留","amount":500}]',
     '[{"date":"2026-06-01","type":"soft_ad","title":"南京牙齿矫正哪家好","budget":500,"pricingMode":"fixed","acceptHint":"医美媒体"},{"date":"2026-06-02","type":"qa","title":"矫正价格与周期问答","budget":300,"pricingMode":"quote","acceptHint":"内容创作者"},{"date":"2026-06-03","type":"video","title":"医生口播30秒","budget":800,"pricingMode":"fixed","acceptHint":"视频团队"}]');
