// Real File Download Service for SkillSpark
// Creates actual downloadable files for offline student access
// ========================================================

console.log('Loading Real File Download Service...');

class RealFileDownloadService {
    constructor() {
        console.log('Initializing Real File Download Service...');
        this.downloads = new Map();
        console.log('Real File Download Service initialized successfully');
    }

    // Download lesson as actual file
    async downloadLesson(lessonId, options = {}) {
        console.log('Starting real file download for lesson ID:', lessonId);
        
        try {
            // Show progress modal
            const downloadId = `lesson_${lessonId}_${Date.now()}`;
            this.showDownloadProgressModal(downloadId, `Preparing lesson download...`);
            
            // Get lesson data
            const lesson = await this.fetchLessonData(lessonId);
            
            // Update progress
            this.updateDownloadProgress(downloadId, 25, 'Creating offline lesson package...');
            
            this.updateDownloadProgress(downloadId, 50, 'Generating HTML file...');
            
            // Create downloadable HTML file
            const htmlContent = this.createOfflineLessonHTML(lesson);
            
            this.updateDownloadProgress(downloadId, 75, 'Preparing download...');
            
            // Create and download the file
            await this.downloadFile(`lesson_${lessonId}_${this.sanitizeFileName(lesson.title)}.html`, htmlContent, 'text/html');
            
            this.updateDownloadProgress(downloadId, 100, 'Download complete!');
            
            setTimeout(() => {
                this.hideDownloadProgressModal(downloadId);
                alert('✅ Lesson downloaded successfully! Check your Downloads folder.');
            }, 1000);
            
        } catch (error) {
            console.error('Real file download failed:', error);
            alert('❌ Download failed: ' + error.message);
        }
    }

    // Download entire course as ZIP file
    async downloadCourse(courseId, options = {}) {
        console.log('Starting real file download for course ID:', courseId);
        
        try {
            // Get course data
            const course = await this.fetchCourseData(courseId);
            const lessons = await this.fetchCourseLessons(courseId);
            
            // Show download options modal
            const downloadOptions = await this.showDownloadOptionsModal(course, lessons);
            if (!downloadOptions) return;
            
            // Show progress modal
            const downloadId = `course_${courseId}_${Date.now()}`;
            this.showDownloadProgressModal(downloadId, `Creating course package: ${course.name}`);
            
            // Create complete course package
            await this.createCourseZipPackage(course, lessons, downloadId, downloadOptions);
            
        } catch (error) {
            console.error('Course download failed:', error);
            alert('❌ Course download failed: ' + error.message);
        }
    }

