# EasyFFmpeg

[English](README_EN.md) | **中文**

> 🎬 让 FFmpeg 变得简单易用的可视化多媒体处理平台

[![Python](https://img.shields.io/badge/Python-3.9+-blue.svg)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-green.svg)](https://fastapi.tiangolo.com)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## 📸 界面预览

![EasyFFmpeg 主界面](docs/screenshot.png)

## ✨ 特性

- 🖥️ **可视化操作** - 告别复杂的命令行，通过直观的 Web 界面完成多媒体处理
- 🔄 **格式转换** - 支持 MP4, MKV, AVI, WebM, MP3, AAC, FLAC 等主流格式
- ✂️ **视频裁剪** - 精确的时间段选择，支持快速模式（不重编码）
- 🔗 **视频合并** - 将多个视频拼接为一个
- 🎨 **滤镜效果** - 翻转、旋转、亮度、对比度、饱和度调节
- 🔊 **音频处理** - 提取音频、格式转换、音量调节、声道设置
- � **字幕处理** - 嵌入字幕、提取字幕
- 📦 **批量处理** - 对多个文件应用相同设置
- �📊 **实时预览** - FFmpeg 命令实时生成，所见即所得
- 💾 **预设管理** - 内置常用预设，一键快速转换

## 🚀 快速开始

### 前置要求

- Python 3.9+
- FFmpeg 7.0+（[安装指南](https://ffmpeg.org/download.html)）

### 安装

```bash
# 克隆项目
git clone https://github.com/TaylorChen/easy_ffmpeg.git
cd easy_ffmpeg

# 创建虚拟环境
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate

# 安装依赖
pip install -r requirements.txt

# 启动服务
uvicorn app.main:app --reload --port 8080
```

### 使用

打开浏览器访问 http://localhost:8080

## 📖 功能模块

| 模块 | 功能 | 说明 |
|------|------|------|
| 🔄 格式转换 | 视频/音频格式互转 | 支持预设配置，自定义编码参数 |
| ✂️ 视频裁剪 | 时间段裁剪 | 支持快速模式（不重编码） |
| � 视频合并 | 多视频拼接 | 自动处理不同格式 |
| �🔊 音频处理 | 提取/转换/调节 | 支持音量、采样率、声道设置 |
| 🎨 滤镜效果 | 视频效果处理 | 翻转、旋转、色彩调整等 |
| 📝 字幕处理 | 嵌入/提取字幕 | 支持 SRT, ASS, VTT 格式 |
| 📦 批量处理 | 多文件处理 | 一次转换多个文件 |
| ⚙️ 高级模式 | 自定义命令 | 直接输入 FFmpeg 参数 |

## 🔧 支持的 FFmpeg 参数

| 分类 | 参数 | 功能 |
|------|------|------|
| **视频** | `-c:v` | 视频编码器 (H.264, H.265, VP9) |
| | `-b:v` | 视频比特率 |
| | `-r` | 帧率 |
| | `-aspect` | 宽高比 (16:9, 4:3, 1:1) |
| | `-vf` | 视频滤镜 |
| | `-vn` | 禁用视频 |
| **音频** | `-c:a` | 音频编码器 (AAC, MP3, Opus) |
| | `-b:a` | 音频比特率 |
| | `-ar` | 采样率 |
| | `-ac` | 声道数 |
| | `-af` | 音频滤镜 |
| | `-an` | 禁用音频 |
| **时间** | `-ss` | 开始时间 |
| | `-t` | 持续时间 |
| **字幕** | `-sn` | 禁用字幕 |
| **其他** | `-c copy` | 流复制（不重编码） |

## 🛠️ 技术栈

| 层级 | 技术 |
|------|------|
| **后端框架** | Python 3.11 + FastAPI |
| **前端界面** | HTML5 + CSS3 + Vanilla JS |
| **核心引擎** | FFmpeg 7.x |
| **设计风格** | 现代极简 + 科技紫主色调 |

## 📁 项目结构

```
easy_ffmpeg/
├── app/                    # 后端应用
│   ├── main.py            # FastAPI 入口
│   ├── routers/           # API 路由
│   ├── services/          # 核心服务
│   └── models/            # 数据模型
├── static/                # 前端静态文件
│   ├── index.html
│   ├── css/style.css
│   └── js/
├── docs/                  # 文档和截图
├── uploads/               # 上传文件目录
├── output/                # 输出文件目录
├── requirements.txt
├── LICENSE
└── README.md
```

## 🎨 内置预设

| 预设 | 说明 |
|------|------|
| **Web H.264** | 适合网页播放的 MP4 格式 |
| **高质量 H.265** | HEVC 编码，高质量小体积 |
| **提取音频** | 转换为 320kbps MP3 |
| **GIF 动图** | 转换为 GIF 格式 |
| **快速复制** | 不重编码，仅改变容器 |

## 📄 开源协议

本项目采用 [MIT License](LICENSE) 开源协议。

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！详见 [CONTRIBUTING.md](CONTRIBUTING.md)

## 📝 更新日志

### v1.0.0 (2026-01-10)
- 🎉 初始版本发布
- ✅ 格式转换、视频裁剪、视频合并
- ✅ 音频处理（声道、采样率、音量）
- ✅ 滤镜效果（翻转、旋转、色彩）
- ✅ 字幕处理（嵌入、提取）
- ✅ 批量处理
- ✅ 完整 FFmpeg 参数支持

---

Made with ❤️ for the open source community
