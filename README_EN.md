# EasyFFmpeg

**English** | [中文](README.md)

> 🎬 A visual multimedia processing platform that makes FFmpeg easy to use

[![Python](https://img.shields.io/badge/Python-3.9+-blue.svg)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-green.svg)](https://fastapi.tiangolo.com)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## 📸 Preview

![EasyFFmpeg Interface](docs/screenshot.png)

## ✨ Features

- 🖥️ **Visual Interface** - Say goodbye to complex command lines, complete multimedia processing through an intuitive web interface
- 🔄 **Format Conversion** - Supports MP4, MKV, AVI, WebM, MP3, AAC, FLAC and other mainstream formats
- ✂️ **Video Trimming** - Precise time segment selection, supports fast mode (no re-encoding)
- 🔗 **Video Merging** - Concatenate multiple videos into one
- 🎨 **Filter Effects** - Flip, rotate, brightness, contrast, saturation adjustment
- 🔊 **Audio Processing** - Extract audio, format conversion, volume adjustment, channel settings
- 📝 **Subtitle Processing** - Embed subtitles, extract subtitles
- 📦 **Batch Processing** - Apply the same settings to multiple files
- 📊 **Real-time Preview** - FFmpeg commands generated in real-time, what you see is what you get
- 💾 **Preset Management** - Built-in common presets for quick conversion

## 🚀 Quick Start

### Prerequisites

- Python 3.9+
- FFmpeg 7.0+ ([Installation Guide](https://ffmpeg.org/download.html))

### Installation

```bash
# Clone the project
git clone https://github.com/TaylorChen/easy_ffmpeg.git
cd easy_ffmpeg

# Create virtual environment
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the server
uvicorn app.main:app --reload --port 8080
```

### Usage

Open your browser and visit http://localhost:8080

## 📖 Modules

| Module | Function | Description |
|--------|----------|-------------|
| 🔄 Format Conversion | Video/Audio format conversion | Supports preset configs, custom encoding parameters |
| ✂️ Video Trimming | Time segment trimming | Supports fast mode (no re-encoding) |
| 🔗 Video Merging | Multi-video concatenation | Auto-handles different formats |
| 🔊 Audio Processing | Extract/Convert/Adjust | Supports volume, sample rate, channel settings |
| 🎨 Filter Effects | Video effect processing | Flip, rotate, color adjustment, etc. |
| 📝 Subtitle Processing | Embed/Extract subtitles | Supports SRT, ASS, VTT formats |
| 📦 Batch Processing | Multi-file processing | Convert multiple files at once |
| ⚙️ Advanced Mode | Custom commands | Direct FFmpeg parameter input |

## 🔧 Supported FFmpeg Parameters

| Category | Parameter | Function |
|----------|-----------|----------|
| **Video** | `-c:v` | Video encoder (H.264, H.265, VP9) |
| | `-b:v` | Video bitrate |
| | `-r` | Frame rate |
| | `-aspect` | Aspect ratio (16:9, 4:3, 1:1) |
| | `-vf` | Video filters |
| | `-vn` | Disable video |
| **Audio** | `-c:a` | Audio encoder (AAC, MP3, Opus) |
| | `-b:a` | Audio bitrate |
| | `-ar` | Sample rate |
| | `-ac` | Number of channels |
| | `-af` | Audio filters |
| | `-an` | Disable audio |
| **Time** | `-ss` | Start time |
| | `-t` | Duration |
| **Subtitle** | `-sn` | Disable subtitles |
| **Other** | `-c copy` | Stream copy (no re-encoding) |

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Backend** | Python 3.11 + FastAPI |
| **Frontend** | HTML5 + CSS3 + Vanilla JS |
| **Core Engine** | FFmpeg 7.x |
| **Design Style** | Modern minimalist + Tech purple theme |

## 📁 Project Structure

```
easy_ffmpeg/
├── app/                    # Backend application
│   ├── main.py            # FastAPI entry point
│   ├── routers/           # API routes
│   ├── services/          # Core services
│   └── models/            # Data models
├── static/                # Frontend static files
│   ├── index.html
│   ├── css/style.css
│   └── js/
├── docs/                  # Documentation and screenshots
├── uploads/               # Upload directory
├── output/                # Output directory
├── requirements.txt
├── LICENSE
└── README.md
```

## 🎨 Built-in Presets

| Preset | Description |
|--------|-------------|
| **Web H.264** | MP4 format suitable for web playback |
| **High Quality H.265** | HEVC encoding, high quality small size |
| **Extract Audio** | Convert to 320kbps MP3 |
| **GIF Animation** | Convert to GIF format |
| **Fast Copy** | No re-encoding, only change container |

## 📄 License

This project is licensed under the [MIT License](LICENSE).

## 🤝 Contributing

Issues and Pull Requests are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for details.

## 📝 Changelog

### v1.0.0 (2026-01-10)
- 🎉 Initial release
- ✅ Format conversion, video trimming, video merging
- ✅ Audio processing (channels, sample rate, volume)
- ✅ Filter effects (flip, rotate, color)
- ✅ Subtitle processing (embed, extract)
- ✅ Batch processing
- ✅ Complete FFmpeg parameter support

---

Made with ❤️ for the open source community
