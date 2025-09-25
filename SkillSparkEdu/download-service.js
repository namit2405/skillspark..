// Download Service for SkillSpark Education Platform
// =================================================
// Handles downloading courses and lessons for offline use

class DownloadService {
    constructor() {
        this.downloadQueue = [];
        this.activeDownloads = new Map();
        this.offlineStorage = new OfflineStorage();
        this.maxConcurrentDownloads = 3;
        
        // Initialize service
        this.init();
    }

    init() {
        console.log('Download Service initialized');
        
        // Check for existing downloads on page load
        this.checkExistingDownloads();
    }

    // Main download functions
    // ======================

    async downloadCourse(courseId, options = {}) {
        try {
            if (!isAuthenticated()) {
                throw new Error('Please login to download courses');
            }

            // Check if course is already downloaded
            const existingDownload = await this.offlineStorage.getCourse(courseId);
            if (existingDownload && !options.forceRedownload) {
                showAlert('Course is already downloaded!', 'info');
                return existingDownload;
            }

            // Get course data
            const course = await API.courses.getById(courseId);
            const lessons = await API.lessons.getByCourse(courseId);

            if (!course || !lessons) {
                throw new Error('Failed to fetch course data');
            }

            // Show download options modal
            const downloadOptions = await this.showDownloadOptionsModal(course, lessons);
            if (!downloadOptions) return; // User cancelled

            // Start download process
            const downloadId = `course_${courseId}_${Date.now()}`;
            const downloadData = {
                id: downloadId,
                type: 'course',
                courseId: courseId,
                course: course,
                lessons: lessons,
                options: downloadOptions,
                status: 'downloading',
                progress: 0,
                totalSize: 0,
                downloadedSize: 0,
                startTime: new Date(),
                files: []
            };

            // Add to active downloads
            this.activeDownloads.set(downloadId, downloadData);
            
            // Show download progress modal
            this.showDownloadProgressModal(downloadId);

            // Start downloading
            await this.processDownload(downloadId);

            return downloadData;

        } catch (error) {
            console.error('Course download error:', error);
            showAlert(`Download failed: ${error.message}`, 'error');
            throw error;
        }
    }

    async downloadLesson(lessonId, options = {}) {
        try {
            if (!isAuthenticated()) {
                throw new Error('Please login to download lessons');
            }

            // Check if lesson is already downloaded
            const existingDownload = await this.offlineStorage.getLesson(lessonId);
            if (existingDownload && !options.forceRedownload) {
                showAlert('Lesson is already downloaded!', 'info');
                return existingDownload;
            }

            // Get lesson data
            const lesson = await API.lessons.getById(lessonId);
            
            if (!lesson) {
                throw new Error('Failed to fetch lesson data');
            }

            // Start download process
            const downloadId = `lesson_${lessonId}_${Date.now()}`;
            const downloadData = {
                id: downloadId,
                type: 'lesson',
                lessonId: lessonId,
                lesson: lesson,
                options: options,
                status: 'downloading',
                progress: 0,
                totalSize: 0,
                downloadedSize: 0,
                startTime: new Date(),
                files: []
            };

            // Add to active downloads
            this.activeDownloads.set(downloadId, downloadData);
            
            // Show download progress modal
            this.showDownloadProgressModal(downloadId);

            // Start downloading
            await this.processDownload(downloadId);

            return downloadData;

        } catch (error) {
            console.error('Lesson download error:', error);
            showAlert(`Download failed: ${error.message}`, 'error');
            throw error;
        }
    }

    // Download processing
    // ==================

