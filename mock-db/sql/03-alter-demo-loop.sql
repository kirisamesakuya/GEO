-- 演示闭环增量字段（已有库可手动执行；新库可合并进 01-schema）
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS revision_reason TEXT;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS dispute_reason TEXT;