    // Create offline HTML for a single lesson
    createOfflineLessonHTML(lesson) {
        const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${lesson.title} - SkillSpark Offline</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            background-color: #f5f7fa;
            margin: 0;
            padding: 20px;
        }
        .container {
            max-width: 800px;
            margin: 0 auto;
            background: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 20px;
            border-radius: 10px;
            margin-bottom: 30px;
            text-align: center;
        }
        .lesson-title {
            margin: 0;
            font-size: 24px;
        }
        .lesson-meta {
            margin-top: 10px;
            opacity: 0.9;
        }
        .lesson-content {
            font-size: 16px;
            line-height: 1.8;
        }
        .offline-badge {
            background: #28a745;
            color: white;
            padding: 5px 10px;
            border-radius: 15px;
            font-size: 12px;
            display: inline-block;
            margin-bottom: 20px;
        }
        .media-section {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
        }
        .note {
            background: #fff3cd;
            color: #856404;
            padding: 15px;
            border-radius: 5px;
            border-left: 4px solid #ffc107;
            margin: 20px 0;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #eee;
            color: #666;
        }
        .video-placeholder {
            background: #e9ecef;
            padding: 40px;
            text-align: center;
            border-radius: 8px;
            color: #6c757d;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="offline-badge">📱 Offline Content</div>
            <h1 class="lesson-title">${lesson.title}</h1>
            <div class="lesson-meta">
                Lesson ID: ${lesson.id} | Downloaded: ${new Date().toLocaleDateString()}
            </div>
        </div>
        
        <div class="lesson-content">
            ${lesson.text_content ? `
                <div class="content-section">
                    <h2>📖 Lesson Content</h2>
                    <div>${lesson.text_content}</div>
                </div>
            ` : ''}
            
            ${this.hasVideos(lesson) ? `
                <div class="media-section">
                    <h3>🎥 Video Content</h3>
                    <div class="note">
                        <strong>Note:</strong> This lesson includes video content. For the complete experience, access this lesson online at: 
                        <a href="http://127.0.0.1:5500/lessons.html" target="_blank">SkillSpark Lessons</a>
                    </div>
                    ${lesson.video1 ? `<div class="video-placeholder">📹 Video 1 Available Online</div>` : ''}
                    ${lesson.video2 ? `<div class="video-placeholder">📹 Video 2 Available Online</div>` : ''}
                    ${lesson.video3 ? `<div class="video-placeholder">📹 Video 3 Available Online</div>` : ''}
                </div>
            ` : ''}
            
            ${this.hasImages(lesson) ? `
                <div class="media-section">
                    <h3>🖼️ Image Content</h3>
                    <div class="note">
                        <strong>Note:</strong> This lesson includes image content. For the complete visual experience, access this lesson online.
                    </div>
                </div>
            ` : ''}
        </div>
        
        <div class="footer">
            <p><strong>SkillSpark Education Platform</strong></p>
            <p>Offline lesson created for educational access</p>
            <p>For the complete interactive experience, visit: <a href="http://127.0.0.1:5500" target="_blank">SkillSpark Online</a></p>
        </div>
    </div>
</body>
</html>`;
        return html;
    }

    // Create course ZIP package with all lessons
    async createCourseZipPackage(course, lessons, downloadId, options) {
        // Import JSZip dynamically
        if (!window.JSZip) {
            // Load JSZip library
            await this.loadJSZip();
        }
        
        const zip = new JSZip();
        
        // Create course folder
        const courseFolder = zip.folder(`${this.sanitizeFileName(course.name)}`);
        
        // Add course info file
        const courseInfo = {
            name: course.name,
            description: course.description,
            id: course.id,
            downloadedAt: new Date().toISOString(),
            totalLessons: lessons.length,
            downloadOptions: options
        };
        
        courseFolder.file("course-info.json", JSON.stringify(courseInfo, null, 2));
        
        // Add course overview HTML
        const overviewHTML = this.createCourseOverviewHTML(course, lessons);
        courseFolder.file("course-overview.html", overviewHTML);
        
        let completedLessons = 0;
        
        // Add each lesson
        for (const lesson of lessons) {
            this.updateDownloadProgress(downloadId, 
                Math.round(25 + (completedLessons / lessons.length) * 70), 
                `Adding lesson: ${lesson.title}`
            );
            
            // Create lesson HTML
            const lessonHTML = this.createOfflineLessonHTML(lesson);
            courseFolder.file(`lesson_${lesson.id}_${this.sanitizeFileName(lesson.title)}.html`, lessonHTML);
            
            completedLessons++;
        }
        
        this.updateDownloadProgress(downloadId, 95, 'Creating ZIP file...');
        
        // Generate ZIP file
        const zipBlob = await zip.generateAsync({type: "blob"});
        
        this.updateDownloadProgress(downloadId, 100, 'Download complete!');
        
        // Download the ZIP file
        const fileName = `${this.sanitizeFileName(course.name)}_complete_course.zip`;
        await this.downloadFile(fileName, zipBlob, 'application/zip');
        
        setTimeout(() => {
            this.hideDownloadProgressModal(downloadId);
            alert(`✅ Course "${course.name}" downloaded as ZIP file! Check your Downloads folder.`);
        }, 1000);
    }

    // Create course overview HTML
    createCourseOverviewHTML(course, lessons) {
        return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${course.name} - Course Overview</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 20px; background: #f5f7fa; }
        .container { max-width: 900px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 30px; }
        .lesson-list { list-style: none; padding: 0; }
        .lesson-item { background: #f8f9fa; margin: 10px 0; padding: 15px; border-radius: 8px; border-left: 4px solid #667eea; }
        .lesson-link { color: #667eea; text-decoration: none; font-weight: 500; }
        .lesson-link:hover { text-decoration: underline; }
        .stats { display: flex; justify-content: space-around; margin: 20px 0; }
        .stat { text-align: center; }
        .stat-number { font-size: 24px; font-weight: bold; color: #667eea; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>${course.name}</h1>
            <p>${course.description || 'Complete offline course package'}</p>
            <div style="margin-top: 15px;">📱 Offline Course Package</div>
        </div>
        
        <div class="stats">
            <div class="stat">
                <div class="stat-number">${lessons.length}</div>
                <div>Lessons</div>
            </div>
            <div class="stat">
                <div class="stat-number">📁</div>
                <div>Offline Ready</div>
            </div>
            <div class="stat">
                <div class="stat-number">📱</div>
                <div>Mobile Friendly</div>
            </div>
        </div>
        
        <h2>📚 Course Lessons</h2>
        <ul class="lesson-list">
            ${lessons.map((lesson, index) => `
                <li class="lesson-item">
                    <strong>Lesson ${index + 1}:</strong> 
                    <a href="lesson_${lesson.id}_${this.sanitizeFileName(lesson.title)}.html" class="lesson-link">
                        ${lesson.title}
                    </a>
                </li>
            `).join('')}
        </ul>
        
        <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; color: #666;">
            <p><strong>SkillSpark Education Platform</strong></p>
            <p>Offline course package created: ${new Date().toLocaleDateString()}</p>
        </div>
    </div>
</body>
</html>`;
    }

