"""
FastAPI 应用入口
"""
import os
from pathlib import Path
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware

from app.routers import convert, info, tasks
from app.services.ffmpeg_wrapper import FFmpegWrapper

# 创建应用实例
app = FastAPI(
    title="EasyFFmpeg",
    description="可视化多媒体处理平台 - 让 FFmpeg 变得简单易用",
    version="1.0.0",
)

# CORS 配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 静态文件目录
BASE_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = BASE_DIR / "static"
UPLOAD_DIR = BASE_DIR / "uploads"
OUTPUT_DIR = BASE_DIR / "output"

# 确保目录存在
UPLOAD_DIR.mkdir(exist_ok=True)
OUTPUT_DIR.mkdir(exist_ok=True)

# 挂载静态文件
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

# 注册路由
app.include_router(info.router, prefix="/api", tags=["信息"])
app.include_router(convert.router, prefix="/api", tags=["转换"])
app.include_router(tasks.router, prefix="/api", tags=["任务"])


@app.get("/")
async def root():
    """返回主页"""
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api/health")
async def health_check():
    """健康检查"""
    ffmpeg = FFmpegWrapper()
    ffmpeg_ok, ffmpeg_version = ffmpeg.check_ffmpeg()
    
    return {
        "status": "ok" if ffmpeg_ok else "error",
        "ffmpeg": {
            "available": ffmpeg_ok,
            "version": ffmpeg_version
        }
    }


@app.get("/api/config")
async def get_config():
    """获取配置信息"""
    return {
        "upload_dir": str(UPLOAD_DIR),
        "output_dir": str(OUTPUT_DIR),
        "max_file_size": 1024 * 1024 * 500,  # 500MB
    }
