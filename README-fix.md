# 像素画板存档断链修复

## 问题
- `api/pixel.json` 是工作流唯一写入的真源（原只有 1 颗像素）
- `api/pixel.js` 是前端 `<script src="api/pixel.js">` 实际加载的渲染源（原 133 颗像素）
- 工作流只 `git add api/pixel.json api/pixel-history.json`，从不重新生成 `pixel.js` → 新像素存进去但前端看不到

## 修复（3 处）
1. **新增 `sync_pixel_js.py`**（放仓库根目录）：读 `api/pixel.json` → 生成 `api/pixel.js`（`window.PIXEL_CANVAS = {...};`，pixels 按 index 排序输出，可 diff）。
2. **`.github/workflows/pixel-commit.yml`**：
   - 在 Commit 前加一步 `Regenerate api/pixel.js from api/pixel.json`（仅 result == ok 时跑）
   - `git add` 加上 `api/pixel.js`
   - 加 `concurrency: pixel-commit`（cancel-in-progress: false），防止两条 Issue 同时 push 冲突
   - 坐标范围改为从 `pixel.json` 的 w/h 读（不再硬编码 1080/560）
3. **`api/pixel.json` 合并归档**：把 `api/pixel.js` 里 133 颗像素并回 `pixel.json`（无冲突，`76` 保留），现在 json = 134 颗 = js。之后 json 是真源，js 是生成物。

## 文件
- `sync_pixel_js.py` → 仓库根目录
- `.github/workflows/pixel-commit.yml` → 覆盖原文件
- `api/pixel.json` / `api/pixel.js`（重新生成，134 颗）/ `api/pixel-history.json`（不变）

## 推送
```bash
cp -r pixel-fix/* path/to/Dracox-Mao.github.io/
cd path/to/Dracox-Mao.github.io
git add sync_pixel_js.py .github/workflows/pixel-commit.yml api/pixel.json api/pixel.js
git commit -m "pixel: 自动同步 api/pixel.js + 合并存档 134 颗"
git push
```

## 验证
- 本地模拟：往 json 加一颗像素 → `python3 sync_pixel_js.py` → js 135 颗，json == js（已跑通）
- 线上：看 Actions 的 `pixel commit` 日志，成功后 `api/pixel.js` 与 `api/pixel.json` 像素数一致
