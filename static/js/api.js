/**
 * EasyFFmpeg - API 接口封装
 */

const API = {
    baseURL: '/api',

    /**
     * 发送请求
     */
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            headers: {
                'Accept': 'application/json',
                ...options.headers,
            },
            ...options,
        };

        try {
            const response = await fetch(url, config);

            if (!response.ok) {
                const error = await response.json().catch(() => ({ detail: response.statusText }));
                throw new Error(error.detail || '请求失败');
            }

            return await response.json();
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    },

    /**
     * GET 请求
     */
    async get(endpoint) {
        return this.request(endpoint, { method: 'GET' });
    },

    /**
     * POST 请求 (JSON)
     */
    async post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
    },

    /**
     * POST 请求 (FormData)
     */
    async postForm(endpoint, formData) {
        return this.request(endpoint, {
            method: 'POST',
            body: formData,
        });
    },

    /**
     * DELETE 请求
     */
    async delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    },

    // ========== 信息接口 ==========

    /**
     * 获取 FFmpeg 信息
     */
    async getFFmpegInfo() {
        return this.get('/info/ffmpeg');
    },

    /**
     * 获取支持的格式
     */
    async getFormats() {
        return this.get('/info/formats');
    },

    /**
     * 获取支持的编解码器
     */
    async getCodecs() {
        return this.get('/info/codecs');
    },

    /**
     * 获取分辨率预设
     */
    async getResolutions() {
        return this.get('/info/resolutions');
    },

    /**
     * 上传文件并获取媒体信息
     */
    async uploadAndAnalyze(file) {
        const formData = new FormData();
        formData.append('file', file);
        return this.postForm('/info/media', formData);
    },

    // ========== 转换接口 ==========

    /**
     * 上传文件
     */
    async uploadFile(file) {
        const formData = new FormData();
        formData.append('file', file);
        return this.postForm('/convert/upload', formData);
    },

    /**
     * 预览命令
     */
    async previewCommand(params) {
        return this.post('/convert/preview', params);
    },

    /**
     * 开始转换
     */
    async startConvert(params) {
        const formData = new FormData();
        Object.entries(params).forEach(([key, value]) => {
            if (value !== null && value !== undefined && value !== '') {
                formData.append(key, value);
            }
        });
        return this.postForm('/convert/start', formData);
    },

    /**
     * 获取预设列表
     */
    async getPresets() {
        return this.get('/convert/presets');
    },

    // ========== 任务接口 ==========

    /**
     * 获取任务列表
     */
    async getTasks() {
        return this.get('/tasks');
    },

    /**
     * 获取任务状态
     */
    async getTask(taskId) {
        return this.get(`/tasks/${taskId}`);
    },

    /**
     * 取消任务
     */
    async cancelTask(taskId) {
        return this.post(`/tasks/${taskId}/cancel`);
    },

    /**
     * 删除任务
     */
    async deleteTask(taskId) {
        return this.delete(`/tasks/${taskId}`);
    },

    /**
     * 清除已完成任务
     */
    async clearCompletedTasks() {
        return this.post('/tasks/clear');
    },

    /**
     * 下载输出文件
     */
    getDownloadUrl(taskId) {
        return `${this.baseURL}/tasks/${taskId}/download`;
    },

    // ========== 文件接口 ==========

    /**
     * 获取上传文件列表
     */
    async getUploadedFiles() {
        return this.get('/files/uploads');
    },

    /**
     * 获取输出文件列表
     */
    async getOutputFiles() {
        return this.get('/files/outputs');
    },

    /**
     * 删除文件
     */
    async deleteFile(type, filename) {
        return this.delete(`/files/${type}/${filename}`);
    },

    // ========== 健康检查 ==========

    /**
     * 健康检查
     */
    async healthCheck() {
        return this.get('/health');
    },

    // ========== 合并接口 ==========

    /**
     * 上传合并文件
     */
    async uploadMergeFiles(files) {
        const formData = new FormData();
        for (const file of files) {
            formData.append('files', file);
        }
        return this.postForm('/convert/merge/upload', formData);
    },

    /**
     * 开始合并
     */
    async startMerge(filePaths, outputFormat = 'mp4') {
        const formData = new FormData();
        formData.append('files', JSON.stringify(filePaths));
        formData.append('output_format', outputFormat);
        return this.postForm('/convert/merge/start', formData);
    },

    // ========== 字幕接口 ==========

    /**
     * 嵌入字幕
     */
    async embedSubtitle(videoFile, subtitleFile) {
        const formData = new FormData();
        formData.append('video_file', videoFile);
        formData.append('subtitle_file', subtitleFile);
        return this.postForm('/convert/subtitle/embed', formData);
    },

    /**
     * 提取字幕
     */
    async extractSubtitle(videoFile, outputFormat = 'srt') {
        const formData = new FormData();
        formData.append('video_file', videoFile);
        formData.append('output_format', outputFormat);
        return this.postForm('/convert/subtitle/extract', formData);
    },
};

// 导出
window.API = API;
