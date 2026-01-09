# 贡献指南

感谢您考虑为 EasyFFmpeg 做出贡献！

## 🐛 提交 Issue

提交 Issue 时，请包含以下信息：

- **问题描述**：清晰描述遇到的问题
- **复现步骤**：如何重现该问题
- **期望行为**：您期望的正确行为
- **环境信息**：
  - 操作系统
  - Python 版本
  - FFmpeg 版本
  - 浏览器版本

## 🔧 提交 Pull Request

1. **Fork** 本仓库
2. **创建分支**：`git checkout -b feature/your-feature`
3. **提交更改**：`git commit -m 'Add your feature'`
4. **推送分支**：`git push origin feature/your-feature`
5. **创建 PR**

### 代码规范

- Python 代码遵循 PEP 8 规范
- JavaScript 使用标准代码风格
- CSS 使用 BEM 命名约定
- 提交信息使用中文或英文均可

### 开发环境

```bash
# 克隆项目
git clone https://github.com/yourusername/easy_ffmpeg.git
cd easy_ffmpeg

# 安装依赖
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# 启动开发服务器
uvicorn app.main:app --reload --port 8080
```

## 📝 功能建议

欢迎提交功能建议！请在 Issue 中使用 `[Feature Request]` 标签。

## 💬 联系方式

如有任何问题，请通过 Issue 联系我们。
