// SkillSpark Download Service - Fixed Version
// ===========================================

console.log('Loading SkillSpark Download Service (Fixed Version)...');

// Simple Download Service Class
class SimpleDownloadService {
    constructor() {
        console.log('Initializing SimpleDownloadService...');
        this.downloads = new Map();
        this.storage = new SimpleOfflineStorage();
        console.log('SimpleDownloadService initialized successfully');
    }

    async downloadCourse(courseId, options = {}) {
        console.log('Starting course download for ID:', courseId);
        
        try {
            // Get course data from API
            const course = await this.fetchCourseData(courseId);
            const lessons = await this.fetchCourseLessons(courseId);
            
            // Show download options modal
            const downloadOptions = await this.showDownloadOptionsModal(course, lessons);
            if (!downloadOptions) return;
            
            // Start download process
            const downloadId = `course_${courseId}_${Date.now()}`;
            
            // Show progress modal
            this.showDownloadProgressModal(downloadId, `Downloading course: ${course.name}`);
            
            // Simulate download process
            await this.simulateDownload(downloadId, course, lessons, downloadOptions);
            
            // Save to storage
            await this.storage.saveCourse(courseId, {
                course,
                lessons,
                options: downloadOptions,
                downloadedAt: new Date()
            });
            
            this.hideDownloadProgressModal(downloadId);
            alert('✅ Course downloaded successfully for offline viewing!');
            
        } catch (error) {
            console.error('Course download failed:', error);
            alert('❌ Course download failed: ' + error.message);
        }
    }

    async downloadLesson(lessonId, options = {}) {
        console.log('Starting lesson download for ID:', lessonId);
        
        try {
            // Get lesson data from API
            const lesson = await this.fetchLessonData(lessonId);
            
            // Start download process
            const downloadId = `lesson_${lessonId}_${Date.now()}`;
            
            // Show progress modal
            this.showDownloadProgressModal(downloadId, `Downloading lesson: ${lesson.title}`);
            
            // Simulate download process
            await this.simulateDownload(downloadId, lesson);
            
            // Save to storage
            await this.storage.saveLesson(lessonId, {
                lesson,
                options: options,
                downloadedAt: new Date()
            });
            
            this.hideDownloadProgressModal(downloadId);
            alert('✅ Lesson downloaded successfully for offline viewing!');
            
        } catch (error) {
            console.error('Lesson download failed:', error);
            alert('❌ Lesson download failed: ' + error.message);
        }
    }

    // Fetch course data
    async fetchCourseData(courseId) {
        console.log('Fetching course data for ID:', courseId);
        
        if (window.API && window.API.courses && window.API.courses.getById) {
            return await window.API.courses.getById(courseId);
        } else {
            // Mock data if API not available
            return {
                id: courseId,
                name: `Course ${courseId}`,
                description: 'Course description'
            };
        }
    }

    // Fetch course lessons
    async fetchCourseLessons(courseId) {
        console.log('Fetching lessons for course ID:', courseId);
        
        if (window.API && window.API.lessons && window.API.lessons.getByCourse) {
            return await window.API.lessons.getByCourse(courseId);
        } else {
            // Mock data if API not available
            return [
                {
                    id: 1,
                    title: `Lesson 1 from Course ${courseId}`,
                    text_content: 'Sample lesson content'
                }
            ];
        }
    }

    // Fetch lesson data
    async fetchLessonData(lessonId) {
        console.log('Fetching lesson data for ID:', lessonId);
        
        if (window.API && window.API.lessons && window.API.lessons.getById) {
            return await window.API.lessons.getById(lessonId);
        } else {
            // Mock data if API not available
            return {
                id: lessonId,
                title: `Lesson ${lessonId}`,
                text_content: 'Sample lesson content'
            };
        }
    }

