"""
FFmpeg 封装层 - 提供 FFmpeg 命令的 Python 接口
"""
import subprocess
import json
import re
import shutil
from pathlib import Path
from typing import Optional, Tuple, Dict, List, Any


class FFmpegWrapper:
    """FFmpeg 命令封装类"""
    
    def __init__(self):
        self.ffmpeg_path = shutil.which("ffmpeg") or "ffmpeg"
        self.ffprobe_path = shutil.which("ffprobe") or "ffprobe"
    
    def check_ffmpeg(self) -> Tuple[bool, str]:
        """
        检查 FFmpeg 是否可用
        返回: (是否可用, 版本信息)
        """
        try:
            result = subprocess.run(
                [self.ffmpeg_path, "-version"],
                capture_output=True,
                text=True,
                timeout=10
            )
            if result.returncode == 0:
                # 提取版本号
                version_match = re.search(r"ffmpeg version (\S+)", result.stdout)
                version = version_match.group(1) if version_match else "unknown"
                return True, version
            return False, "FFmpeg 返回错误"
        except FileNotFoundError:
            return False, "FFmpeg 未安装或不在 PATH 中"
        except subprocess.TimeoutExpired:
            return False, "FFmpeg 响应超时"
        except Exception as e:
            return False, str(e)
    
    def get_media_info(self, file_path: str) -> Dict[str, Any]:
        """
        获取媒体文件信息
        """
        try:
            result = subprocess.run(
                [
                    self.ffprobe_path,
                    "-v", "quiet",
                    "-print_format", "json",
                    "-show_format",
                    "-show_streams",
                    file_path
                ],
                capture_output=True,
                text=True,
                timeout=30
            )
            
            if result.returncode == 0:
                info = json.loads(result.stdout)
                return self._parse_media_info(info)
            else:
                return {"error": result.stderr or "无法获取媒体信息"}
        except json.JSONDecodeError:
            return {"error": "解析媒体信息失败"}
        except Exception as e:
            return {"error": str(e)}
    
    def _parse_media_info(self, raw_info: Dict) -> Dict[str, Any]:
        """解析媒体信息为更友好的格式"""
        result = {
            "format": {},
            "video": None,
            "audio": None,
            "subtitle": None,
            "streams": []
        }
        
        # 格式信息
        if "format" in raw_info:
            fmt = raw_info["format"]
            result["format"] = {
                "filename": Path(fmt.get("filename", "")).name,
                "format_name": fmt.get("format_name", ""),
                "format_long_name": fmt.get("format_long_name", ""),
                "duration": float(fmt.get("duration", 0)),
                "size": int(fmt.get("size", 0)),
                "bit_rate": int(fmt.get("bit_rate", 0)),
            }
        
        # 流信息
        for stream in raw_info.get("streams", []):
            stream_type = stream.get("codec_type")
            stream_info = {
                "index": stream.get("index"),
                "codec_name": stream.get("codec_name"),
                "codec_long_name": stream.get("codec_long_name"),
            }
            
            if stream_type == "video":
                stream_info.update({
                    "width": stream.get("width"),
                    "height": stream.get("height"),
                    "fps": self._parse_fps(stream.get("r_frame_rate", "0/1")),
                    "bit_rate": int(stream.get("bit_rate", 0)),
                    "pix_fmt": stream.get("pix_fmt"),
                })
                if result["video"] is None:
                    result["video"] = stream_info
            
            elif stream_type == "audio":
                stream_info.update({
                    "sample_rate": int(stream.get("sample_rate", 0)),
                    "channels": stream.get("channels"),
                    "channel_layout": stream.get("channel_layout"),
                    "bit_rate": int(stream.get("bit_rate", 0)),
                })
                if result["audio"] is None:
                    result["audio"] = stream_info
            
            elif stream_type == "subtitle":
                if result["subtitle"] is None:
                    result["subtitle"] = stream_info
            
            result["streams"].append(stream_info)
        
        return result
    
    def _parse_fps(self, fps_str: str) -> float:
        """解析帧率字符串"""
        try:
            if "/" in fps_str:
                num, den = fps_str.split("/")
                return round(float(num) / float(den), 2) if float(den) != 0 else 0
            return float(fps_str)
        except:
            return 0
    
    def get_formats(self) -> Dict[str, List[str]]:
        """获取支持的格式列表"""
        muxers = []
        demuxers = []
        
        try:
            # 获取 muxers
            result = subprocess.run(
                [self.ffmpeg_path, "-muxers", "-hide_banner"],
                capture_output=True,
                text=True,
                timeout=10
            )
            if result.returncode == 0:
                for line in result.stdout.split("\n"):
                    match = re.match(r"\s*E\s+(\w+)\s+", line)
                    if match:
                        muxers.append(match.group(1))
            
            # 获取 demuxers
            result = subprocess.run(
                [self.ffmpeg_path, "-demuxers", "-hide_banner"],
                capture_output=True,
                text=True,
                timeout=10
            )
            if result.returncode == 0:
                for line in result.stdout.split("\n"):
                    match = re.match(r"\s*D\s+(\w+)\s+", line)
                    if match:
                        demuxers.append(match.group(1))
        except:
            pass
        
        return {
            "muxers": muxers,
            "demuxers": demuxers
        }
    
    def get_codecs(self) -> Dict[str, List[Dict]]:
        """获取支持的编解码器列表"""
        video_encoders = []
        video_decoders = []
        audio_encoders = []
        audio_decoders = []
        
        try:
            result = subprocess.run(
                [self.ffmpeg_path, "-codecs", "-hide_banner"],
                capture_output=True,
                text=True,
                timeout=10
            )
            if result.returncode == 0:
                for line in result.stdout.split("\n"):
                    # 格式: D.V... codec_name  Description
                    match = re.match(r"\s*([D.])([E.])([VAS])...\s+(\w+)\s+(.*)", line)
                    if match:
                        can_decode = match.group(1) == "D"
                        can_encode = match.group(2) == "E"
                        codec_type = match.group(3)
                        name = match.group(4)
                        desc = match.group(5).strip()
                        
                        codec_info = {"name": name, "description": desc}
                        
                        if codec_type == "V":
                            if can_encode:
                                video_encoders.append(codec_info)
                            if can_decode:
                                video_decoders.append(codec_info)
                        elif codec_type == "A":
                            if can_encode:
                                audio_encoders.append(codec_info)
                            if can_decode:
                                audio_decoders.append(codec_info)
        except:
            pass
        
        return {
            "video_encoders": video_encoders[:50],  # 限制返回数量
            "video_decoders": video_decoders[:50],
            "audio_encoders": audio_encoders[:50],
            "audio_decoders": audio_decoders[:50],
        }
    
    def build_command(
        self,
        input_file: str,
        output_file: str,
        video_codec: Optional[str] = None,
        audio_codec: Optional[str] = None,
        video_bitrate: Optional[str] = None,
        audio_bitrate: Optional[str] = None,
        resolution: Optional[str] = None,
        fps: Optional[float] = None,
        start_time: Optional[str] = None,
        duration: Optional[str] = None,
        video_filters: Optional[List[str]] = None,
        audio_filters: Optional[List[str]] = None,
        extra_args: Optional[List[str]] = None,
        overwrite: bool = True,
    ) -> List[str]:
        """
        构建 FFmpeg 命令
        """
        cmd = [self.ffmpeg_path]
        
        # 覆盖输出
        if overwrite:
            cmd.append("-y")
        
        # 开始时间
        if start_time:
            cmd.extend(["-ss", start_time])
        
        # 输入文件
        cmd.extend(["-i", input_file])
        
        # 持续时间
        if duration:
            cmd.extend(["-t", duration])
        
        # 视频编码
        if video_codec:
            if video_codec == "copy":
                cmd.extend(["-c:v", "copy"])
            else:
                cmd.extend(["-c:v", video_codec])
        
        # 音频编码
        if audio_codec:
            if audio_codec == "copy":
                cmd.extend(["-c:a", "copy"])
            else:
                cmd.extend(["-c:a", audio_codec])
        
        # 视频比特率
        if video_bitrate:
            cmd.extend(["-b:v", video_bitrate])
        
        # 音频比特率
        if audio_bitrate:
            cmd.extend(["-b:a", audio_bitrate])
        
        # 分辨率
        if resolution:
            cmd.extend(["-s", resolution])
        
        # 帧率
        if fps:
            cmd.extend(["-r", str(fps)])
        
        # 视频滤镜
        if video_filters:
            cmd.extend(["-vf", ",".join(video_filters)])
        
        # 音频滤镜
        if audio_filters:
            cmd.extend(["-af", ",".join(audio_filters)])
        
        # 额外参数
        if extra_args:
            cmd.extend(extra_args)
        
        # 输出文件
        cmd.append(output_file)
        
        return cmd
    
    def execute(
        self,
        cmd: List[str],
        progress_callback=None
    ) -> Tuple[bool, str]:
        """
        执行 FFmpeg 命令
        返回: (是否成功, 输出信息)
        """
        try:
            process = subprocess.Popen(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True
            )
            
            _, stderr = process.communicate()
            
            if process.returncode == 0:
                return True, "处理完成"
            else:
                return False, stderr
        except Exception as e:
            return False, str(e)
