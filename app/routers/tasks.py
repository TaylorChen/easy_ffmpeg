"""
任务管理路由 - 查询和控制任务
"""
from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from pathlib import Path

from app.services.task_manager import task_manager, TaskStatus

router = APIRouter()


@router.get("/tasks")
async def get_tasks():
    """获取所有任务列表"""
    tasks = task_manager.get_recent_tasks(limit=20)
    return {
        "tasks": [task.to_dict() for task in tasks],
        "total": len(task_manager.tasks)
    }


@router.get("/tasks/{task_id}")
async def get_task(task_id: str):
    """获取单个任务状态"""
    task = task_manager.get_task(task_id)
    
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    
    return task.to_dict()


@router.post("/tasks/{task_id}/cancel")
async def cancel_task(task_id: str):
    """取消任务"""
    success = task_manager.cancel_task(task_id)
    
    if not success:
        raise HTTPException(status_code=404, detail="任务不存在或无法取消")
    
    return {"message": "任务已取消", "task_id": task_id}


@router.delete("/tasks/{task_id}")
async def delete_task(task_id: str):
    """删除任务记录"""
    success = task_manager.delete_task(task_id)
    
    if not success:
        raise HTTPException(status_code=404, detail="任务不存在")
    
    return {"message": "任务已删除", "task_id": task_id}


@router.post("/tasks/clear")
async def clear_completed():
    """清除已完成的任务"""
    count = task_manager.clear_completed()
    return {"message": f"已清除 {count} 个任务"}


@router.get("/tasks/{task_id}/download")
async def download_output(task_id: str):
    """下载任务输出文件"""
    task = task_manager.get_task(task_id)
    
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    
    if task.status != TaskStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="任务尚未完成")
    
    output_path = Path(task.output_file)
    
    if not output_path.exists():
        raise HTTPException(status_code=404, detail="输出文件不存在")
    
    return FileResponse(
        output_path,
        filename=output_path.name,
        media_type="application/octet-stream"
    )


@router.get("/files/uploads")
async def list_uploads():
    """列出上传的文件"""
    from app.main import UPLOAD_DIR
    
    files = []
    for file_path in UPLOAD_DIR.iterdir():
        if file_path.is_file():
            files.append({
                "name": file_path.name,
                "size": file_path.stat().st_size,
                "path": str(file_path)
            })
    
    return {"files": files}


@router.get("/files/outputs")
async def list_outputs():
    """列出输出的文件"""
    from app.main import OUTPUT_DIR
    
    files = []
    for file_path in OUTPUT_DIR.iterdir():
        if file_path.is_file():
            files.append({
                "name": file_path.name,
                "size": file_path.stat().st_size,
                "path": str(file_path)
            })
    
    return {"files": files}


@router.delete("/files/{file_type}/{filename}")
async def delete_file(file_type: str, filename: str):
    """删除文件"""
    from app.main import UPLOAD_DIR, OUTPUT_DIR
    
    if file_type == "uploads":
        file_path = UPLOAD_DIR / filename
    elif file_type == "outputs":
        file_path = OUTPUT_DIR / filename
    else:
        raise HTTPException(status_code=400, detail="无效的文件类型")
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="文件不存在")
    
    file_path.unlink()
    return {"message": "文件已删除", "filename": filename}