    async processDownload(downloadId) {
        const downloadData = this.activeDownloads.get(downloadId);
        if (!downloadData) return;

        try {
            // Collect all files to download
            const filesToDownload = await this.collectFilesToDownload(downloadData);
            downloadData.totalFiles = filesToDownload.length;
            downloadData.totalSize = filesToDownload.reduce((sum, file) => sum + (file.size || 0), 0);

            // Download files
            const downloadedFiles = [];
            let completedFiles = 0;

            for (const file of filesToDownload) {
                try {
                    this.updateDownloadProgress(downloadId, {
                        status: `Downloading ${file.name}...`,
                        progress: Math.round((completedFiles / filesToDownload.length) * 100),
                        currentFile: file.name
                    });

                    const downloadedFile = await this.downloadFile(file);
                    downloadedFiles.push(downloadedFile);
                    completedFiles++;

                } catch (error) {
                    console.error(`Failed to download file ${file.name}:`, error);
                    // Continue with other files
                }
            }

            // Create offline package
            const offlinePackage = await this.createOfflinePackage(downloadData, downloadedFiles);

            // Save to offline storage
            await this.offlineStorage.saveCourse(downloadData.courseId || downloadData.lessonId, offlinePackage);

            // Update download status
            this.updateDownloadProgress(downloadId, {
                status: 'completed',
                progress: 100,
                completedAt: new Date()
            });

            // Show completion notification
            showAlert(`${downloadData.type === 'course' ? 'Course' : 'Lesson'} downloaded successfully!`, 'success');

            // Remove from active downloads after a delay
            setTimeout(() => {
                this.activeDownloads.delete(downloadId);
                this.hideDownloadProgressModal(downloadId);
            }, 3000);

        } catch (error) {
            console.error('Download processing error:', error);
            this.updateDownloadProgress(downloadId, {
                status: 'error',
                error: error.message
            });
            showAlert(`Download failed: ${error.message}`, 'error');
        }
    }

    async collectFilesToDownload(downloadData) {
        const files = [];

        if (downloadData.type === 'course') {
            // Course metadata
            files.push({
                name: 'course.json',
                type: 'metadata',
                content: JSON.stringify(downloadData.course, null, 2),
                size: JSON.stringify(downloadData.course).length
            });

            // Lessons metadata
            files.push({
                name: 'lessons.json',
                type: 'metadata',
                content: JSON.stringify(downloadData.lessons, null, 2),
                size: JSON.stringify(downloadData.lessons).length
            });

            // Individual lesson files
            for (const lesson of downloadData.lessons) {
                const lessonFiles = await this.collectLessonFiles(lesson, downloadData.options);
                files.push(...lessonFiles);
            }

        } else if (downloadData.type === 'lesson') {
            // Single lesson files
            const lessonFiles = await this.collectLessonFiles(downloadData.lesson, downloadData.options);
            files.push(...lessonFiles);
        }

        return files;
    }

    async collectLessonFiles(lesson, options = {}) {
        const files = [];

        // Lesson metadata
        files.push({
            name: `lesson_${lesson.id}.json`,
            type: 'metadata',
            content: JSON.stringify(lesson, null, 2),
            size: JSON.stringify(lesson).length
        });

        // Video files
        if (options.includeVideos !== false) {
            const videoFields = ['video1', 'video2', 'video3'];
            for (const field of videoFields) {
                if (lesson[field]) {
                    files.push({
                        name: `${lesson.id}_${field}.mp4`,
                        type: 'video',
                        url: lesson[field],
                        size: 0 // Will be determined during download
                    });
                }
            }
        }

        // Image files
        if (options.includeImages !== false) {
            const imageFields = ['image1', 'image2', 'image3', 'image4', 'image5'];
            for (const field of imageFields) {
                if (lesson[field]) {
                    files.push({
                        name: `${lesson.id}_${field}.jpg`,
                        type: 'image',
                        url: lesson[field],
                        size: 0 // Will be determined during download
                    });
                }
            }
        }

        return files;
    }

