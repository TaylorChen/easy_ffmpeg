"""
数据模型定义
"""
from typing import Optional, List
from pydantic import BaseModel


class MediaInfo(BaseModel):
    """媒体信息"""
    filename: str
    format_name: str
    format_long_name: str
    duration: float
    size: int
    bit_rate: int


class VideoStream(BaseModel):
    """视频流信息"""
    index: int
    codec_name: str
    width: int
    height: int
    fps: float
    bit_rate: Optional[int] = None


class AudioStream(BaseModel):
    """音频流信息"""
    index: int
    codec_name: str
    sample_rate: int
    channels: int
    bit_rate: Optional[int] = None


class ConvertRequest(BaseModel):
    """转换请求"""
    input_file: str
    output_format: str = "mp4"
    
    # 视频设置
    video_codec: Optional[str] = None
    video_bitrate: Optional[str] = None
    resolution: Optional[str] = None
    fps: Optional[float] = None
    aspect_ratio: Optional[str] = None
    
    # 音频设置
    audio_codec: Optional[str] = None
    audio_bitrate: Optional[str] = None
    sample_rate: Optional[int] = None
    channels: Optional[int] = None
    
    # 时间设置
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    duration: Optional[str] = None
    
    # 滤镜
    video_filters: Optional[List[str]] = None
    audio_filters: Optional[List[str]] = None
    
    # 其他
    no_video: bool = False
    no_audio: bool = False
    no_subtitle: bool = False
    copy_video: bool = False
    copy_audio: bool = False


class ConvertResponse(BaseModel):
    """转换响应"""
    task_id: str
    command: str
    message: str


class TaskInfo(BaseModel):
    """任务信息"""
    id: str
    input_file: str
    output_file: str
    command: str
    status: str
    progress: float
    message: str


class CommandPreviewRequest(BaseModel):
    """命令预览请求"""
    input_file: str
    output_file: str
    
    # 视频设置
    video_codec: Optional[str] = None
    video_bitrate: Optional[str] = None
    resolution: Optional[str] = None
    fps: Optional[float] = None
    aspect_ratio: Optional[str] = None
    
    # 音频设置  
    audio_codec: Optional[str] = None
    audio_bitrate: Optional[str] = None
    sample_rate: Optional[int] = None
    channels: Optional[int] = None
    
    # 时间设置
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    duration: Optional[str] = None
    
    # 滤镜
    video_filters: Optional[List[str]] = None
    audio_filters: Optional[List[str]] = None
    
    # 其他
    no_video: bool = False
    no_audio: bool = False
    no_subtitle: bool = False


class PresetConfig(BaseModel):
    """预设配置"""
    name: str
    description: str
    video_codec: Optional[str] = None
    audio_codec: Optional[str] = None
    video_bitrate: Optional[str] = None
    audio_bitrate: Optional[str] = None
    resolution: Optional[str] = None
    extra_args: Optional[List[str]] = None
