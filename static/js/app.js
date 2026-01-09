/**
 * EasyFFmpeg - 主应用逻辑
 */

class EasyFFmpeg {
    constructor() {
        // 状态
        this.currentFile = null;
        this.currentFilePath = null;
        this.mediaInfo = null;
        this.currentPage = 'convert';
        this.presets = [];
        this.activePreset = 'web-h264';

        // 任务轮询
        this.taskPollInterval = null;

        // 初始化
        this.init();
    }

    async init() {
        // 检查 FFmpeg
        await this.checkFFmpeg();

        // 加载预设
        await this.loadPresets();

        // 绑定事件
        this.bindEvents();

        // 初始化页面
        this.updateCommandPreview();
    }

    /**
     * 检查 FFmpeg 状态
     */
    async checkFFmpeg() {
        const statusEl = document.getElementById('ffmpegStatus');
        try {
            const data = await API.healthCheck();
            if (data.ffmpeg.available) {
                statusEl.classList.add('online');
                statusEl.classList.remove('offline');
                statusEl.querySelector('.status-text').textContent = `FFmpeg ${data.ffmpeg.version}`;
            } else {
                throw new Error('FFmpeg 不可用');
            }
        } catch (error) {
            statusEl.classList.add('offline');
            statusEl.classList.remove('online');
            statusEl.querySelector('.status-text').textContent = 'FFmpeg 不可用';
            this.showToast('FFmpeg 检测失败，请确保已安装', 'error');
        }
    }

    /**
     * 加载预设
     */
    async loadPresets() {
        try {
            const data = await API.getPresets();
            this.presets = data.presets;
        } catch (error) {
            console.error('加载预设失败:', error);
        }
    }

