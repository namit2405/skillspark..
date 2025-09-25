// Enhanced Download Service with Media Support
// Handles downloading courses, lessons, videos, and images for offline viewing

class EnhancedDownloadService {
    constructor() {
        this.db = null;
        this.dbName = 'SkillSparkOffline';
        this.dbVersion = 2;
        this.initPromise = this.initIndexedDB();
        
        // Track download progress
        this.downloadProgress = new Map();
        
        console.log('Enhanced Download Service initialized');
    }

    // Authentication helper
    getAuthToken() {
        return localStorage.getItem('edubridge_token');
    }

    // Check if user is authenticated
    isAuthenticated() {
        return this.getAuthToken() !== null;
    }

    // Get headers with authentication
    getAuthHeaders() {
        const headers = {
            'Content-Type': 'application/json'
        };
        
        if (this.isAuthenticated()) {
            headers['Authorization'] = `Token ${this.getAuthToken()}`;
        }
        
        return headers;
    }

    async initIndexedDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.dbVersion);
            
            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                console.log('IndexedDB initialized for media storage');
                resolve();
            };
            
            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                
                // Create object stores if they don't exist
                if (!db.objectStoreNames.contains('courses')) {
                    db.createObjectStore('courses', { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains('lessons')) {
                    db.createObjectStore('lessons', { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains('media')) {
                    db.createObjectStore('media', { keyPath: 'url' });
                }
                if (!db.objectStoreNames.contains('downloads')) {
                    db.createObjectStore('downloads', { keyPath: 'id' });
                }
                
                console.log('IndexedDB upgraded with media storage');
            };
        });
    }

    // Download a complete course with all media
    async downloadCourse(courseId) {
        try {
            await this.initPromise;
            
            console.log(`Starting course download: ${courseId}`);
            this.showProgressModal('Downloading Course...', 'Fetching course data...');
            
            // Fetch course data
            const response = await fetch(`http://127.0.0.1:8000/api/courses/${courseId}/`, {
                headers: this.getAuthHeaders()
            });
            if (!response.ok) throw new Error('Failed to fetch course');
            
            const courseData = await response.json();
            
            this.updateProgressModal(10, 'Course data fetched. Downloading lessons...');
            
            // Download all lessons in the course
            const lessons = courseData.lessons || [];
            const totalLessons = lessons.length;
            
            for (let i = 0; i < lessons.length; i++) {
                const lesson = lessons[i];
                const progress = 10 + ((i / totalLessons) * 80);
                
                this.updateProgressModal(progress, `Downloading lesson ${i + 1} of ${totalLessons}: ${lesson.title}`);
                
                // Download lesson with media
                await this.downloadLessonWithMedia(lesson.id);
            }
            
            // Store course data
            await this.storeCourse(courseData);
            
            this.updateProgressModal(100, 'Course download completed!');
            
            setTimeout(() => {
                this.hideProgressModal();
                this.showAlert('Course downloaded successfully for offline viewing!', 'success');
            }, 1500);
            
            return courseData;
            
        } catch (error) {
            console.error('Course download error:', error);
            this.hideProgressModal();
            this.showAlert('Failed to download course. Please try again.', 'error');
            throw error;
        }
    }

    // Download a single lesson with all its media
    async downloadLesson(lessonId) {
        try {
            await this.initPromise;
            
            console.log(`Starting lesson download: ${lessonId}`);
            this.showProgressModal('Downloading Lesson...', 'Fetching lesson data...');
            
            await this.downloadLessonWithMedia(lessonId);
            
            this.updateProgressModal(100, 'Lesson download completed!');
            
            setTimeout(() => {
                this.hideProgressModal();
                this.showAlert('Lesson downloaded successfully for offline viewing!', 'success');
            }, 1500);
            
        } catch (error) {
            console.error('Lesson download error:', error);
            this.hideProgressModal();
            this.showAlert('Failed to download lesson. Please try again.', 'error');
            throw error;
        }
    }

    // Download lesson with all media files
    async downloadLessonWithMedia(lessonId) {
        // Fetch lesson data
        const response = await fetch(`http://127.0.0.1:8000/api/lessons/${lessonId}/`, {
            headers: this.getAuthHeaders()
        });
        if (!response.ok) throw new Error('Failed to fetch lesson');
        
        const lessonData = await response.json();
        
        this.updateProgressModal(20, `Processing lesson: ${lessonData.title}`);
        
        // Extract media URLs from lesson
        const mediaUrls = this.extractMediaUrls(lessonData);
        console.log(`Found ${mediaUrls.length} media files to download`);
        
        // Download all media files
        const totalMedia = mediaUrls.length;
        for (let i = 0; i < mediaUrls.length; i++) {
            const mediaUrl = mediaUrls[i];
            const progress = 20 + ((i / totalMedia) * 60);
            
            this.updateProgressModal(progress, `Downloading media ${i + 1} of ${totalMedia}...`);
            
            await this.downloadAndStoreMedia(mediaUrl);
        }
        
        this.updateProgressModal(80, 'Storing lesson data...');
        
        // Store lesson with downloaded media references
        await this.storeLesson({
            ...lessonData,
            downloadedAt: new Date().toISOString(),
            mediaDownloaded: true,
            downloadedMediaUrls: mediaUrls
        });
        
        return lessonData;
    }

    // Extract all media URLs from lesson data
    extractMediaUrls(lessonData) {
        const urls = [];
        
        // Extract video URLs
        for (let i = 1; i <= 3; i++) {
            const videoKey = `video${i}`;
            if (lessonData[videoKey]) {
                urls.push(lessonData[videoKey]);
            }
        }
        
        // Extract image URLs
        for (let i = 1; i <= 5; i++) {
            const imageKey = `image${i}`;
            if (lessonData[imageKey]) {
                urls.push(lessonData[imageKey]);
            }
        }
        
        return urls.filter(url => url && url.trim() !== '');
    }

    // Download and store a media file
    async downloadAndStoreMedia(url) {
        try {
            // Check if already downloaded
            const existing = await this.getStoredMedia(url);
            if (existing) {
                console.log(`Media already downloaded: ${url}`);
                return existing;
            }
            
            console.log(`Downloading media: ${url}`);
            
            const response = await fetch(url);
            if (!response.ok) throw new Error(`Failed to download: ${response.status}`);
            
            const blob = await response.blob();
            const mediaData = {
                url: url,
                blob: blob,
                type: blob.type,
                size: blob.size,
                downloadedAt: new Date().toISOString()
            };
            
            // Store in IndexedDB
            await this.storeMedia(mediaData);
            
            console.log(`Media stored successfully: ${url}`);
            return mediaData;
            
        } catch (error) {
            console.error(`Failed to download media ${url}:`, error);
            // Continue with other downloads even if one fails
            return null;
        }
    }

    // Store media in IndexedDB
    async storeMedia(mediaData) {
        const transaction = this.db.transaction(['media'], 'readwrite');
        const store = transaction.objectStore('media');
        
        return new Promise((resolve, reject) => {
            const request = store.put(mediaData);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    // Get stored media
    async getStoredMedia(url) {
        const transaction = this.db.transaction(['media'], 'readonly');
        const store = transaction.objectStore('media');
        
        return new Promise((resolve, reject) => {
            const request = store.get(url);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    // Store course data
    async storeCourse(courseData) {
        const transaction = this.db.transaction(['courses'], 'readwrite');
        const store = transaction.objectStore('courses');
        
        return new Promise((resolve, reject) => {
            const request = store.put({
                ...courseData,
                downloadedAt: new Date().toISOString()
            });
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    // Store lesson data
    async storeLesson(lessonData) {
        const transaction = this.db.transaction(['lessons'], 'readwrite');
        const store = transaction.objectStore('lessons');
        
        return new Promise((resolve, reject) => {
            const request = store.put(lessonData);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    // Get stored lesson
    async getStoredLesson(lessonId) {
        const transaction = this.db.transaction(['lessons'], 'readonly');
        const store = transaction.objectStore('lessons');
        
        return new Promise((resolve, reject) => {
            const request = store.get(parseInt(lessonId));
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    // Show offline lesson with downloaded media
    async showOfflineLesson(lessonId) {
        try {
            await this.initPromise;
            
            const lessonData = await this.getStoredLesson(lessonId);
            if (!lessonData) {
                this.showAlert('Offline lesson not found. Please download it first.', 'error');
                return;
            }
            
            console.log('Displaying offline lesson:', lessonData.title);
            
            // Create enhanced offline lesson viewer with media support
            await this.displayOfflineLessonWithMedia(lessonData);
            
        } catch (error) {
            console.error('Error showing offline lesson:', error);
            this.showAlert('Error loading offline lesson', 'error');
        }
    }

    // Display offline lesson with downloaded media
    async displayOfflineLessonWithMedia(lesson) {
        const modal = document.createElement('div');
        modal.className = 'lesson-modal-enhanced offline-mode';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.95);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 1000;
            overflow-y: auto;
        `;
        
        const modalContent = document.createElement('div');
        modalContent.style.cssText = `
            background: white;
            width: 95%;
            max-width: 1200px;
            height: 90%;
            border-radius: 15px;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        `;
        
        // Build lesson content with downloaded media
        const mediaContent = await this.buildOfflineMediaContent(lesson);
        
        modalContent.innerHTML = `
            <div class="lesson-header" style="padding: 20px; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white;">
                <div>
                    <h2 style="margin: 0; color: white;">${lesson.title}</h2>
                    <p style="margin: 5px 0 0 0; color: rgba(255,255,255,0.8); display: flex; align-items: center;">
                        <span style="background: rgba(255,255,255,0.2); padding: 2px 8px; border-radius: 12px; font-size: 12px; margin-right: 10px;">
                            📱 OFFLINE MODE
                        </span>
                        Downloaded: ${new Date(lesson.downloadedAt).toLocaleDateString()}
                    </p>
                </div>
                <button onclick="closeOfflineLessonPlayer()" style="background: rgba(255,255,255,0.2); border: none; color: white; font-size: 24px; cursor: pointer; padding: 8px 12px; border-radius: 8px; transition: background 0.2s;">×</button>
            </div>
            
            <div class="lesson-body" style="flex: 1; overflow-y: auto; padding: 0;">
                <div class="lesson-content-area" style="padding: 30px;">
                    
                    ${lesson.text_content ? `
                        <div class="lesson-text" style="margin-bottom: 30px;">
                            <h3 style="color: #333; margin-bottom: 15px; font-size: 24px;">📖 Lesson Content</h3>
                            <div style="line-height: 1.8; font-size: 16px; color: #444; background: #f8f9fa; padding: 25px; border-radius: 12px; border-left: 4px solid #667eea;">
                                ${lesson.text_content}
                            </div>
                        </div>
                    ` : ''}
                    
                    ${mediaContent}
                    
                </div>
            </div>
            
            <div class="lesson-footer" style="padding: 20px; border-top: 1px solid #eee; display: flex; justify-content: space-between; align-items: center; background: #f8f9fa;">
                <div class="lesson-info">
                    <span style="color: #28a745; font-weight: bold; display: flex; align-items: center;">
                        <span style="width: 8px; height: 8px; background: #28a745; border-radius: 50%; margin-right: 8px;"></span>
                        Content Available Offline
                    </span>
                </div>
                <div class="lesson-controls">
                    <button onclick="closeOfflineLessonPlayer()" style="padding: 12px 24px; background: #667eea; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: bold; transition: background 0.2s;">
                        Close Lesson
                    </button>
                </div>
            </div>
        `;
        
        modal.appendChild(modalContent);
        document.body.appendChild(modal);
        
        // Global close function
        window.closeOfflineLessonPlayer = () => {
            document.body.removeChild(modal);
            delete window.closeOfflineLessonPlayer;
        };
    }

    // Build offline media content with downloaded files
    async buildOfflineMediaContent(lesson) {
        let content = '';
        
        // Videos section
        const videos = [];
        for (let i = 1; i <= 3; i++) {
            const videoUrl = lesson[`video${i}`];
            if (videoUrl) {
                const mediaData = await this.getStoredMedia(videoUrl);
                if (mediaData) {
                    const blobUrl = URL.createObjectURL(mediaData.blob);
                    videos.push({ url: blobUrl, originalUrl: videoUrl });
                }
            }
        }
        
        if (videos.length > 0) {
            content += `
                <div class="lesson-videos" style="margin-bottom: 30px;">
                    <h3 style="color: #333; margin-bottom: 20px; font-size: 20px;">🎥 Video Content</h3>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px;">
            `;
            
            videos.forEach((video, index) => {
                content += `
                    <div style="background: #f8f9fa; padding: 15px; border-radius: 12px; border: 1px solid #e9ecef;">
                        <h4 style="margin: 0 0 10px 0; color: #495057;">Video ${index + 1}</h4>
                        <video controls style="width: 100%; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                            <source src="${video.url}" type="video/mp4">
                            Your browser does not support the video tag.
                        </video>
                        <p style="margin: 10px 0 0 0; font-size: 12px; color: #6c757d;">
                            ✅ Available offline
                        </p>
                    </div>
                `;
            });
            
            content += `
                    </div>
                </div>
            `;
        }
        
        // Images section
        const images = [];
        for (let i = 1; i <= 5; i++) {
            const imageUrl = lesson[`image${i}`];
            if (imageUrl) {
                const mediaData = await this.getStoredMedia(imageUrl);
                if (mediaData) {
                    const blobUrl = URL.createObjectURL(mediaData.blob);
                    images.push({ url: blobUrl, originalUrl: imageUrl });
                }
            }
        }
        
        if (images.length > 0) {
            content += `
                <div class="lesson-images" style="margin-bottom: 30px;">
                    <h3 style="color: #333; margin-bottom: 20px; font-size: 20px;">🖼️ Image Content</h3>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px;">
            `;
            
            images.forEach((image, index) => {
                content += `
                    <div style="background: #f8f9fa; padding: 15px; border-radius: 12px; border: 1px solid #e9ecef;">
                        <h4 style="margin: 0 0 10px 0; color: #495057;">Image ${index + 1}</h4>
                        <img src="${image.url}" alt="Lesson Image ${index + 1}" 
                             style="width: 100%; height: 200px; object-fit: cover; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); cursor: pointer;"
                             onclick="openImageFullscreen('${image.url}')">
                        <p style="margin: 10px 0 0 0; font-size: 12px; color: #6c757d;">
                            ✅ Available offline
                        </p>
                    </div>
                `;
            });
            
            content += `
                    </div>
                </div>
            `;
        }
        
        return content;
    }

    // Progress modal functions
    showProgressModal(title, message) {
        // Remove existing modal if any
        const existing = document.getElementById('download-progress-modal');
        if (existing) existing.remove();
        
        const modal = document.createElement('div');
        modal.id = 'download-progress-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.8);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 10000;
        `;
        
        modal.innerHTML = `
            <div style="background: white; padding: 40px; border-radius: 15px; text-align: center; min-width: 400px; box-shadow: 0 10px 30px rgba(0,0,0,0.3);">
                <h3 style="margin: 0 0 20px 0; color: #333;">${title}</h3>
                <div style="width: 100%; height: 8px; background: #f0f0f0; border-radius: 4px; margin: 20px 0; overflow: hidden;">
                    <div id="progress-bar" style="width: 0%; height: 100%; background: linear-gradient(90deg, #667eea, #764ba2); transition: width 0.3s ease;"></div>
                </div>
                <p id="progress-message" style="margin: 15px 0 0 0; color: #666; font-size: 14px;">${message}</p>
                <div style="margin-top: 20px;">
                    <div class="spinner" style="border: 3px solid #f3f3f3; border-top: 3px solid #667eea; border-radius: 50%; width: 30px; height: 30px; animation: spin 1s linear infinite; margin: 0 auto;"></div>
                </div>
            </div>
            <style>
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            </style>
        `;
        
        document.body.appendChild(modal);
    }

    updateProgressModal(percentage, message) {
        const progressBar = document.getElementById('progress-bar');
        const progressMessage = document.getElementById('progress-message');
        
        if (progressBar) progressBar.style.width = `${percentage}%`;
        if (progressMessage) progressMessage.textContent = message;
    }

    hideProgressModal() {
        const modal = document.getElementById('download-progress-modal');
        if (modal) modal.remove();
    }

    // Alert function
    showAlert(message, type = 'info') {
        const alertDiv = document.createElement('div');
        alertDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 8px;
            color: white;
            font-weight: bold;
            z-index: 10001;
            max-width: 400px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            ${type === 'success' ? 'background: #28a745;' : 
              type === 'error' ? 'background: #dc3545;' : 'background: #17a2b8;'}
        `;
        alertDiv.textContent = message;
        
        document.body.appendChild(alertDiv);
        
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.parentNode.removeChild(alertDiv);
            }
        }, 4000);
    }

    // Check if lesson is downloaded
    async isLessonDownloaded(lessonId) {
        try {
            await this.initPromise;
            const lesson = await this.getStoredLesson(lessonId);
            return !!lesson;
        } catch (error) {
            console.error('Error checking lesson download status:', error);
            return false;
        }
    }
}

// Initialize the enhanced download service
const enhancedDownloadService = new EnhancedDownloadService();

// Global functions for use in HTML
window.downloadCourse = (courseId) => enhancedDownloadService.downloadCourse(courseId);
window.downloadLesson = (lessonId) => enhancedDownloadService.downloadLesson(lessonId);
window.showOfflineLesson = (lessonId) => enhancedDownloadService.showOfflineLesson(lessonId);

// Fullscreen image viewer
window.openImageFullscreen = (imageUrl) => {
    const modal = document.createElement('div');
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.9);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 10002;
        cursor: pointer;
    `;
    
    modal.innerHTML = `
        <img src="${imageUrl}" style="max-width: 90%; max-height: 90%; border-radius: 8px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
        <div style="position: absolute; top: 20px; right: 20px; color: white; font-size: 30px; cursor: pointer;" onclick="closeImageFullscreen()">×</div>
    `;
    
    modal.onclick = () => closeImageFullscreen();
    document.body.appendChild(modal);
    
    window.closeImageFullscreen = () => {
        document.body.removeChild(modal);
        delete window.closeImageFullscreen;
    };
};

console.log('Enhanced Download Service with Media Support loaded successfully!');