    async downloadFile(fileInfo) {
        if (fileInfo.type === 'metadata') {
            // For metadata, just return the content as blob
            return {
                ...fileInfo,
                blob: new Blob([fileInfo.content], { type: 'application/json' })
            };
        }

        // For external files (videos, images)
        try {
            const response = await fetch(fileInfo.url);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const blob = await response.blob();
            return {
                ...fileInfo,
                blob: blob,
                size: blob.size
            };

        } catch (error) {
            console.error(`Failed to download ${fileInfo.name}:`, error);
            throw error;
        }
    }

    async createOfflinePackage(downloadData, downloadedFiles) {
        const package = {
            id: downloadData.id,
            type: downloadData.type,
            courseId: downloadData.courseId || downloadData.lessonId,
            metadata: downloadData.type === 'course' ? downloadData.course : downloadData.lesson,
            lessons: downloadData.lessons || [downloadData.lesson],
            files: downloadedFiles,
            downloadedAt: new Date(),
            options: downloadData.options,
            totalSize: downloadedFiles.reduce((sum, file) => sum + (file.size || 0), 0)
        };

        return package;
    }

    // UI Functions
    // ============

    async showDownloadOptionsModal(course, lessons) {
        return new Promise((resolve) => {
            const modal = document.createElement('div');
            modal.className = 'download-options-modal';
            modal.innerHTML = `
                <div class="modal-backdrop"></div>
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Download Options - ${course.name}</h3>
                        <button class="close-btn" onclick="closeDownloadOptionsModal()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="course-info">
                            <p><strong>Course:</strong> ${course.name}</p>
                            <p><strong>Lessons:</strong> ${lessons.length} lessons</p>
                            <p><strong>Estimated Size:</strong> ~${this.estimateDownloadSize(lessons)} MB</p>
                        </div>
                        
                        <div class="download-options">
                            <h4>Content Options:</h4>
                            <label class="option">
                                <input type="checkbox" id="includeVideos" checked>
                                <span>Include Videos (Recommended)</span>
                            </label>
                            <label class="option">
                                <input type="checkbox" id="includeImages" checked>
                                <span>Include Images</span>
                            </label>
                            <label class="option">
                                <input type="checkbox" id="includeText" checked disabled>
                                <span>Include Text Content (Always included)</span>
                            </label>
                        </div>

                        <div class="quality-options">
                            <h4>Video Quality:</h4>
                            <label class="option">
                                <input type="radio" name="videoQuality" value="high" checked>
                                <span>High Quality (Larger file size)</span>
                            </label>
                            <label class="option">
                                <input type="radio" name="videoQuality" value="medium">
                                <span>Medium Quality (Recommended)</span>
                            </label>
                            <label class="option">
                                <input type="radio" name="videoQuality" value="low">
                                <span>Low Quality (Smaller file size)</span>
                            </label>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-outline" onclick="closeDownloadOptionsModal()">Cancel</button>
                        <button class="btn btn-primary" onclick="confirmDownloadOptions()">Start Download</button>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);

            // Global functions for modal
            window.closeDownloadOptionsModal = () => {
                document.body.removeChild(modal);
                resolve(null);
            };

            window.confirmDownloadOptions = () => {
                const options = {
                    includeVideos: document.getElementById('includeVideos').checked,
                    includeImages: document.getElementById('includeImages').checked,
                    includeText: true,
                    videoQuality: document.querySelector('input[name="videoQuality"]:checked').value
                };
                
                document.body.removeChild(modal);
                resolve(options);
            };
        });
    }

    showDownloadProgressModal(downloadId) {
        const modal = document.createElement('div');
        modal.className = 'download-progress-modal';
        modal.id = `download-progress-${downloadId}`;
        modal.innerHTML = `
            <div class="modal-backdrop"></div>
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Downloading...</h3>
                    <button class="close-btn" onclick="cancelDownload('${downloadId}')">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="progress-info">
                        <div class="progress-status">Preparing download...</div>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: 0%"></div>
                        </div>
                        <div class="progress-text">0%</div>
                    </div>
                    <div class="download-details">
                        <div class="current-file">Initializing...</div>
                        <div class="download-speed">-</div>
                        <div class="time-remaining">-</div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="cancelDownload('${downloadId}')">Cancel</button>
                    <button class="btn btn-primary" onclick="minimizeDownload('${downloadId}')">Minimize</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Global function for canceling download
        window.cancelDownload = (id) => {
            this.cancelDownload(id);
        };

        window.minimizeDownload = (id) => {
            const modal = document.getElementById(`download-progress-${id}`);
            if (modal) {
                modal.style.display = 'none';
            }
        };
    }

    updateDownloadProgress(downloadId, progressData) {
        const modal = document.getElementById(`download-progress-${downloadId}`);
        if (!modal) return;

        const downloadData = this.activeDownloads.get(downloadId);
        if (!downloadData) return;

        // Update download data
        Object.assign(downloadData, progressData);

        // Update UI elements
        const statusElement = modal.querySelector('.progress-status');
        const progressBar = modal.querySelector('.progress-fill');
        const progressText = modal.querySelector('.progress-text');
        const currentFileElement = modal.querySelector('.current-file');

        if (statusElement) statusElement.textContent = progressData.status || downloadData.status;
        if (progressBar) progressBar.style.width = `${progressData.progress || downloadData.progress}%`;
        if (progressText) progressText.textContent = `${Math.round(progressData.progress || downloadData.progress)}%`;
        if (currentFileElement && progressData.currentFile) {
            currentFileElement.textContent = `Current: ${progressData.currentFile}`;
        }

        // Update modal header based on status
        const headerElement = modal.querySelector('.modal-header h3');
        if (headerElement) {
            switch (downloadData.status) {
                case 'completed':
                    headerElement.textContent = 'Download Complete!';
                    headerElement.style.color = '#28a745';
                    break;
                case 'error':
                    headerElement.textContent = 'Download Failed';
                    headerElement.style.color = '#dc3545';
                    break;
                default:
                    headerElement.textContent = 'Downloading...';
            }
        }
    }

    hideDownloadProgressModal(downloadId) {
        const modal = document.getElementById(`download-progress-${downloadId}`);
        if (modal) {
            document.body.removeChild(modal);
        }
    }

    // Utility functions
    // ================

    estimateDownloadSize(lessons) {
        // Rough estimation: 10MB per lesson (assuming videos)
        return lessons.length * 10;
    }

    cancelDownload(downloadId) {
        const downloadData = this.activeDownloads.get(downloadId);
        if (downloadData) {
            downloadData.status = 'cancelled';
            this.activeDownloads.delete(downloadId);
            this.hideDownloadProgressModal(downloadId);
            showAlert('Download cancelled', 'info');
        }
    }

    async checkExistingDownloads() {
        // Check localStorage for any interrupted downloads
        const savedDownloads = await this.offlineStorage.getDownloadHistory();
        // You could resume interrupted downloads here
        console.log('Existing downloads:', savedDownloads);
    }

    // Public API
    // ==========

    async getDownloadedCourses() {
        return await this.offlineStorage.getAllCourses();
    }

    async getDownloadedLessons() {
        return await this.offlineStorage.getAllLessons();
    }

    async deleteDownloadedCourse(courseId) {
        return await this.offlineStorage.deleteCourse(courseId);
    }

    async deleteDownloadedLesson(lessonId) {
        return await this.offlineStorage.deleteLesson(lessonId);
    }

    async getStorageUsage() {
        return await this.offlineStorage.getStorageUsage();
    }
}

// Offline Storage Management
// =========================

class OfflineStorage {
    constructor() {
        this.dbName = 'SkillSparkOffline';
        this.dbVersion = 1;
        this.db = null;
        this.initPromise = null;
        
        // Don't initialize immediately, wait for first use
        console.log('OfflineStorage constructor completed');
    }

    async initDB() {
        if (this.db) {
            return this.db;
        }
        
        if (this.initPromise) {
            return this.initPromise;
        }
        
        this.initPromise = new Promise((resolve, reject) => {
            if (!indexedDB) {
                reject(new Error('IndexedDB is not supported in this browser'));
                return;
            }
            
            const request = indexedDB.open(this.dbName, this.dbVersion);
            
            request.onerror = () => {
                console.error('IndexedDB error:', request.error);
                reject(request.error);
            };
            request.onsuccess = () => {
                this.db = request.result;
                console.log('IndexedDB initialized successfully');
                resolve(this.db);
            };
            
            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                
                // Courses object store
                if (!db.objectStoreNames.contains('courses')) {
                    const coursesStore = db.createObjectStore('courses', { keyPath: 'id' });
                    coursesStore.createIndex('downloadedAt', 'downloadedAt');
                }
                
                // Lessons object store
                if (!db.objectStoreNames.contains('lessons')) {
                    const lessonsStore = db.createObjectStore('lessons', { keyPath: 'id' });
                    lessonsStore.createIndex('courseId', 'courseId');
                    lessonsStore.createIndex('downloadedAt', 'downloadedAt');
                }
                
                // Files object store (for actual file data)
                if (!db.objectStoreNames.contains('files')) {
                    const filesStore = db.createObjectStore('files', { keyPath: 'id' });
                    filesStore.createIndex('type', 'type');
                    filesStore.createIndex('courseId', 'courseId');
                }
            };
        });
        
        return this.initPromise;
    }

    async saveCourse(courseId, packageData) {
        if (!this.db) await this.initDB();
        
        const transaction = this.db.transaction(['courses', 'files'], 'readwrite');
        const coursesStore = transaction.objectStore('courses');
        const filesStore = transaction.objectStore('files');
        
        // Save course data
        await coursesStore.put({
            id: courseId,
            ...packageData,
            downloadedAt: new Date()
        });
        
        // Save files separately
        for (const file of packageData.files) {
            await filesStore.put({
                id: `${courseId}_${file.name}`,
                courseId: courseId,
                fileName: file.name,
                type: file.type,
                blob: file.blob,
                size: file.size
            });
        }
        
        return packageData;
    }

    async getCourse(courseId) {
        if (!this.db) await this.initDB();
        
        const transaction = this.db.transaction(['courses'], 'readonly');
        const store = transaction.objectStore('courses');
        
        return new Promise((resolve, reject) => {
            const request = store.get(courseId);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getAllCourses() {
        if (!this.db) await this.initDB();
        
        const transaction = this.db.transaction(['courses'], 'readonly');
        const store = transaction.objectStore('courses');
        
        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async deleteCourse(courseId) {
        if (!this.db) await this.initDB();
        
        const transaction = this.db.transaction(['courses', 'files'], 'readwrite');
        const coursesStore = transaction.objectStore('courses');
        const filesStore = transaction.objectStore('files');
        
        // Delete course record
        await coursesStore.delete(courseId);
        
        // Delete associated files
        const filesIndex = filesStore.index('courseId');
        const filesRequest = filesIndex.getAll(courseId);
        
        filesRequest.onsuccess = () => {
            const files = filesRequest.result;
            files.forEach(file => {
                filesStore.delete(file.id);
            });
        };
        
        return true;
    }

    async saveLesson(lessonId, lessonData) {
        if (!this.db) await this.initDB();
        
        const transaction = this.db.transaction(['lessons'], 'readwrite');
        const store = transaction.objectStore('lessons');
        
        return new Promise((resolve, reject) => {
            const request = store.put({
                id: lessonId,
                ...lessonData,
                downloadedAt: new Date()
            });
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getLesson(lessonId) {
        if (!this.db) await this.initDB();
        
        const transaction = this.db.transaction(['lessons'], 'readonly');
        const store = transaction.objectStore('lessons');
        
        return new Promise((resolve, reject) => {
            const request = store.get(lessonId);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getAllLessons() {
        if (!this.db) await this.initDB();
        
        const transaction = this.db.transaction(['lessons'], 'readonly');
        const store = transaction.objectStore('lessons');
        
        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async deleteLesson(lessonId) {
        if (!this.db) await this.initDB();
        
        const transaction = this.db.transaction(['lessons'], 'readwrite');
        const store = transaction.objectStore('lessons');
        
        return new Promise((resolve, reject) => {
            const request = store.delete(lessonId);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getStorageUsage() {
        if (!this.db) await this.initDB();
        
        const [courses, files] = await Promise.all([
            this.getAllCourses(),
            this.getAllFiles()
        ]);
        
        const totalSize = files.reduce((sum, file) => sum + (file.size || 0), 0);
        const totalCourses = courses.length;
        
        return {
            totalSize,
            totalCourses,
            totalFiles: files.length,
            formattedSize: this.formatFileSize(totalSize)
        };
    }

    async getAllFiles() {
        if (!this.db) await this.initDB();
        
        const transaction = this.db.transaction(['files'], 'readonly');
        const store = transaction.objectStore('files');
        
        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    async getDownloadHistory() {
        const courses = await this.getAllCourses();
        const lessons = await this.getAllLessons();
        
        return {
            courses: courses.map(course => ({
                id: course.id,
                name: course.metadata?.name || 'Unknown Course',
                downloadedAt: course.downloadedAt,
                type: 'course'
            })),
            lessons: lessons.map(lesson => ({
                id: lesson.id,
                title: lesson.metadata?.title || 'Unknown Lesson',
                downloadedAt: lesson.downloadedAt,
                type: 'lesson'
            }))
        };
    }
}

// Simple initialization - execute immediately
if (typeof window !== 'undefined') {
    try {
        // Initialize the service immediately
        console.log('Initializing download service...');
        window.downloadService = new DownloadService();
        console.log('Download service created successfully');
        
        // Define global functions immediately
        window.downloadCourse = function(courseId, options = {}) {
            console.log('downloadCourse called with ID:', courseId);
            if (!window.downloadService) {
                alert('❌ Download service not available. Please refresh the page.');
                return Promise.reject('Download service not available');
            }
            if (!window.isAuthenticated || !window.isAuthenticated()) {
                alert('⚠️ Please login to download courses');
                return Promise.reject('Authentication required');
            }
            return window.downloadService.downloadCourse(courseId, options);
        };
        
        window.downloadLesson = function(lessonId, options = {}) {
            console.log('downloadLesson called with ID:', lessonId);
            if (!window.downloadService) {
                alert('❌ Download service not available. Please refresh the page.');
                return Promise.reject('Download service not available');
            }
            if (!window.isAuthenticated || !window.isAuthenticated()) {
                alert('⚠️ Please login to download lessons');
                return Promise.reject('Authentication required');
            }
            return window.downloadService.downloadLesson(lessonId, options);
        };
        
        window.getDownloadedCourses = function() {
            if (!window.downloadService) {
                return Promise.resolve([]);
            }
            return window.downloadService.getDownloadedCourses();
        };
        
        window.getStorageUsage = function() {
            if (!window.downloadService) {
                return Promise.resolve({ totalSize: 0, totalCourses: 0, totalFiles: 0, formattedSize: '0 Bytes' });
            }
            return window.downloadService.getStorageUsage();
        };
        
        console.log('✅ Download Service and global functions initialized successfully');
        
    } catch (error) {
        console.error('❌ Failed to initialize download service:', error);
        
        // Fallback functions
        window.downloadCourse = function() {
            alert('❌ Download service failed to initialize. Error: ' + error.message);
        };
        
        window.downloadLesson = function() {
            alert('❌ Download service failed to initialize. Error: ' + error.message);
        };
    }
}

console.log('Download Service loaded');