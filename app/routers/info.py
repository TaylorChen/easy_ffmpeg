"""
信息查询路由 - 获取 FFmpeg 和媒体信息
"""
from pathlib import Path
from fastapi import APIRouter, HTTPException, UploadFile, File
import aiofiles

from app.services.ffmpeg_wrapper import FFmpegWrapper

router = APIRouter()
ffmpeg = FFmpegWrapper()


@router.get("/info/ffmpeg")
async def get_ffmpeg_info():
    """获取 FFmpeg 信息"""
    ok, version = ffmpeg.check_ffmpeg()
    
    if not ok:
        raise HTTPException(status_code=500, detail=f"FFmpeg 不可用: {version}")
    
    return {
        "version": version,
        "path": ffmpeg.ffmpeg_path,
        "available": True
    }


@router.get("/info/formats")
async def get_formats():
    """获取支持的格式列表"""
    formats = ffmpeg.get_formats()
    
    # 常用格式优先
    common_formats = {
        "video": ["mp4", "mkv", "avi", "mov", "webm", "flv", "wmv", "mpeg"],
        "audio": ["mp3", "aac", "wav", "flac", "ogg", "m4a", "wma"],
        "image": ["gif", "png", "jpg", "webp"]
    }
    
    return {
        "common": common_formats,
        "muxers": formats["muxers"],
        "demuxers": formats["demuxers"]
    }


@router.get("/info/codecs")
async def get_codecs():
    """获取支持的编解码器列表"""
    codecs = ffmpeg.get_codecs()
    
    # 常用编码器
    common_codecs = {
        "video": [
            {"name": "libx264", "description": "H.264 / AVC - 最通用的视频编码"},
            {"name": "libx265", "description": "H.265 / HEVC - 更高效的压缩"},
            {"name": "libvpx-vp9", "description": "VP9 - 开源高效编码"},
            {"name": "libaom-av1", "description": "AV1 - 最新一代开源编码"},
            {"name": "copy", "description": "复制原始流 - 不重新编码"},
        ],
        "audio": [
            {"name": "aac", "description": "AAC - 最通用的音频编码"},
            {"name": "libmp3lame", "description": "MP3 - 广泛兼容"},
            {"name": "libopus", "description": "Opus - 高质量低延迟"},
            {"name": "flac", "description": "FLAC - 无损压缩"},
            {"name": "copy", "description": "复制原始流 - 不重新编码"},
        ]
    }
    
    return {
        "common": common_codecs,
        **codecs
    }


@router.get("/info/resolutions")
async def get_resolutions():
    """获取常用分辨率列表"""
    return {
        "presets": [
            {"label": "4K UHD", "value": "3840x2160"},
            {"label": "2K QHD", "value": "2560x1440"},
            {"label": "1080p Full HD", "value": "1920x1080"},
            {"label": "720p HD", "value": "1280x720"},
            {"label": "480p SD", "value": "854x480"},
            {"label": "360p", "value": "640x360"},
        ],
        "aspect_ratios": [
            {"label": "16:9", "value": "16:9"},
            {"label": "4:3", "value": "4:3"},
            {"label": "1:1", "value": "1:1"},
            {"label": "9:16 (竖屏)", "value": "9:16"},
        ]
    }


@router.post("/info/media")
async def get_media_info(file: UploadFile = File(...)):
    """获取上传文件的媒体信息"""
    # 保存临时文件
    from app.main import UPLOAD_DIR
    
    temp_path = UPLOAD_DIR / file.filename
    
    try:
        async with aiofiles.open(temp_path, "wb") as f:
            content = await file.read()
            await f.write(content)
        
        # 获取媒体信息
        info = ffmpeg.get_media_info(str(temp_path))
        
        if "error" in info:
            raise HTTPException(status_code=400, detail=info["error"])
        
        return {
            "filename": file.filename,
            "path": str(temp_path),
            **info
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/info/media/{filename}")
async def get_file_info(filename: str):
    """获取已上传文件的媒体信息"""
    from app.main import UPLOAD_DIR
    
    file_path = UPLOAD_DIR / filename
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="文件不存在")
    
    info = ffmpeg.get_media_info(str(file_path))
    
    if "error" in info:
        raise HTTPException(status_code=400, detail=info["error"])
    
    return info
