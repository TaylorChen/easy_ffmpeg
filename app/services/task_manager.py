"""
任务管理服务 - 管理转换任务队列
"""
import uuid
import asyncio
import subprocess
import re
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional, Any
from dataclasses import dataclass, field
from enum import Enum


class TaskStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


@dataclass
class Task:
    id: str
    input_file: str
    output_file: str
    command: List[str]
    status: TaskStatus = TaskStatus.PENDING
    progress: float = 0.0
    message: str = ""
    created_at: datetime = field(default_factory=datetime.now)
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration: Optional[float] = None  # 输入文件总时长（秒）
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "input_file": Path(self.input_file).name,
            "output_file": Path(self.output_file).name,
            "command": " ".join(self.command),
            "status": self.status.value,
            "progress": self.progress,
            "message": self.message,
            "created_at": self.created_at.isoformat(),
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
        }


class TaskManager:
    """任务管理器 - 单例模式"""
    
    _instance = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._initialized = False
        return cls._instance
    
    def __init__(self):
        if self._initialized:
            return
        self._initialized = True
        self.tasks: Dict[str, Task] = {}
        self.running_processes: Dict[str, subprocess.Popen] = {}
        self.max_concurrent = 2  # 最大并发任务数
    
    def create_task(
        self,
        input_file: str,
        output_file: str,
        command: List[str],
        duration: Optional[float] = None
    ) -> Task:
        """创建新任务"""
        task_id = str(uuid.uuid4())[:8]
        task = Task(
            id=task_id,
            input_file=input_file,
            output_file=output_file,
            command=command,
            duration=duration
        )
        self.tasks[task_id] = task
        return task
    
    def get_task(self, task_id: str) -> Optional[Task]:
        """获取任务"""
        return self.tasks.get(task_id)
    
    def get_all_tasks(self) -> List[Task]:
        """获取所有任务"""
        return list(self.tasks.values())
    
    def get_recent_tasks(self, limit: int = 10) -> List[Task]:
        """获取最近的任务"""
        sorted_tasks = sorted(
            self.tasks.values(),
            key=lambda t: t.created_at,
            reverse=True
        )
        return sorted_tasks[:limit]
    
    async def run_task(self, task_id: str) -> bool:
        """异步执行任务"""
        task = self.get_task(task_id)
        if not task:
            return False
        
        task.status = TaskStatus.RUNNING
        task.started_at = datetime.now()
        
        try:
            process = subprocess.Popen(
                task.command,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True
            )
            self.running_processes[task_id] = process
            
            # 读取 stderr 获取进度
            while True:
                line = process.stderr.readline()
                if not line and process.poll() is not None:
                    break
                
                # 解析进度
                if task.duration and task.duration > 0:
                    time_match = re.search(r"time=(\d+):(\d+):(\d+\.?\d*)", line)
                    if time_match:
                        hours = int(time_match.group(1))
                        minutes = int(time_match.group(2))
                        seconds = float(time_match.group(3))
                        current_time = hours * 3600 + minutes * 60 + seconds
                        task.progress = min(99, (current_time / task.duration) * 100)
                
                await asyncio.sleep(0.01)
            
            # 等待进程完成
            return_code = process.wait()
            
            if return_code == 0:
                task.status = TaskStatus.COMPLETED
                task.progress = 100
                task.message = "处理完成"
            else:
                task.status = TaskStatus.FAILED
                _, stderr = process.communicate()
                task.message = stderr or "处理失败"
            
        except Exception as e:
            task.status = TaskStatus.FAILED
            task.message = str(e)
        finally:
            task.completed_at = datetime.now()
            if task_id in self.running_processes:
                del self.running_processes[task_id]
        
        return task.status == TaskStatus.COMPLETED
    
    def cancel_task(self, task_id: str) -> bool:
        """取消任务"""
        task = self.get_task(task_id)
        if not task:
            return False
        
        if task.status == TaskStatus.RUNNING:
            process = self.running_processes.get(task_id)
            if process:
                process.terminate()
                del self.running_processes[task_id]
        
        task.status = TaskStatus.CANCELLED
        task.message = "已取消"
        return True
    
    def delete_task(self, task_id: str) -> bool:
        """删除任务记录"""
        if task_id in self.tasks:
            # 如果正在运行，先取消
            self.cancel_task(task_id)
            del self.tasks[task_id]
            return True
        return False
    
    def clear_completed(self) -> int:
        """清除已完成的任务"""
        to_remove = [
            tid for tid, task in self.tasks.items()
            if task.status in [TaskStatus.COMPLETED, TaskStatus.FAILED, TaskStatus.CANCELLED]
        ]
        for tid in to_remove:
            del self.tasks[tid]
        return len(to_remove)


# 全局任务管理器实例
task_manager = TaskManager()
