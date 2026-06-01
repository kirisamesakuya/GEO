# Laravel + Inertia 手动安装指南（Windows）

> 适用于 Composer 在解压 `vendor/composer/tmp-*.zip` 时出现 **Permission denied** 的情况。  
> 常见原因：Windows Defender 实时保护、OneDrive/杀毒扫描、Cursor 工作区对 `D:\GEO` 的写入限制、Composer 临时目录不可写。

---

## 一、先确认当前状态

在 **PowerShell**（建议「以管理员身份运行」）执行：

```powershell
php -v
php d:\GEO\composer.phar --version
docker --version
```

| 检查项 | 期望 |
|--------|------|
| PHP | 8.2.x（已用 winget 安装即可） |
| Composer | `composer.phar` 在 `d:\GEO\composer.phar` |
| Docker | 可选，用于方案 B |

查看半成品目录（可删除后重装）：

```powershell
Test-Path d:\GEO\.laravel-staging\vendor\autoload.php          # 应为 False
Test-Path C:\temp\geo-laravel\vendor\autoload.php              # 应为 False 才算未完成
```

**未完成标志**：存在 `artisan` 但没有 `vendor\autoload.php`。

---

## 二、推荐顺序（从易到难）

### 方案 A：换目录 + 排除 Defender（优先试）

Composer 失败往往发生在 **解压 zip 到 `vendor/composer/tmp-*.zip`**，不是普通写文件。

**1. 把项目与 Composer 缓存挪到 C 盘**

```powershell
# 新建干净 Laravel（不要在 D:\GEO 里 create-project）
$env:TEMP = "C:\temp"
$env:TMP = "C:\temp"
$env:COMPOSER_HOME = "C:\temp\composer-home"
$env:COMPOSER_CACHE_DIR = "C:\temp\composer-cache"
New-Item -ItemType Directory -Force -Path $env:TEMP, $env:COMPOSER_HOME, $env:COMPOSER_CACHE_DIR

$target = "C:\dev\geo-laravel"
if (Test-Path $target) { Remove-Item -Recurse -Force $target }

cd C:\dev
php d:\GEO\composer.phar create-project laravel/laravel geo-laravel "12.*" --no-interaction --prefer-dist
```

若仍报 Permission denied，继续 **2**。

**2. Windows 安全中心添加排除项**

设置 → 隐私和安全性 → Windows 安全中心 → 病毒和威胁防护 → 管理设置 → 排除项 → 添加排除项 → **文件夹**：

- `C:\dev\geo-laravel`
- `C:\temp\composer-home`
- `C:\temp\composer-cache`
- `d:\GEO`（若最终要装回 D 盘）

添加后 **重开 PowerShell**，再执行上面的 `create-project`。

**3. 用 `--prefer-source`（不用 zip 包，走 git clone，较慢但更稳）**

```powershell
cd C:\dev\geo-laravel
# 若目录已存在但不完整，先删掉 vendor
Remove-Item -Recurse -Force vendor -ErrorAction SilentlyContinue
php d:\GEO\composer.phar install --prefer-source --no-interaction
```

**4. 验证成功**

```powershell
cd C:\dev\geo-laravel
php artisan --version
Test-Path vendor\autoload.php   # 必须为 True
```

---

### 方案 B：Docker 里装 Composer（不依赖本机解压 zip）

本机已有 Docker 时，在容器内完成 `composer install`，再拷回 Windows。

```powershell
cd d:\GEO

# 在 Linux 容器里安装（挂载当前目录下的空目录）
docker run --rm -v "C:\dev\geo-laravel:/app" -w /app composer:2 bash -c "composer create-project laravel/laravel /app '12.*' --no-interaction"
```

若 `C:\dev\geo-laravel` 还不存在，可先建空目录：

```powershell
New-Item -ItemType Directory -Force -Path C:\dev\geo-laravel
```

完成后在宿主机检查 `C:\dev\geo-laravel\vendor\autoload.php`。

**注意**：Windows 路径挂载给 Docker 时，路径用 `C:\dev\geo-laravel`，Docker Desktop 一般会自动映射。

---

### 方案 C：Laragon / 另一台机器 / WSL2

| 方式 | 说明 |
|------|------|
| **Laragon** | `winget install LeNgocKhoa.Laragon`，用其自带终端在 `C:\laragon\www\geo` 执行 `composer create-project` |
| **WSL2** | `wsl` 里 `cd /mnt/d/GEO` 或 `~/geo-laravel`，Linux 下 Composer 很少遇到 Windows 解压问题 |
| **另一台电脑** | 在能正常 `composer install` 的机器打包整个 `vendor` 文件夹（体积大，约 80–150MB 压缩后），拷回本机 |

WSL 示例：

```bash
cd ~
composer create-project laravel/laravel geo-laravel "12.*"
cd geo-laravel && php artisan --version
# 再把整个目录复制到 /mnt/d/GEO 或 robocopy 到 Windows
```

---

### 方案 D：不装 Laravel，继续用现有 mock-db（短期可交付）

若目标是 **先跑通三端 MVP**，当前仓库已支持：