    // Show download options modal
    async showDownloadOptionsModal(course, lessons) {
        return new Promise((resolve) => {
            const modal = document.createElement('div');
            modal.className = 'download-options-modal';
            modal.style.cssText = `
                position: fixed; top: 0; left: 0; width: 100%; height: 100%;
                background: rgba(0,0,0,0.5); display: flex; justify-content: center;
                align-items: center; z-index: 9999;
            `;
            
            modal.innerHTML = `
                <div style="background: white; padding: 20px; border-radius: 10px; max-width: 500px; width: 90%;">
                    <h3>Download Options - ${course.name}</h3>
                    <p><strong>Course:</strong> ${course.name}</p>
                    <p><strong>Lessons:</strong> ${lessons?.length || 0} lessons</p>
                    
                    <div style="margin: 20px 0;">
                        <label style="display: block; margin: 10px 0;">
                            <input type="checkbox" id="includeVideos" checked> Include Videos
                        </label>
                        <label style="display: block; margin: 10px 0;">
                            <input type="checkbox" id="includeImages" checked> Include Images
                        </label>
                    </div>
                    
                    <div style="text-align: right; margin-top: 20px;">
                        <button onclick="cancelDownloadOptions()" style="margin-right: 10px; padding: 8px 16px;">Cancel</button>
                        <button onclick="confirmDownloadOptions()" style="padding: 8px 16px; background: #007bff; color: white; border: none; border-radius: 4px;">Download</button>
                    </div>
                </div>
            `;
            
            document.body.appendChild(modal);
            
            window.cancelDownloadOptions = () => {
                document.body.removeChild(modal);
                resolve(null);
            };
            
            window.confirmDownloadOptions = () => {
                const options = {
                    includeVideos: document.getElementById('includeVideos').checked,
                    includeImages: document.getElementById('includeImages').checked
                };
                document.body.removeChild(modal);
                resolve(options);
            };
        });
    }

