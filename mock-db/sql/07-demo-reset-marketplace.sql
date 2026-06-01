-- 演示前可选执行：恢复任务大厅可接单任务（不影响已测过的 t1/t4）
-- docker exec -i geo-mock-postgres psql -U geo_mock -d geo_mock < mock-db/sql/07-demo-reset-marketplace.sql

UPDATE tasks
SET status = 'open',
    assignee_provider_id = NULL,
    assignee_name = NULL,
    assignee_type = NULL,
    dispute_reason = NULL
WHERE id = 't3' AND status NOT IN ('draft', 'completed');