    // Load JSZip library dynamically
    async loadJSZip() {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    // Download file to user's computer
    async downloadFile(filename, content, mimeType) {
        const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        // Clean up the URL
        setTimeout(() => URL.revokeObjectURL(url), 100);
    }

    // Utility functions
    sanitizeFileName(name) {
        return name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    }

    hasVideos(lesson) {
        return lesson.video1 || lesson.video2 || lesson.video3;
    }

    hasImages(lesson) {
        return lesson.image1 || lesson.image2 || lesson.image3 || lesson.image4 || lesson.image5;
    }

    hasMediaContent(lesson) {
        return this.hasVideos(lesson) || this.hasImages(lesson);
    }

    // API fetch functions (same as before)
    async fetchCourseData(courseId) {
        if (window.API && window.API.courses && window.API.courses.getById) {
            return await window.API.courses.getById(courseId);
        } else {
            return { id: courseId, name: `Course ${courseId}`, description: 'Course description' };
        }
    }

    async fetchCourseLessons(courseId) {
        if (window.API && window.API.lessons && window.API.lessons.getByCourse) {
            return await window.API.lessons.getByCourse(courseId);
        } else {
            return [{ id: 1, title: `Lesson 1 from Course ${courseId}`, text_content: 'Sample lesson content' }];
        }
    }

    async fetchLessonData(lessonId) {
        if (window.API && window.API.lessons && window.API.lessons.getById) {
            return await window.API.lessons.getById(lessonId);
        } else {
            return { id: lessonId, title: `Lesson ${lessonId}`, text_content: 'Sample lesson content' };
        }
    }

    // UI functions (same as before but simplified)
    async showDownloadOptionsModal(course, lessons) {
        return new Promise((resolve) => {
            const modal = document.createElement('div');
            modal.style.cssText = `position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 9999;`;
            
            modal.innerHTML = `
                <div style="background: white; padding: 20px; border-radius: 10px; max-width: 500px; width: 90%;">
                    <h3>📦 Download Course Package</h3>
                    <p><strong>Course:</strong> ${course.name}</p>
                    <p><strong>Lessons:</strong> ${lessons?.length || 0} lessons</p>
                    <p><strong>Format:</strong> HTML files + ZIP package</p>
                    
                    <div style="background: #e7f3ff; padding: 15px; border-radius: 5px; margin: 15px 0;">
                        <strong>🎯 Perfect for offline learning!</strong><br>
                        • Works without internet<br>
                        • Accessible on any device<br>
                        • Shareable with other students
                    </div>
                    
                    <div style="text-align: right; margin-top: 20px;">
                        <button onclick="cancelDownload()" style="margin-right: 10px; padding: 8px 16px;">Cancel</button>
                        <button onclick="confirmDownload()" style="padding: 8px 16px; background: #007bff; color: white; border: none; border-radius: 4px;">📥 Download Course</button>
                    </div>
                </div>
            `;
            
            document.body.appendChild(modal);
            
            window.cancelDownload = () => {
                document.body.removeChild(modal);
                resolve(null);
            };
            
            window.confirmDownload = () => {
                const options = { includeVideos: true, includeImages: true };
                document.body.removeChild(modal);
                resolve(options);
            };
        });
    }

    showDownloadProgressModal(downloadId, title) {
        const modal = document.createElement('div');
        modal.id = `download-progress-${downloadId}`;
        modal.style.cssText = `position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.7); display: flex; justify-content: center; align-items: center; z-index: 9999;`;
        
        modal.innerHTML = `
            <div style="background: white; padding: 30px; border-radius: 10px; max-width: 400px; width: 90%; text-align: center;">
                <h3>📦 ${title}</h3>
                <div style="margin: 20px 0;">
                    <div style="width: 100%; height: 20px; background: #f0f0f0; border-radius: 10px; overflow: hidden;">
                        <div id="progress-bar-${downloadId}" style="height: 100%; background: linear-gradient(90deg, #28a745, #20c997); width: 0%; transition: width 0.3s;"></div>
                    </div>
                    <div id="progress-text-${downloadId}" style="margin-top: 10px; font-weight: bold;">0%</div>
                </div>
                <div id="status-text-${downloadId}">Preparing download...</div>
            </div>
        `;
        
        document.body.appendChild(modal);
    }

    updateDownloadProgress(downloadId, progress, status) {
        const progressBar = document.getElementById(`progress-bar-${downloadId}`);
        const progressText = document.getElementById(`progress-text-${downloadId}`);
        const statusText = document.getElementById(`status-text-${downloadId}`);
        
        if (progressBar) progressBar.style.width = progress + '%';
        if (progressText) progressText.textContent = Math.round(progress) + '%';
        if (statusText) statusText.textContent = status;
    }

    hideDownloadProgressModal(downloadId) {
        const modal = document.getElementById(`download-progress-${downloadId}`);
        if (modal) document.body.removeChild(modal);
    }
}

// Initialize the real file download service
try {
    console.log('Creating real file download service...');
    window.downloadService = new RealFileDownloadService();
    
    // Global functions
    window.downloadCourse = function(courseId, options = {}) {
        console.log('Downloading course to real files:', courseId);
        if (!window.isAuthenticated || !window.isAuthenticated()) {
            alert('⚠️ Please login to download courses');
            return;
        }
        return window.downloadService.downloadCourse(courseId, options);
    };
    
    window.downloadLesson = function(lessonId, options = {}) {
        console.log('Downloading lesson to real file:', lessonId);
        if (!window.isAuthenticated || !window.isAuthenticated()) {
            alert('⚠️ Please login to download lessons');
            return;
        }
        return window.downloadService.downloadLesson(lessonId, options);
    };
    
    // Mock authentication for testing
    if (typeof window.isAuthenticated === 'undefined') {
        window.isAuthenticated = function() { return true; };
    }
    
    console.log('✅ Real File Download Service initialized successfully!');
    
} catch (error) {
    console.error('❌ Failed to initialize real file download service:', error);
}

console.log('Real File Download Service loaded successfully');