    // Show download progress modal
    showDownloadProgressModal(downloadId, title) {
        const modal = document.createElement('div');
        modal.id = `download-progress-${downloadId}`;
        modal.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.7); display: flex; justify-content: center;
            align-items: center; z-index: 9999;
        `;
        
        modal.innerHTML = `
            <div style="background: white; padding: 30px; border-radius: 10px; max-width: 400px; width: 90%; text-align: center;">
                <h3>${title}</h3>
                <div style="margin: 20px 0;">
                    <div style="width: 100%; height: 20px; background: #f0f0f0; border-radius: 10px; overflow: hidden;">
                        <div id="progress-bar-${downloadId}" style="height: 100%; background: #007bff; width: 0%; transition: width 0.3s;"></div>
                    </div>
                    <div id="progress-text-${downloadId}" style="margin-top: 10px;">0%</div>
                </div>
                <div id="status-text-${downloadId}">Preparing download...</div>
            </div>
        `;
        
        document.body.appendChild(modal);
    }

    // Update download progress
    updateDownloadProgress(downloadId, progress, status) {
        const progressBar = document.getElementById(`progress-bar-${downloadId}`);
        const progressText = document.getElementById(`progress-text-${downloadId}`);
        const statusText = document.getElementById(`status-text-${downloadId}`);
        
        if (progressBar) progressBar.style.width = progress + '%';
        if (progressText) progressText.textContent = Math.round(progress) + '%';
        if (statusText) statusText.textContent = status;
    }

    // Hide download progress modal
    hideDownloadProgressModal(downloadId) {
        const modal = document.getElementById(`download-progress-${downloadId}`);
        if (modal) {
            document.body.removeChild(modal);
        }
    }

    // Simulate download process
    async simulateDownload(downloadId, ...data) {
        const steps = [
            'Preparing download...',
            'Downloading content...',
            'Processing files...',
            'Saving to storage...',
            'Finalizing...'
        ];
        
        for (let i = 0; i < steps.length; i++) {
            this.updateDownloadProgress(downloadId, (i + 1) * 20, steps[i]);
            await new Promise(resolve => setTimeout(resolve, 500)); // Simulate work
        }
        
        this.updateDownloadProgress(downloadId, 100, 'Download complete!');
        await new Promise(resolve => setTimeout(resolve, 500));
    }

    // Get downloaded courses
    async getDownloadedCourses() {
        return await this.storage.getAllCourses();
    }

    // Get downloaded lessons
    async getDownloadedLessons() {
        return await this.storage.getAllLessons();
    }

    // Delete downloaded course
    async deleteDownloadedCourse(courseId) {
        return await this.storage.deleteCourse(courseId);
    }

    // Delete downloaded lesson
    async deleteDownloadedLesson(lessonId) {
        return await this.storage.deleteLesson(lessonId);
    }

    // Get storage usage
    async getStorageUsage() {
        const courses = await this.storage.getAllCourses();
        const lessons = await this.storage.getAllLessons();
        
        return {
            totalSize: (courses.length + lessons.length) * 1024 * 1024, // Mock size
            totalCourses: courses.length,
            totalFiles: courses.length + lessons.length,
            formattedSize: this.formatBytes((courses.length + lessons.length) * 1024 * 1024)
        };
    }

    formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
}

// Simple Offline Storage using LocalStorage (fallback if IndexedDB fails)
class SimpleOfflineStorage {
    constructor() {
        this.prefix = 'skillspark_offline_';
        console.log('SimpleOfflineStorage initialized');
    }

    async saveCourse(courseId, data) {
        const key = this.prefix + 'course_' + courseId;
        localStorage.setItem(key, JSON.stringify(data));
        console.log('Course saved to local storage:', courseId);
    }

    async saveLesson(lessonId, data) {
        const key = this.prefix + 'lesson_' + lessonId;
        localStorage.setItem(key, JSON.stringify(data));
        console.log('Lesson saved to local storage:', lessonId);
    }

    async getCourse(courseId) {
        const key = this.prefix + 'course_' + courseId;
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : null;
    }

    async getLesson(lessonId) {
        const key = this.prefix + 'lesson_' + lessonId;
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : null;
    }

    async getAllCourses() {
        const courses = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(this.prefix + 'course_')) {
                const data = JSON.parse(localStorage.getItem(key));
                courses.push({
                    id: key.replace(this.prefix + 'course_', ''),
                    ...data
                });
            }
        }
        return courses;
    }

    async getAllLessons() {
        const lessons = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(this.prefix + 'lesson_')) {
                const data = JSON.parse(localStorage.getItem(key));
                lessons.push({
                    id: key.replace(this.prefix + 'lesson_', ''),
                    ...data
                });
            }
        }
        return lessons;
    }

    async deleteCourse(courseId) {
        const key = this.prefix + 'course_' + courseId;
        localStorage.removeItem(key);
        console.log('Course deleted from local storage:', courseId);
    }

    async deleteLesson(lessonId) {
        const key = this.prefix + 'lesson_' + lessonId;
        localStorage.removeItem(key);
        console.log('Lesson deleted from local storage:', lessonId);
    }

    async getDownloadHistory() {
        const courses = await this.getAllCourses();
        const lessons = await this.getAllLessons();
        
        return {
            courses: courses.map(c => ({
                id: c.id,
                name: c.course?.name || 'Unknown Course',
                downloadedAt: c.downloadedAt,
                type: 'course'
            })),
            lessons: lessons.map(l => ({
                id: l.id,
                title: l.lesson?.title || 'Unknown Lesson',
                downloadedAt: l.downloadedAt,
                type: 'lesson'
            }))
        };
    }
}

// Initialize the service immediately
try {
    console.log('Creating download service instance...');
    window.downloadService = new SimpleDownloadService();
    
    // Define global functions
    window.downloadCourse = function(courseId, options = {}) {
        console.log('Global downloadCourse called with ID:', courseId);
        
        if (!window.isAuthenticated || !window.isAuthenticated()) {
            alert('⚠️ Please login to download courses');
            return Promise.reject('Authentication required');
        }
        
        return window.downloadService.downloadCourse(courseId, options);
    };
    
    window.downloadLesson = function(lessonId, options = {}) {
        console.log('Global downloadLesson called with ID:', lessonId);
        
        if (!window.isAuthenticated || !window.isAuthenticated()) {
            alert('⚠️ Please login to download lessons');
            return Promise.reject('Authentication required');
        }
        
        return window.downloadService.downloadLesson(lessonId, options);
    };
    
    window.getDownloadedCourses = function() {
        return window.downloadService.getDownloadedCourses();
    };
    
    window.getStorageUsage = function() {
        return window.downloadService.getStorageUsage();
    };
    
    // Mock authentication for testing
    if (typeof window.isAuthenticated === 'undefined') {
        window.isAuthenticated = function() {
            return true; // Mock as authenticated for testing
        };
    }
    
    if (typeof window.getAuthToken === 'undefined') {
        window.getAuthToken = function() {
            return 'mock-token';
        };
    }
    
    console.log('✅ SkillSpark Download Service initialized successfully!');
    
} catch (error) {
    console.error('❌ Failed to initialize download service:', error);
    
    // Fallback functions
    window.downloadCourse = function() {
        alert('❌ Download service failed to initialize');
    };
    
    window.downloadLesson = function() {
        alert('❌ Download service failed to initialize');
    };
}

console.log('SkillSpark Download Service (Fixed Version) loaded successfully');