```powershell
cd d:\GEO
npm run mock:up
cd mock-db; npm install; npm run dev
cd d:\GEO; npm run dev
```

- 前端：http://localhost:5173  
- Mock API：http://localhost:3100  
- 数据库：Docker PostgreSQL（`mock-db/docker-compose.yml`）

**Laravel + Inertia 可延后**，不影响 PRD 演示与联调。

---

## 三、Laravel 装好后，合并进 `d:\GEO`

在 `C:\dev\geo-laravel`（或你成功的目录）验证 `php artisan --version` 通过后：

**1. 复制 Laravel 骨架到 GEO（保留 docs、mock-db、resources/js）**

在 PowerShell 中（先备份或提交 git）：

```powershell
$src = "C:\dev\geo-laravel"
$dst = "d:\GEO"

# 复制 Laravel 核心（不要覆盖 docs、mock-db、node_modules）
$dirs = @("app","bootstrap","config","database","public","routes","storage","tests")
foreach ($d in $dirs) {
  Copy-Item -Path "$src\$d" -Destination "$dst\$d" -Recurse -Force
}
Copy-Item "$src\artisan" "$dst\artisan" -Force
Copy-Item "$src\composer.json" "$dst\composer.json" -Force
Copy-Item "$src\composer.lock" "$dst\composer.lock" -Force
Copy-Item "$src\phpunit.xml" "$dst\phpunit.xml" -Force -ErrorAction SilentlyContinue

# vendor 整包复制（体积大，约 5–10 分钟）
Copy-Item "$src\vendor" "$dst\vendor" -Recurse -Force

# .env
if (-not (Test-Path "$dst\.env")) { Copy-Item "$src\.env.example" "$dst\.env" }
```

**2. 合并前端（GEO 已有 `resources/js`）**

- 保留 `d:\GEO\resources\js`（当前 React 页面）
- 从 Laravel 模板复制 `resources/views/app.blade.php`（Inertia 根视图）
- 按 shadcn-lar 调整 `vite.config.js` 使用 `laravel-vite-plugin`

**3. 安装 Inertia**

```powershell
cd d:\GEO
php composer.phar require inertiajs/inertia-laravel
php artisan inertia:middleware
npm install @inertiajs/react laravel-vite-plugin
```

**4. 生成 key、数据库**

```powershell
php artisan key:generate
# SQLite 快速起步：.env 里 DB_CONNECTION=sqlite，并 touch database/database.sqlite
php artisan migrate
```

**5. 开发时双进程**

```powershell
# 终端 1
php artisan serve

# 终端 2
npm run dev
```

访问：http://127.0.0.1:8000

---

## 四、PHP 配置提醒（若从未配过）

PHP 目录（winget 安装）一般在：

`C:\Users\<你>\AppData\Local\Microsoft\WinGet\Packages\PHP.PHP.8.2_...\`

1. 复制 `php.ini-development` → `php.ini`
2. 启用扩展：`extension_dir = "ext"`，并取消注释  
   `openssl`, `curl`, `mbstring`, `fileinfo`, `pdo_sqlite`, `sqlite3`, `zip`
3. SSL 证书（Composer 下载需要）：

```ini
openssl.cafile="C:\...\extras\ssl\cacert.pem"
curl.cainfo="C:\...\extras\ssl\cacert.pem"
```

`cacert.pem` 可从 https://curl.se/ca/cacert.pem 下载到该路径。

---

## 五、仍失败时的排查清单

| 现象 | 处理 |
|------|------|
| `Permission denied` 在 `tmp-*.zip` | Defender 排除 + 换 `C:\dev` + `--prefer-source` |
| `SSL certificate verify failed` | 配置 `openssl.cafile` / `curl.cainfo` |
| `php` 找不到命令 | 重开终端；检查 PATH 是否含 PHP winget 路径 |
| GitHub 连不上 | 代理 / 镜像；或方案 C 离线拷 vendor |
| Cursor 里命令总被中断 | **在本机 PowerShell 或 Windows Terminal 手动执行**，不要只靠 Agent 长任务 |
| `D:\GEO` 可写但 Composer 仍失败 | **不要在 D 盘跑 create-project**，在 C 盘装完再 `Copy-Item vendor` |

---

## 六、与 shadcn-lar 对齐的后续（装通 Laravel 之后）

1. 参考：https://github.com/binjuhor/shadcn-lar  
2. 项目规范：`.cursor/skills/shadcn-lar/SKILL.md`  
3. 把 `resources/js/router.tsx` 逐步改为 Inertia 页面 + `routes/web.php`  
4. 业务 API 可逐步从 `mock-db` 迁到 Laravel，或短期保留 mock-db 代理

---

## 七、建议你现在做的 3 步（最少操作）

1. **管理员 PowerShell** → 方案 A 第 1 步，目录用 `C:\dev\geo-laravel`  
2. 若失败 → Defender 排除 + 方案 A 第 3 步 `--prefer-source`  
3. 仍失败 → 方案 B Docker，或方案 D 继续用 mock-db 交付 MVP  

成功标准只有一条：

```powershell
php artisan --version
# 且 Test-Path vendor\autoload.php 为 True
```

然后再做「第三节：合并进 d:\GEO」。
