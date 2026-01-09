"""
转换路由 - 处理媒体转换请求
"""
from pathlib import Path
from typing import Optional, List
from fastapi import APIRouter, HTTPException, BackgroundTasks, UploadFile, File, Form
import aiofiles

from app.services.ffmpeg_wrapper import FFmpegWrapper
from app.services.task_manager import task_manager
from app.models.schemas import ConvertRequest, CommandPreviewRequest

router = APIRouter()
ffmpeg = FFmpegWrapper()


@router.post("/convert/upload")
async def upload_file(file: UploadFile = File(...)):
    """上传文件"""
    from app.main import UPLOAD_DIR
    
    # 检查文件类型
    allowed_extensions = {
        ".mp4", ".mkv", ".avi", ".mov", ".webm", ".flv", ".wmv",
        ".mp3", ".aac", ".wav", ".flac", ".ogg", ".m4a",
        ".gif", ".png", ".jpg", ".jpeg", ".webp"
    }
    
    file_ext = Path(file.filename).suffix.lower()
    if file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=400, 
            detail=f"不支持的文件类型: {file_ext}"
        )
    
    # 保存文件
    file_path = UPLOAD_DIR / file.filename
    
    try:
        async with aiofiles.open(file_path, "wb") as f:
            content = await file.read()
            await f.write(content)
        
        # 获取媒体信息
        info = ffmpeg.get_media_info(str(file_path))
        
        return {
            "filename": file.filename,
            "path": str(file_path),
            "size": len(content),
            "info": info
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/convert/preview")
async def preview_command(request: CommandPreviewRequest):
    """预览生成的 FFmpeg 命令"""
    video_filters = request.video_filters or []
    audio_filters = request.audio_filters or []
    
    # 处理分辨率
    if request.resolution:
        video_filters.insert(0, f"scale={request.resolution.replace('x', ':')}")
    
    # 处理采样率
    if request.sample_rate:
        audio_filters.insert(0, f"aresample={request.sample_rate}")
    
    cmd = ffmpeg.build_command(
        input_file=request.input_file,
        output_file=request.output_file,
        video_codec=request.video_codec,
        audio_codec=request.audio_codec,
        video_bitrate=request.video_bitrate,
        audio_bitrate=request.audio_bitrate,
        fps=request.fps,
        start_time=request.start_time,
        duration=request.duration,
        video_filters=video_filters if video_filters else None,
        audio_filters=audio_filters if audio_filters else None,
    )
    
    # 处理宽高比
    if request.aspect_ratio:
        cmd.insert(-1, "-aspect")
        cmd.insert(-1, request.aspect_ratio)
    
    # 处理声道数
    if request.channels:
        cmd.insert(-1, "-ac")
        cmd.insert(-1, str(request.channels))
    
    # 处理禁用视频/音频/字幕
    if request.no_video:
        cmd.insert(-1, "-vn")
    if request.no_audio:
        cmd.insert(-1, "-an")
    if request.no_subtitle:
        cmd.insert(-1, "-sn")
    
    return {
        "command": " ".join(cmd),
        "command_list": cmd
    }


@router.post("/convert/start")
async def start_convert(
    background_tasks: BackgroundTasks,
    input_file: str = Form(...),
    output_format: str = Form("mp4"),
    video_codec: Optional[str] = Form(None),
    audio_codec: Optional[str] = Form(None),
    video_bitrate: Optional[str] = Form(None),
    audio_bitrate: Optional[str] = Form(None),
    resolution: Optional[str] = Form(None),
    fps: Optional[float] = Form(None),
    start_time: Optional[str] = Form(None),
    duration: Optional[str] = Form(None),
    no_video: bool = Form(False),
    no_audio: bool = Form(False),
):
    """开始转换任务"""
    from app.main import UPLOAD_DIR, OUTPUT_DIR
    
    # 验证输入文件
    input_path = Path(input_file)
    if not input_path.exists():
        # 尝试在上传目录查找
        input_path = UPLOAD_DIR / input_file
        if not input_path.exists():
            raise HTTPException(status_code=404, detail="输入文件不存在")
    
    # 生成输出文件名
    output_filename = f"{input_path.stem}_output.{output_format}"
    output_path = OUTPUT_DIR / output_filename
    
    # 获取输入文件时长
    info = ffmpeg.get_media_info(str(input_path))
    input_duration = info.get("format", {}).get("duration", 0)
    
    # 构建命令
    video_filters = []
    audio_filters = []
    
    if resolution:
        video_filters.append(f"scale={resolution.replace('x', ':')}")
    
    cmd = ffmpeg.build_command(
        input_file=str(input_path),
        output_file=str(output_path),
        video_codec=video_codec,
        audio_codec=audio_codec,
        video_bitrate=video_bitrate,
        audio_bitrate=audio_bitrate,
        fps=fps,
        start_time=start_time,
        duration=duration,
        video_filters=video_filters if video_filters else None,
        audio_filters=audio_filters if audio_filters else None,
    )
    
    # 处理禁用视频/音频
    if no_video:
        cmd.insert(-1, "-vn")
    if no_audio:
        cmd.insert(-1, "-an")
    
    # 创建任务
    task = task_manager.create_task(
        input_file=str(input_path),
        output_file=str(output_path),
        command=cmd,
        duration=input_duration
    )
    
    # 后台执行
    background_tasks.add_task(task_manager.run_task, task.id)
    
    return {
        "task_id": task.id,
        "command": " ".join(cmd),
        "output_file": str(output_path),
        "message": "任务已创建，正在处理中"
    }


@router.get("/convert/presets")
async def get_presets():
    """获取预设配置列表"""
    presets = [
        {
            "id": "web-h264",
            "name": "Web 视频 (H.264)",
            "description": "适合网页播放的 MP4 格式",
            "settings": {
                "output_format": "mp4",
                "video_codec": "libx264",
                "audio_codec": "aac",
                "video_bitrate": "2M",
                "audio_bitrate": "128k"
            }
        },
        {
            "id": "high-quality",
            "name": "高质量 (H.265)",
            "description": "高质量 HEVC 编码，文件更小",
            "settings": {
                "output_format": "mp4",
                "video_codec": "libx265",
                "audio_codec": "aac",
                "video_bitrate": "4M",
                "audio_bitrate": "192k"
            }
        },
        {
            "id": "audio-mp3",
            "name": "提取音频 (MP3)",
            "description": "只保留音频轨道，转为 MP3",
            "settings": {
                "output_format": "mp3",
                "audio_codec": "libmp3lame",
                "audio_bitrate": "320k",
                "no_video": True
            }
        },
        {
            "id": "gif",
            "name": "GIF 动图",
            "description": "转换为 GIF 动图格式",
            "settings": {
                "output_format": "gif",
                "resolution": "480x270",
                "fps": 15
            }
        },
        {
            "id": "fast-copy",
            "name": "快速复制",
            "description": "不重新编码，仅改变容器格式",
            "settings": {
                "video_codec": "copy",
                "audio_codec": "copy"
            }
        }
    ]
    
    return {"presets": presets}


@router.post("/merge/upload")
async def upload_merge_files(files: List[UploadFile] = File(...)):
    """上传要合并的视频文件"""
    from app.main import UPLOAD_DIR
    
    uploaded_files = []
    
    for file in files:
        file_ext = Path(file.filename).suffix.lower()
        if file_ext not in {".mp4", ".mkv", ".avi", ".mov", ".webm", ".flv"}:
            raise HTTPException(
                status_code=400,
                detail=f"不支持的视频格式: {file.filename}"
            )
        
        file_path = UPLOAD_DIR / file.filename
        
        async with aiofiles.open(file_path, "wb") as f:
            content = await file.read()
            await f.write(content)
        
        uploaded_files.append({
            "filename": file.filename,
            "path": str(file_path),
            "size": len(content)
        })
    
    return {"files": uploaded_files}


@router.post("/merge/start")
async def start_merge(
    background_tasks: BackgroundTasks,
    files: str = Form(...),  # JSON array of file paths
    output_format: str = Form("mp4")
):
    """开始合并视频"""
    from app.main import OUTPUT_DIR
    import json
    import uuid
    import tempfile
    
    try:
        file_paths = json.loads(files)
    except:
        raise HTTPException(status_code=400, detail="无效的文件列表格式")
    
    if len(file_paths) < 2:
        raise HTTPException(status_code=400, detail="至少需要两个文件")
    
    # 创建合并列表文件
    list_file = Path(tempfile.gettempdir()) / f"merge_{uuid.uuid4().hex}.txt"
    with open(list_file, "w") as f:
        for path in file_paths:
            f.write(f"file '{path}'\n")
    
    # 生成输出文件
    output_file = OUTPUT_DIR / f"merged_{uuid.uuid4().hex[:8]}.{output_format}"
    
    # 构建合并命令
    cmd = [
        "ffmpeg", "-f", "concat", "-safe", "0",
        "-i", str(list_file),
        "-c", "copy",
        str(output_file)
    ]
    
    # 创建任务
    task = task_manager.create_task(
        input_file=", ".join(file_paths),
        output_file=str(output_file),
        command=cmd
    )
    
    # 后台执行
    background_tasks.add_task(
        task_manager.run_task,
        task["id"],
        cleanup_files=[str(list_file)]
    )
    
    return {
        "task_id": task["id"],
        "output_file": str(output_file),
        "message": "合并任务已创建"
    }


@router.post("/subtitle/embed")
async def embed_subtitle(
    background_tasks: BackgroundTasks,
    video_file: str = Form(...),
    subtitle_file: UploadFile = File(...)
):
    """嵌入字幕到视频"""
    from app.main import UPLOAD_DIR, OUTPUT_DIR
    import uuid
    
    # 保存字幕文件
    sub_ext = Path(subtitle_file.filename).suffix.lower()
    if sub_ext not in {".srt", ".ass", ".vtt", ".sub"}:
        raise HTTPException(status_code=400, detail="不支持的字幕格式")
    
    sub_path = UPLOAD_DIR / subtitle_file.filename
    async with aiofiles.open(sub_path, "wb") as f:
        content = await subtitle_file.read()
        await f.write(content)
    
    # 生成输出文件
    output_file = OUTPUT_DIR / f"subtitled_{uuid.uuid4().hex[:8]}.mp4"
    
    # 构建命令 - 使用字幕滤镜
    if sub_ext == ".ass":
        sub_filter = f"ass='{sub_path}'"
    else:
        sub_filter = f"subtitles='{sub_path}'"
    
    cmd = [
        "ffmpeg", "-i", video_file,
        "-vf", sub_filter,
        "-c:a", "copy",
        str(output_file)
    ]
    
    # 创建任务
    task = task_manager.create_task(
        input_file=video_file,
        output_file=str(output_file),
        command=cmd
    )
    
    background_tasks.add_task(task_manager.run_task, task["id"])
    
    return {
        "task_id": task["id"],
        "output_file": str(output_file),
        "message": "字幕嵌入任务已创建"
    }


@router.post("/subtitle/extract")
async def extract_subtitle(
    background_tasks: BackgroundTasks,
    video_file: str = Form(...),
    output_format: str = Form("srt")
):
    """从视频提取字幕"""
    from app.main import OUTPUT_DIR
    import uuid
    
    if output_format not in {"srt", "ass", "vtt"}:
        raise HTTPException(status_code=400, detail="不支持的输出格式")
    
    output_file = OUTPUT_DIR / f"subtitle_{uuid.uuid4().hex[:8]}.{output_format}"
    
    # 提取第一个字幕轨道
    cmd = [
        "ffmpeg", "-i", video_file,
        "-map", "0:s:0",
        str(output_file)
    ]
    
    task = task_manager.create_task(
        input_file=video_file,
        output_file=str(output_file),
        command=cmd
    )
    
    background_tasks.add_task(task_manager.run_task, task["id"])
    
    return {
        "task_id": task["id"],
        "output_file": str(output_file),
        "message": "字幕提取任务已创建"
    }

