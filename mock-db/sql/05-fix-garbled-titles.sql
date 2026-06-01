-- 修复经错误编码写入的中文标题（显示为 ????）
UPDATE tasks
SET title = '测试草稿任务',
    description = '由发布端创建（已修复乱码标题）'
WHERE id = 't-1780328986842-kolnv7' AND title = '????';