    /**
     * 绑定事件
     */
    bindEvents() {
        // 导航切换
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                this.switchPage(item.dataset.page);
            });
        });

        // 文件上传
        const uploadArea = document.getElementById('uploadArea');
        const fileInput = document.getElementById('fileInput');
        const selectFileBtn = document.getElementById('selectFileBtn');

        selectFileBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            fileInput.click();
        });

        uploadArea.addEventListener('click', () => fileInput.click());

        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                this.handleFileUpload(files[0]);
            }
        });

        fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.handleFileUpload(e.target.files[0]);
            }
        });

        // 预设按钮
        document.getElementById('presetButtons').addEventListener('click', (e) => {
            if (e.target.classList.contains('preset-btn')) {
                this.applyPreset(e.target.dataset.preset);
            }
        });

        // 设置变化 - 更新命令预览
        const settingInputs = [
            'outputFormat', 'videoCodec', 'resolution', 'videoBitrate', 'fps',
            'audioCodec', 'audioBitrate', 'sampleRate',
            'noVideo', 'noAudio', 'startTime', 'duration'
        ];

        settingInputs.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('change', () => this.updateCommandPreview());
                if (el.type === 'text') {
                    el.addEventListener('input', () => this.updateCommandPreview());
                }
            }
        });

        // 复制命令
        document.getElementById('copyCommandBtn').addEventListener('click', () => {
            const command = document.getElementById('commandPreview').textContent;
            navigator.clipboard.writeText(command).then(() => {
                this.showToast('命令已复制到剪贴板', 'success');
            });
        });

        // 开始转换
        document.getElementById('startConvertBtn').addEventListener('click', () => {
            this.startConvert();
        });

        // 清除任务
        document.getElementById('clearTasksBtn').addEventListener('click', () => {
            this.clearCompletedTasks();
        });

        // 更换文件按钮
        document.getElementById('changeFileBtn').addEventListener('click', () => {
            this.resetUpload();
            document.getElementById('fileInput').click();
        });

        // ========== 视频裁剪页面 ==========
        document.getElementById('startTrimBtn')?.addEventListener('click', () => {
            this.startTrim();
        });

        // ========== 音频处理页面 ==========
        document.querySelectorAll('.action-card').forEach(card => {
            card.addEventListener('click', (e) => {
                const action = e.currentTarget.dataset.action;
                this.selectAudioAction(action);
            });
        });

        document.getElementById('volumeSlider')?.addEventListener('input', (e) => {
            document.getElementById('volumeValue').textContent = `${e.target.value}%`;
        });

        document.getElementById('startAudioBtn')?.addEventListener('click', () => {
            this.startAudioProcess();
        });

        // ========== 滤镜页面 ==========
        document.querySelectorAll('[data-filter]').forEach(checkbox => {
            checkbox.addEventListener('change', () => this.updateFilterPreview());
        });

        ['brightnessSlider', 'contrastSlider', 'saturationSlider'].forEach(id => {
            const slider = document.getElementById(id);
            if (slider) {
                slider.addEventListener('input', (e) => {
                    const valueId = id.replace('Slider', 'Value');
                    document.getElementById(valueId).textContent =
                        id === 'brightnessSlider' ? e.target.value : parseFloat(e.target.value).toFixed(1);
                    this.updateFilterPreview();
                });
            }
        });

        document.getElementById('applyFiltersBtn')?.addEventListener('click', () => {
            this.applyFilters();
        });

        // ========== 高级模式 ==========
        ['advInputFile', 'customCommand', 'advOutputFile'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('input', () => this.updateAdvancedPreview());
            }
        });

        document.getElementById('runCustomBtn')?.addEventListener('click', () => {
            this.runCustomCommand();
        });

        // ========== 视频合并 ==========
        document.getElementById('addMergeFileBtn')?.addEventListener('click', () => {
            document.getElementById('mergeFileInput').click();
        });

        document.getElementById('mergeFileInput')?.addEventListener('change', (e) => {
            this.addMergeFiles(e.target.files);
            e.target.value = '';
        });

        document.getElementById('clearMergeFilesBtn')?.addEventListener('click', () => {
            this.clearMergeFiles();
        });

        document.getElementById('startMergeBtn')?.addEventListener('click', () => {
            this.startMerge();
        });

        // ========== 字幕处理 ==========
        document.querySelectorAll('.subtitle-action').forEach(card => {
            card.addEventListener('click', (e) => {
                this.selectSubtitleAction(e.currentTarget.dataset.action);
            });
        });

        document.getElementById('selectSubtitleBtn')?.addEventListener('click', () => {
            document.getElementById('subtitleFileInput').click();
        });

        document.getElementById('subtitleFileInput')?.addEventListener('change', (e) => {
            if (e.target.files[0]) {
                this.subtitleFile = e.target.files[0];
                document.getElementById('subtitleFilePath').value = e.target.files[0].name;
            }
        });

        document.getElementById('startSubtitleBtn')?.addEventListener('click', () => {
            this.processSubtitle();
        });

        // ========== 批量处理 ==========
        document.getElementById('addBatchFilesBtn')?.addEventListener('click', () => {
            document.getElementById('batchFileInput').click();
        });

        document.getElementById('batchFileInput')?.addEventListener('change', (e) => {
            this.addBatchFiles(e.target.files);
            e.target.value = '';
        });

        document.getElementById('clearBatchFilesBtn')?.addEventListener('click', () => {
            this.clearBatchFiles();
        });

        document.getElementById('startBatchBtn')?.addEventListener('click', () => {
            this.startBatchProcess();
        });
    }

    /**
     * 切换页面
     */
    switchPage(page) {
        this.currentPage = page;

        // 更新导航状态
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.page === page);
        });

        // 更新页面标题
        const titles = {
            convert: { title: '格式转换', desc: '将视频或音频转换为其他格式' },
            trim: { title: '视频裁剪', desc: '按时间段裁剪视频' },
            audio: { title: '音频处理', desc: '提取、转换或调整音频' },
            filters: { title: '滤镜效果', desc: '添加各种视频和音频效果' },
            merge: { title: '视频合并', desc: '将多个视频拼接合并' },
            subtitle: { title: '字幕处理', desc: '嵌入、提取或转换字幕' },
            batch: { title: '批量处理', desc: '对多个文件应用相同设置' },
            advanced: { title: '高级模式', desc: '直接输入 FFmpeg 命令' },
            presets: { title: '预设管理', desc: '管理常用的转换配置' },
            tasks: { title: '任务队列', desc: '查看和管理转换任务' },
        };

        const info = titles[page] || titles.convert;
        document.getElementById('pageTitle').textContent = info.title;
        document.getElementById('pageDesc').textContent = info.desc;

        // 显示对应页面
        document.querySelectorAll('.page-content').forEach(el => {
            el.classList.add('hidden');
        });

        const pageId = `${page}Page`;
        const pageEl = document.getElementById(pageId);
        if (pageEl) {
            pageEl.classList.remove('hidden');
        } else {
            document.getElementById('convertPage').classList.remove('hidden');
        }

        // 特殊页面处理
        if (page === 'tasks') {
            this.loadTasks();
            this.startTaskPolling();
        } else {
            this.stopTaskPolling();
        }

        if (page === 'presets') {
            this.loadPresetsPage();
        }
    }

    /**
     * 处理文件上传
     */
    async handleFileUpload(file) {
        // 显示上传进度
        this.showUploadProgress(true);
        this.updateUploadProgress(0, '准备上传...');

        try {
            // 使用 XMLHttpRequest 以支持进度
            const data = await this.uploadFileWithProgress(file);

            this.currentFile = file;
            this.currentFilePath = data.path;
            this.mediaInfo = data.info;

            // 隐藏进度，显示文件信息
            this.showUploadProgress(false);
            this.displayFileInfo(file, data);

            // 更新命令预览
            this.updateCommandPreview();

            // 启用转换按钮
            document.getElementById('startConvertBtn').disabled = false;

            this.showToast('文件上传成功', 'success');
        } catch (error) {
            this.showUploadProgress(false);
            this.showToast(`上传失败: ${error.message}`, 'error');
        }
    }

    /**
     * 带进度的文件上传
     */
    uploadFileWithProgress(file) {
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            const formData = new FormData();
            formData.append('file', file);

            xhr.upload.addEventListener('progress', (e) => {
                if (e.lengthComputable) {
                    const percent = Math.round((e.loaded / e.total) * 100);
                    this.updateUploadProgress(percent, `正在上传... ${percent}%`);
                }
            });

            xhr.addEventListener('load', () => {
                if (xhr.status >= 200 && xhr.status < 300) {
                    try {
                        resolve(JSON.parse(xhr.responseText));
                    } catch (e) {
                        reject(new Error('解析响应失败'));
                    }
                } else {
                    try {
                        const err = JSON.parse(xhr.responseText);
                        reject(new Error(err.detail || '上传失败'));
                    } catch (e) {
                        reject(new Error('上传失败'));
                    }
                }
            });

            xhr.addEventListener('error', () => reject(new Error('网络错误')));
            xhr.open('POST', '/api/convert/upload');
            xhr.send(formData);
        });
    }

    /**
     * 显示/隐藏上传进度
     */
    showUploadProgress(show) {
        const placeholder = document.getElementById('uploadPlaceholder');
        const progress = document.getElementById('uploadProgress');

        if (show) {
            placeholder.classList.add('hidden');
            progress.classList.remove('hidden');
        } else {
            placeholder.classList.remove('hidden');
            progress.classList.add('hidden');
        }
    }

    /**
     * 更新上传进度
     */
    updateUploadProgress(percent, status) {
        const ring = document.getElementById('progressRing');
        const percentText = document.getElementById('progressPercent');
        const statusText = document.getElementById('uploadStatus');

        // 更新进度环 (周长 = 2 * π * r = 2 * 3.14 * 45 ≈ 283)
        const offset = 283 - (283 * percent / 100);
        ring.style.strokeDashoffset = offset;

        percentText.textContent = `${percent}%`;
        statusText.textContent = status;
    }

    /**
     * 重置上传状态
     */
    resetUpload() {
        this.currentFile = null;
        this.currentFilePath = null;
        this.mediaInfo = null;

        document.getElementById('fileInfo').classList.add('hidden');
        document.getElementById('startConvertBtn').disabled = true;
        this.updateUploadProgress(0, '');
        this.updateCommandPreview();
    }

    /**
     * 显示文件信息
     */
    displayFileInfo(file, data) {
        const fileInfo = document.getElementById('fileInfo');
        fileInfo.classList.remove('hidden');

        const info = data.info;

        // 文件名
        document.getElementById('fileName').textContent = file.name;

        // 基本信息
        const format = info.format?.format_long_name || info.format?.format_name || '-';
        document.getElementById('fileFormat').textContent = format;

        const duration = info.format?.duration || 0;
        document.getElementById('fileDuration').textContent = this.formatDuration(duration);

        document.getElementById('fileSize').textContent = this.formatFileSize(file.size);

        const bitrate = info.format?.bit_rate || 0;
        document.getElementById('fileBitrate').textContent = bitrate ? this.formatBitrate(bitrate) : '-';

        // 视频轨道信息
        const videoSection = document.getElementById('videoMetaSection');
        if (info.video) {
            videoSection.style.display = 'block';
            document.getElementById('videoCodecInfo').textContent =
                info.video.codec_long_name || info.video.codec_name || '-';
            document.getElementById('fileResolution').textContent =
                `${info.video.width} × ${info.video.height}`;
            document.getElementById('videoFps').textContent =
                info.video.fps ? `${info.video.fps} fps` : '-';
            document.getElementById('videoPixFmt').textContent =
                info.video.pix_fmt || '-';
        } else {
            videoSection.style.display = 'none';
        }

        // 音频轨道信息
        const audioSection = document.getElementById('audioMetaSection');
        if (info.audio) {
            audioSection.style.display = 'block';
            document.getElementById('audioCodecInfo').textContent =
                info.audio.codec_long_name || info.audio.codec_name || '-';
            document.getElementById('audioSampleRate').textContent =
                info.audio.sample_rate ? `${info.audio.sample_rate} Hz` : '-';
            document.getElementById('audioChannels').textContent =
                info.audio.channel_layout || `${info.audio.channels} 声道` || '-';
            document.getElementById('audioBitrateInfo').textContent =
                info.audio.bit_rate ? this.formatBitrate(info.audio.bit_rate) : '-';
        } else {
            audioSection.style.display = 'none';
        }

        // 预览
        const videoPreview = document.getElementById('videoPreview');
        const audioPreview = document.getElementById('audioPreview');

        videoPreview.hidden = true;
        audioPreview.hidden = true;

        if (info.video) {
            videoPreview.hidden = false;
            videoPreview.src = URL.createObjectURL(file);
        } else if (info.audio) {
            audioPreview.hidden = false;
            audioPreview.src = URL.createObjectURL(file);
        }
    }

    /**
     * 应用预设
     */
    applyPreset(presetId) {
        this.activePreset = presetId;

        // 更新按钮状态
        document.querySelectorAll('.preset-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.preset === presetId);
        });

        // 查找预设配置
        const preset = this.presets.find(p => p.id === presetId);
        if (!preset) return;

        const settings = preset.settings;

        // 应用设置
        if (settings.output_format) {
            document.getElementById('outputFormat').value = settings.output_format;
        }
        if (settings.video_codec) {
            document.getElementById('videoCodec').value = settings.video_codec;
        }
        if (settings.audio_codec) {
            document.getElementById('audioCodec').value = settings.audio_codec;
        }
        if (settings.video_bitrate) {
            document.getElementById('videoBitrate').value = settings.video_bitrate;
        }
        if (settings.audio_bitrate) {
            document.getElementById('audioBitrate').value = settings.audio_bitrate;
        }
        if (settings.resolution) {
            document.getElementById('resolution').value = settings.resolution;
        }
        if (settings.fps) {
            document.getElementById('fps').value = settings.fps;
        }

        document.getElementById('noVideo').checked = settings.no_video || false;
        document.getElementById('noAudio').checked = settings.no_audio || false;

        // 更新命令预览
        this.updateCommandPreview();
    }

    /**
     * 更新命令预览
     */
    async updateCommandPreview() {
        const previewEl = document.getElementById('commandPreview');

        if (!this.currentFilePath) {
            previewEl.innerHTML = '<code>请先选择输入文件...</code>';
            return;
        }

        const params = this.getConvertParams();
        params.output_file = this.getOutputFilePath();

        try {
            const data = await API.previewCommand(params);
            previewEl.innerHTML = `<code>${this.highlightCommand(data.command)}</code>`;
        } catch (error) {
            previewEl.innerHTML = `<code>命令生成失败: ${error.message}</code>`;
        }
    }

    /**
     * 高亮命令
     */
    highlightCommand(command) {
        return command
            .replace(/(-\w+)/g, '<span style="color: #89B4FA;">$1</span>')
            .replace(/(ffmpeg)/g, '<span style="color: #A6E3A1; font-weight: bold;">$1</span>');
    }

    /**
     * 获取转换参数
     */
    getConvertParams() {
        return {
            input_file: this.currentFilePath,
            output_format: document.getElementById('outputFormat').value,
            video_codec: document.getElementById('videoCodec').value || null,
            audio_codec: document.getElementById('audioCodec').value || null,
            video_bitrate: document.getElementById('videoBitrate').value || null,
            audio_bitrate: document.getElementById('audioBitrate').value || null,
            resolution: document.getElementById('resolution').value || null,
            fps: document.getElementById('fps').value ? parseFloat(document.getElementById('fps').value) : null,
            aspect_ratio: document.getElementById('aspectRatio')?.value || null,
            sample_rate: document.getElementById('sampleRate').value ? parseInt(document.getElementById('sampleRate').value) : null,
            channels: document.getElementById('audioChannels')?.value ? parseInt(document.getElementById('audioChannels').value) : null,
            start_time: document.getElementById('startTime').value || null,
            duration: document.getElementById('duration').value || null,
            no_video: document.getElementById('noVideo').checked,
            no_audio: document.getElementById('noAudio').checked,
            no_subtitle: document.getElementById('noSubtitle')?.checked || false,
        };
    }

    /**
     * 获取输出文件路径
     */
    getOutputFilePath() {
        if (!this.currentFile) return 'output.mp4';
        const baseName = this.currentFile.name.replace(/\.[^/.]+$/, '');
        const format = document.getElementById('outputFormat').value;
        return `${baseName}_output.${format}`;
    }

    /**
     * 开始转换
     */
    async startConvert() {
        if (!this.currentFilePath) {
            this.showToast('请先选择输入文件', 'warning');
            return;
        }

        const btn = document.getElementById('startConvertBtn');
        btn.disabled = true;
        btn.innerHTML = '<span class="btn-icon">⏳</span><span>处理中...</span>';

        try {
            const params = this.getConvertParams();
            const data = await API.startConvert(params);

            this.showToast(`任务已创建: ${data.task_id}`, 'success');

            // 切换到任务页面
            this.switchPage('tasks');
        } catch (error) {
            this.showToast(`转换失败: ${error.message}`, 'error');
        } finally {
            btn.disabled = false;
            btn.innerHTML = '<span class="btn-icon">▶️</span><span>开始转换</span>';
        }
    }

    /**
     * 加载任务列表
     */
    async loadTasks() {
        const listEl = document.getElementById('taskList');

        try {
            const data = await API.getTasks();

            if (data.tasks.length === 0) {
                listEl.innerHTML = `
                    <div class="empty-state">
                        <span class="empty-icon">📭</span>
                        <p>暂无任务</p>
                    </div>
                `;
                return;
            }

            listEl.innerHTML = data.tasks.map(task => this.renderTaskItem(task)).join('');

            // 绑定任务操作事件
            listEl.querySelectorAll('.task-action').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const action = e.target.dataset.action;
                    const taskId = e.target.closest('.task-item').dataset.taskId;
                    this.handleTaskAction(action, taskId);
                });
            });
        } catch (error) {
            listEl.innerHTML = `<div class="empty-state"><p>加载失败: ${error.message}</p></div>`;
        }
    }

    /**
     * 渲染任务项
     */
    renderTaskItem(task) {
        const statusText = {
            pending: '等待中',
            running: '处理中',
            completed: '已完成',
            failed: '失败',
            cancelled: '已取消',
        };

        const progressHtml = task.status === 'running' ? `
            <div class="task-progress">
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${task.progress}%"></div>
                </div>
                <div class="progress-text">${task.progress.toFixed(1)}%</div>
            </div>
        ` : '';

        const actionsHtml = this.getTaskActions(task);

        return `
            <div class="task-item" data-task-id="${task.id}">
                <div class="task-info">
                    <div class="task-name">${task.input_file} → ${task.output_file}</div>
                    <div class="task-status">
                        <span class="status-badge ${task.status}">${statusText[task.status]}</span>
                        ${task.message ? `<span style="margin-left: 8px; font-size: 12px; color: var(--text-muted);">${task.message}</span>` : ''}
                    </div>
                </div>
                ${progressHtml}
                <div class="task-actions">${actionsHtml}</div>
            </div>
        `;
    }

    /**
     * 获取任务操作按钮
     */
    getTaskActions(task) {
        const actions = [];

        if (task.status === 'completed') {
            actions.push(`<a href="${API.getDownloadUrl(task.id)}" class="btn btn-small btn-primary" download>下载</a>`);
        }

        if (task.status === 'running') {
            actions.push(`<button class="btn btn-small btn-secondary task-action" data-action="cancel">取消</button>`);
        }

        if (['completed', 'failed', 'cancelled'].includes(task.status)) {
            actions.push(`<button class="btn btn-small btn-secondary task-action" data-action="delete">删除</button>`);
        }

        return actions.join('');
    }

    /**
     * 处理任务操作
     */
    async handleTaskAction(action, taskId) {
        try {
            if (action === 'cancel') {
                await API.cancelTask(taskId);
                this.showToast('任务已取消', 'success');
            } else if (action === 'delete') {
                await API.deleteTask(taskId);
                this.showToast('任务已删除', 'success');
            }
            this.loadTasks();
        } catch (error) {
            this.showToast(`操作失败: ${error.message}`, 'error');
        }
    }

    /**
     * 清除已完成任务
     */
    async clearCompletedTasks() {
        try {
            const data = await API.clearCompletedTasks();
            this.showToast(data.message, 'success');
            this.loadTasks();
        } catch (error) {
            this.showToast(`清除失败: ${error.message}`, 'error');
        }
    }

    /**
     * 开始任务轮询
     */
    startTaskPolling() {
        this.stopTaskPolling();
        this.taskPollInterval = setInterval(() => {
            this.loadTasks();
        }, 2000);
    }

    /**
     * 停止任务轮询
     */
    stopTaskPolling() {
        if (this.taskPollInterval) {
            clearInterval(this.taskPollInterval);
            this.taskPollInterval = null;
        }
    }

    /**
     * 显示 Toast 消息
     */
    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `<span class="toast-message">${message}</span>`;
        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(100%)';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    /**
     * 格式化时长
     */
    formatDuration(seconds) {
        if (!seconds || seconds <= 0) return '-';
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);
        if (h > 0) {
            return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        }
        return `${m}:${s.toString().padStart(2, '0')}`;
    }

    /**
     * 格式化文件大小
     */
    formatFileSize(bytes) {
        if (!bytes) return '-';
        const units = ['B', 'KB', 'MB', 'GB'];
        let size = bytes;
        let unitIndex = 0;
        while (size >= 1024 && unitIndex < units.length - 1) {
            size /= 1024;
            unitIndex++;
        }
        return `${size.toFixed(2)} ${units[unitIndex]}`;
    }

    /**
     * 格式化比特率
     */
    formatBitrate(bits) {
        if (!bits) return '-';
        const kbps = bits / 1000;
        if (kbps >= 1000) {
            return `${(kbps / 1000).toFixed(2)} Mbps`;
        }
        return `${kbps.toFixed(0)} kbps`;
    }

    // ========== 视频裁剪功能 ==========

    /**
     * 开始视频裁剪
     */
    async startTrim() {
        if (!this.currentFilePath) {
            this.showToast('请先在"格式转换"页面上传视频文件', 'warning');
            return;
        }

        const startTime = document.getElementById('trimStartTime').value || '00:00:00';
        const endTime = document.getElementById('trimEndTime').value;
        const fastMode = document.getElementById('trimFastMode').checked;

        const params = {
            input_file: this.currentFilePath,
            output_format: this.currentFile.name.split('.').pop(),
            start_time: startTime,
        };

        // 计算持续时间
        if (endTime) {
            const startSec = this.timeToSeconds(startTime);
            const endSec = this.timeToSeconds(endTime);
            if (endSec > startSec) {
                params.duration = `${endSec - startSec}`;
            }
        }

        // 快速模式使用 copy
        if (fastMode) {
            params.video_codec = 'copy';
            params.audio_codec = 'copy';
        }

        try {
            const data = await API.startConvert(params);
            this.showToast(`裁剪任务已创建: ${data.task_id}`, 'success');
            this.switchPage('tasks');
        } catch (error) {
            this.showToast(`裁剪失败: ${error.message}`, 'error');
        }
    }

    /**
     * 时间转秒数
     */
    timeToSeconds(time) {
        if (!time) return 0;
        if (!isNaN(time)) return parseFloat(time);

        const parts = time.split(':').map(Number);
        if (parts.length === 3) {
            return parts[0] * 3600 + parts[1] * 60 + parts[2];
        } else if (parts.length === 2) {
            return parts[0] * 60 + parts[1];
        }
        return parseFloat(time) || 0;
    }

    // ========== 音频处理功能 ==========

    /**
     * 选择音频处理动作
     */
    selectAudioAction(action) {
        this.selectedAudioAction = action;

        // 更新卡片样式
        document.querySelectorAll('.action-card').forEach(card => {
            card.style.borderColor = card.dataset.action === action
                ? 'var(--primary)'
                : 'transparent';
        });

        // 显示设置区域
        document.getElementById('audioSettings').style.display = 'block';

        // 音量控制只在音量调节时显示
        document.getElementById('volumeControl').style.display =
            action === 'volume' ? 'block' : 'none';
    }

    /**
     * 开始音频处理
     */
    async startAudioProcess() {
        if (!this.currentFilePath) {
            this.showToast('请先在"格式转换"页面上传文件', 'warning');
            return;
        }

        const format = document.getElementById('audioOutputFormat').value;
        const bitrate = document.getElementById('audioOutputBitrate').value;

        const params = {
            input_file: this.currentFilePath,
            output_format: format,
            audio_bitrate: bitrate,
            no_video: true,
        };

        // 音量调节
        if (this.selectedAudioAction === 'volume') {
            const volume = document.getElementById('volumeSlider').value;
            params.audio_filters = [`volume=${volume / 100}`];
        }

        try {
            const data = await API.startConvert(params);
            this.showToast(`音频处理任务已创建: ${data.task_id}`, 'success');
            this.switchPage('tasks');
        } catch (error) {
            this.showToast(`处理失败: ${error.message}`, 'error');
        }
    }

    // ========== 滤镜效果功能 ==========

    /**
     * 获取当前选中的滤镜
     */
    getSelectedFilters() {
        const filters = [];

        // 复选框滤镜
        document.querySelectorAll('[data-filter]:checked').forEach(checkbox => {
            filters.push(checkbox.dataset.filter);
        });

        // EQ 滤镜（亮度、对比度、饱和度）
        const brightness = parseFloat(document.getElementById('brightnessSlider').value);
        const contrast = parseFloat(document.getElementById('contrastSlider').value);
        const saturation = parseFloat(document.getElementById('saturationSlider').value);

        if (brightness !== 0 || contrast !== 1 || saturation !== 1) {
            filters.push(`eq=brightness=${brightness}:contrast=${contrast}:saturation=${saturation}`);
        }

        return filters;
    }

    /**
     * 更新滤镜命令预览
     */
    updateFilterPreview() {
        const filters = this.getSelectedFilters();
        const previewEl = document.getElementById('filterCommandPreview');

        if (filters.length === 0) {
            previewEl.innerHTML = '<code>选择滤镜后显示命令预览...</code>';
            return;
        }

        const filterStr = filters.join(',');
        const command = `ffmpeg -i [输入] -vf "${filterStr}" [输出]`;
        previewEl.innerHTML = `<code>${this.highlightCommand(command)}</code>`;
    }

    /**
     * 应用滤镜
     */
    async applyFilters() {
        if (!this.currentFilePath) {
            this.showToast('请先在"格式转换"页面上传视频文件', 'warning');
            return;
        }

        const filters = this.getSelectedFilters();
        if (filters.length === 0) {
            this.showToast('请至少选择一个滤镜效果', 'warning');
            return;
        }

        const params = {
            input_file: this.currentFilePath,
            output_format: 'mp4',
            video_codec: 'libx264',
            video_filters: filters,
        };

        try {
            const data = await API.startConvert(params);
            this.showToast(`滤镜任务已创建: ${data.task_id}`, 'success');
            this.switchPage('tasks');
        } catch (error) {
            this.showToast(`应用滤镜失败: ${error.message}`, 'error');
        }
    }

    // ========== 高级模式功能 ==========

    /**
     * 更新高级模式命令预览
     */
    updateAdvancedPreview() {
        const inputFile = document.getElementById('advInputFile').value || '[输入文件]';
        const params = document.getElementById('customCommand').value || '[参数]';
        const outputFile = document.getElementById('advOutputFile').value || '[输出文件]';

        const command = `ffmpeg -i ${inputFile} ${params} ${outputFile}`;
        document.getElementById('advCommandPreview').innerHTML =
            `<code>${this.highlightCommand(command)}</code>`;
    }

    /**
     * 运行自定义命令
     */
    async runCustomCommand() {
        const inputFile = document.getElementById('advInputFile').value;
        const params = document.getElementById('customCommand').value;
        const outputFile = document.getElementById('advOutputFile').value;

        if (!inputFile || !outputFile) {
            this.showToast('请填写输入和输出文件路径', 'warning');
            return;
        }

        // 这里需要后端支持自定义命令执行
        // 目前简化处理：提示用户复制命令手动执行
        const command = `ffmpeg -i "${inputFile}" ${params} "${outputFile}"`;

        try {
            await navigator.clipboard.writeText(command);
            this.showToast('命令已复制到剪贴板，请在终端中执行', 'success');
        } catch (error) {
            this.showToast('复制失败，请手动复制命令', 'error');
        }
    }

    // ========== 预设管理功能 ==========

    /**
     * 加载预设管理页面
     */
    async loadPresetsPage() {
        const listEl = document.getElementById('presetList');
        if (!listEl) return;

        try {
            const data = await API.getPresets();

            listEl.innerHTML = data.presets.map(preset => `
                <div class="preset-item" style="padding: 16px; background: var(--bg-input); border-radius: var(--radius-md); display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <strong style="font-size: 14px;">${preset.name}</strong>
                        <p style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">${preset.description}</p>
                    </div>
                    <button class="btn btn-small btn-secondary" onclick="app.applyPresetFromPage('${preset.id}')">使用</button>
                </div>
            `).join('');
        } catch (error) {
            listEl.innerHTML = `<div class="empty-state"><p>加载失败: ${error.message}</p></div>`;
        }
    }

    /**
     * 从预设页面应用预设
     */
    applyPresetFromPage(presetId) {
        this.applyPreset(presetId);
        this.switchPage('convert');
        this.showToast('预设已应用，请选择文件开始转换', 'success');
    }

    // ========== 视频合并功能 ==========

    /**
     * 初始化合并文件列表
     */
    initMergeFiles() {
        this.mergeFiles = [];
    }

    /**
     * 添加合并文件
     */
    addMergeFiles(files) {
        if (!this.mergeFiles) this.mergeFiles = [];

        for (const file of files) {
            this.mergeFiles.push(file);
        }

        this.renderMergeFileList();
    }

    /**
     * 渲染合并文件列表
     */
    renderMergeFileList() {
        const listEl = document.getElementById('mergeFileList');

        if (this.mergeFiles.length === 0) {
            listEl.innerHTML = `
                <div class="empty-state" style="padding: 24px;">
                    <span class="empty-icon">📂</span>
                    <p>添加要合并的视频文件</p>
                </div>
            `;
            document.getElementById('startMergeBtn').disabled = true;
            return;
        }

        listEl.innerHTML = this.mergeFiles.map((file, index) => `
            <div class="merge-file-item" style="display: flex; align-items: center; gap: 12px; padding: 12px; background: var(--bg-input); border-radius: var(--radius-sm); margin-bottom: 8px;">
                <span style="color: var(--text-muted); min-width: 24px;">${index + 1}.</span>
                <span style="flex: 1; overflow: hidden; text-overflow: ellipsis;">${file.name}</span>
                <span style="color: var(--text-muted); font-size: 12px;">${this.formatFileSize(file.size)}</span>
                <button class="btn-icon" onclick="app.removeMergeFile(${index})" title="移除">❌</button>
            </div>
        `).join('');

        document.getElementById('startMergeBtn').disabled = this.mergeFiles.length < 2;
    }

    /**
     * 移除合并文件
     */
    removeMergeFile(index) {
        this.mergeFiles.splice(index, 1);
        this.renderMergeFileList();
    }

    /**
     * 清空合并文件
     */
    clearMergeFiles() {
        this.mergeFiles = [];
        this.renderMergeFileList();
    }

    /**
     * 开始合并
     */
    async startMerge() {
        if (!this.mergeFiles || this.mergeFiles.length < 2) {
            this.showToast('请至少添加两个视频文件', 'warning');
            return;
        }

        const outputFormat = document.getElementById('mergeOutputFormat').value;

        try {
            this.showToast('正在上传文件...', 'info');

            // 先上传所有文件
            const uploadedPaths = [];
            for (const file of this.mergeFiles) {
                const data = await this.uploadFileWithProgress(file);
                uploadedPaths.push(data.path);
            }

            // 调用合并 API
            const result = await API.startMerge(uploadedPaths, outputFormat);

            this.showToast(`合并任务已创建: ${result.task_id}`, 'success');
            this.clearMergeFiles();
            this.switchPage('tasks');
        } catch (error) {
            this.showToast(`合并失败: ${error.message}`, 'error');
        }
    }

    // ========== 字幕处理功能 ==========

    /**
     * 选择字幕处理动作
     */
    selectSubtitleAction(action) {
        this.selectedSubtitleAction = action;

        // 更新卡片样式
        document.querySelectorAll('.subtitle-action').forEach(card => {
            card.style.borderColor = card.dataset.action === action
                ? 'var(--primary)'
                : 'transparent';
        });

        // 显示设置区域
        document.getElementById('subtitleSettings').classList.remove('hidden');

        // 根据动作显示不同设置
        const fileGroup = document.getElementById('subtitleFileGroup');
        const formatGroup = document.getElementById('subtitleOutputFormat');

        if (action === 'embed') {
            fileGroup.style.display = 'block';
            formatGroup.style.display = 'none';
        } else if (action === 'extract') {
            fileGroup.style.display = 'none';
            formatGroup.style.display = 'block';
        } else if (action === 'convert') {
            fileGroup.style.display = 'block';
            formatGroup.style.display = 'block';
        }
    }

    /**
     * 处理字幕
     */
    async processSubtitle() {
        const action = this.selectedSubtitleAction;

        if (!action) {
            this.showToast('请先选择一个字幕处理操作', 'warning');
            return;
        }

        if (action === 'embed') {
            // 嵌入字幕
            if (!this.currentFilePath) {
                this.showToast('请先在"格式转换"页面上传视频文件', 'warning');
                return;
            }
            if (!this.subtitleFile) {
                this.showToast('请选择字幕文件', 'warning');
                return;
            }

            try {
                const result = await API.embedSubtitle(this.currentFilePath, this.subtitleFile);
                this.showToast(`字幕嵌入任务已创建: ${result.task_id}`, 'success');
                this.switchPage('tasks');
            } catch (error) {
                this.showToast(`字幕嵌入失败: ${error.message}`, 'error');
            }

        } else if (action === 'extract') {
            // 提取字幕
            if (!this.currentFilePath) {
                this.showToast('请先在"格式转换"页面上传视频文件', 'warning');
                return;
            }

            const format = document.getElementById('subtitleFormat').value;

            try {
                const result = await API.extractSubtitle(this.currentFilePath, format);
                this.showToast(`字幕提取任务已创建: ${result.task_id}`, 'success');
                this.switchPage('tasks');
            } catch (error) {
                this.showToast(`字幕提取失败: ${error.message}`, 'error');
            }

        } else if (action === 'convert') {
            this.showToast('字幕格式转换功能开发中...', 'info');
        }
    }

    // ========== 批量处理功能 ==========

    /**
     * 初始化批量文件列表
     */
    initBatchFiles() {
        this.batchFiles = [];
    }

    /**
     * 添加批量文件
     */
    addBatchFiles(files) {
        if (!this.batchFiles) this.batchFiles = [];

        for (const file of files) {
            this.batchFiles.push(file);
        }

        this.renderBatchFileList();
    }

    /**
     * 渲染批量文件列表
     */
    renderBatchFileList() {
        const listEl = document.getElementById('batchFileList');
        const btn = document.getElementById('startBatchBtn');

        if (this.batchFiles.length === 0) {
            listEl.innerHTML = `
                <div class="empty-state" style="padding: 24px;">
                    <span class="empty-icon">📂</span>
                    <p>添加要批量处理的文件</p>
                </div>
            `;
            btn.disabled = true;
            btn.querySelector('span:last-child').textContent = '开始批量处理 (0 个文件)';
            return;
        }

        listEl.innerHTML = this.batchFiles.map((file, index) => `
            <div class="batch-file-item" style="display: flex; align-items: center; gap: 12px; padding: 12px; background: var(--bg-input); border-radius: var(--radius-sm); margin-bottom: 8px;">
                <span style="flex: 1; overflow: hidden; text-overflow: ellipsis;">${file.name}</span>
                <span style="color: var(--text-muted); font-size: 12px;">${this.formatFileSize(file.size)}</span>
                <button class="btn-icon" onclick="app.removeBatchFile(${index})" title="移除">❌</button>
            </div>
        `).join('');

        btn.disabled = false;
        btn.querySelector('span:last-child').textContent = `开始批量处理 (${this.batchFiles.length} 个文件)`;
    }

    /**
     * 移除批量文件
     */
    removeBatchFile(index) {
        this.batchFiles.splice(index, 1);
        this.renderBatchFileList();
    }

    /**
     * 清空批量文件
     */
    clearBatchFiles() {
        this.batchFiles = [];
        this.renderBatchFileList();
    }

    /**
     * 开始批量处理
     */
    async startBatchProcess() {
        if (!this.batchFiles || this.batchFiles.length === 0) {
            this.showToast('请先添加要处理的文件', 'warning');
            return;
        }

        const format = document.getElementById('batchOutputFormat').value;
        const preset = document.getElementById('batchPreset').value;

        this.showToast(`开始批量处理 ${this.batchFiles.length} 个文件...`, 'info');

        // 逐个上传并创建任务
        for (const file of this.batchFiles) {
            try {
                // 先上传文件
                const uploadData = await this.uploadFileWithProgress(file);

                // 创建转换任务
                const params = {
                    input_file: uploadData.path,
                    output_format: format,
                };

                // 应用预设
                if (preset) {
                    const presetConfig = this.presets?.find(p => p.id === preset);
                    if (presetConfig) {
                        Object.assign(params, presetConfig.settings);
                    }
                }

                await API.startConvert(params);
            } catch (error) {
                this.showToast(`处理 ${file.name} 失败: ${error.message}`, 'error');
            }
        }

        this.showToast('批量任务已创建，请在任务队列查看进度', 'success');
        this.clearBatchFiles();
        this.switchPage('tasks');
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    window.app = new EasyFFmpeg();
});
