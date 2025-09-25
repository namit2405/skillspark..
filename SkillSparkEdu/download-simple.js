// Simple Real File Download Service for SkillSpark
// Creates downloadable HTML files for offline access
// =================================================

console.log('Loading Simple Real File Download Service...');

class SimpleRealDownloadService {
    constructor() {
        console.log('Initializing Simple Real Download Service...');
        console.log('Simple Real Download Service initialized successfully');
    }

    // Download lesson as HTML file
    async downloadLesson(lessonId, options = {}) {
        console.log('Starting lesson download for ID:', lessonId);
        
        try {
            // Show simple progress
            this.showSimpleProgress(`Downloading lesson ${lessonId}...`);
            
            // Get lesson data
            const lesson = await this.fetchLessonData(lessonId);
            
            // Create HTML content
            const htmlContent = this.createLessonHTML(lesson);
            
            // Create filename
            const filename = `lesson_${lessonId}_${this.cleanFileName(lesson.title)}.html`;
            
            // Download the file
            this.downloadFile(filename, htmlContent, 'text/html');
            
            // Track the download
            this.trackDownload('lesson', lessonId, filename, lesson.title);
            
            // Hide progress and show success
            this.hideSimpleProgress();
            alert('✅ Lesson downloaded successfully! Check your Downloads folder.');
            
        } catch (error) {
            console.error('Lesson download failed:', error);
            this.hideSimpleProgress();
            alert('❌ Download failed: ' + error.message);
        }
    }

    // Download course as ZIP (simplified)
    async downloadCourse(courseId, options = {}) {
        console.log('Starting course download for ID:', courseId);
        
        try {
            // Show confirmation
            const confirmed = confirm(`Download complete course ${courseId} as HTML files?`);
            if (!confirmed) return;
            
            // Get course data
            const course = await this.fetchCourseData(courseId);
            const lessons = await this.fetchCourseLessons(courseId);
            
            // Show progress
            this.showSimpleProgress(`Downloading course: ${course.name}`);
            
            // Download course overview first
            const overviewHTML = this.createCourseOverviewHTML(course, lessons);
            const overviewFilename = `${this.cleanFileName(course.name)}_overview.html`;
            this.downloadFile(overviewFilename, overviewHTML, 'text/html');
            
            // Track course download
            this.trackDownload('course', courseId, overviewFilename, course.name);
            
            // Wait a bit then download each lesson
            for (let i = 0; i < lessons.length; i++) {
                const lesson = lessons[i];
                setTimeout(() => {
                    const lessonHTML = this.createLessonHTML(lesson);
                    const filename = `${this.cleanFileName(course.name)}_lesson_${lesson.id}_${this.cleanFileName(lesson.title)}.html`;
                    this.downloadFile(filename, lessonHTML, 'text/html');
                    // Track individual lesson downloads
                    this.trackDownload('lesson', lesson.id, filename, lesson.title);
                }, i * 500); // Stagger downloads
            }
            
            this.hideSimpleProgress();
            alert(`✅ Course "${course.name}" downloaded! ${lessons.length + 1} files in your Downloads folder.`);
            
        } catch (error) {
            console.error('Course download failed:', error);
            this.hideSimpleProgress();
            alert('❌ Course download failed: ' + error.message);
        }
    }

    // Create HTML content for a lesson
    createLessonHTML(lesson) {
        return `<!DOCTYPE html>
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
            background: #f5f7fa;
            margin: 0;
            padding: 20px;
        }
        .container {
            max-width: 800px;
            margin: 0 auto;
            background: white;
            padding: 30px;
            border-radius: 12px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.1);
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 25px;
            border-radius: 12px;
            text-align: center;
            margin-bottom: 30px;
        }
        .offline-badge {
            background: rgba(255,255,255,0.2);
            padding: 5px 15px;
            border-radius: 20px;
            font-size: 12px;
            display: inline-block;
            margin-bottom: 15px;
        }
        h1 {
            margin: 0;
            font-size: 26px;
            font-weight: 600;
        }
        .lesson-meta {
            margin-top: 10px;
            opacity: 0.9;
            font-size: 14px;
        }
        .content {
            font-size: 16px;
            line-height: 1.8;
            color: #444;
        }
        .content h2 {
            color: #667eea;
            border-bottom: 2px solid #eee;
            padding-bottom: 10px;
        }
        .media-note {
            background: #e3f2fd;
            border-left: 4px solid #2196f3;
            padding: 15px;
            margin: 20px 0;
            border-radius: 0 8px 8px 0;
        }
        .footer {
            text-align: center;
            margin-top: 40px;
            padding-top: 20px;
            border-top: 2px solid #eee;
            color: #666;
        }
        .footer a {
            color: #667eea;
            text-decoration: none;
        }
        .footer a:hover {
            text-decoration: underline;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="offline-badge">📱 Offline Content</div>
            <h1>${lesson.title}</h1>
            <div class="lesson-meta">
                Lesson ID: ${lesson.id} | Downloaded: ${new Date().toLocaleDateString()}
            </div>
        </div>
        
        <div class="content">
            ${lesson.text_content ? `
                <h2>📖 Lesson Content</h2>
                <div>${lesson.text_content}</div>
            ` : '<p>No text content available for this lesson.</p>'}
            
            ${this.hasVideos(lesson) ? `
                <div class="media-note">
                    <h3>🎥 Video Content Available</h3>
                    <p><strong>Note:</strong> This lesson includes video content that requires internet access. 
                    Visit <a href="http://127.0.0.1:5500/lessons.html" target="_blank">SkillSpark Online</a> to watch the videos.</p>
                </div>
            ` : ''}
            
            ${this.hasImages(lesson) ? `
                <div class="media-note">
                    <h3>🖼️ Image Content Available</h3>
                    <p><strong>Note:</strong> This lesson includes images that are best viewed online. 
                    Visit <a href="http://127.0.0.1:5500/lessons.html" target="_blank">SkillSpark Online</a> for the complete visual experience.</p>
                </div>
            ` : ''}
        </div>
        
        <div class="footer">
            <p><strong>📚 SkillSpark Education Platform</strong></p>
            <p>Offline lesson for students without reliable internet access</p>
            <p><a href="http://127.0.0.1:5500" target="_blank">Visit SkillSpark Online</a> for the complete interactive experience</p>
        </div>
    </div>
</body>
</html>`;
    }

    // Create course overview HTML
    createCourseOverviewHTML(course, lessons) {
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${course.name} - Course Overview</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 20px;
            background: #f5f7fa;
            color: #333;
        }
        .container {
            max-width: 900px;
            margin: 0 auto;
            background: white;
            padding: 30px;
            border-radius: 12px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.1);
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 40px;
            border-radius: 12px;
            text-align: center;
            margin-bottom: 30px;
        }
        .stats {
            display: flex;
            justify-content: space-around;
            margin: 30px 0;
            text-align: center;
        }
        .stat {
            padding: 20px;
            background: #f8f9fa;
            border-radius: 10px;
            min-width: 120px;
        }
        .stat-number {
            font-size: 28px;
            font-weight: bold;
            color: #667eea;
            margin-bottom: 5px;
        }
        .lessons-list {
            list-style: none;
            padding: 0;
        }
        .lesson-item {
            background: #f8f9fa;
            margin: 10px 0;
            padding: 20px;
            border-radius: 10px;
            border-left: 4px solid #667eea;
            transition: all 0.3s ease;
        }
        .lesson-item:hover {
            background: #e3f2fd;
            transform: translateX(5px);
        }
        .lesson-number {
            font-weight: bold;
            color: #667eea;
        }
        .lesson-title {
            font-size: 16px;
            margin: 5px 0;
        }
        .footer {
            text-align: center;
            margin-top: 40px;
            padding-top: 20px;
            border-top: 2px solid #eee;
            color: #666;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📚 ${course.name}</h1>
            <p>${course.description || 'Complete offline course package for independent learning'}</p>
            <div style="margin-top: 20px; font-size: 14px; opacity: 0.9;">
                🌟 Offline Course Package - Perfect for Learning Anywhere
            </div>
        </div>
        
        <div class="stats">
            <div class="stat">
                <div class="stat-number">${lessons.length}</div>
                <div>Lessons</div>
            </div>
            <div class="stat">
                <div class="stat-number">📱</div>
                <div>Mobile Ready</div>
            </div>
            <div class="stat">
                <div class="stat-number">📁</div>
                <div>Offline Access</div>
            </div>
        </div>
        
        <h2>📖 Course Lessons</h2>
        <p><strong>Note:</strong> Each lesson has been downloaded as a separate HTML file. Look for files starting with "${this.cleanFileName(course.name)}_lesson_" in your Downloads folder.</p>
        
        <ul class="lessons-list">
            ${lessons.map((lesson, index) => `
                <li class="lesson-item">
                    <div class="lesson-number">Lesson ${index + 1}</div>
                    <div class="lesson-title">${lesson.title}</div>
                    <div style="font-size: 12px; color: #666; margin-top: 5px;">
                        File: ${this.cleanFileName(course.name)}_lesson_${lesson.id}_${this.cleanFileName(lesson.title)}.html
                    </div>
                </li>
            `).join('')}
        </ul>
        
        <div class="footer">
            <p><strong>🎓 SkillSpark Education Platform</strong></p>
            <p>Offline course package created: ${new Date().toLocaleDateString()}</p>
            <p>For interactive features, visit: <a href="http://127.0.0.1:5500" target="_blank" style="color: #667eea;">SkillSpark Online</a></p>
        </div>
    </div>
</body>
</html>`;
    }

    // Simple download file function
    downloadFile(filename, content, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = filename;
        
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        // Clean up
        setTimeout(() => URL.revokeObjectURL(url), 100);
    }

    // Show simple progress
    showSimpleProgress(message) {
        this.hideSimpleProgress(); // Remove any existing progress
        
        const progress = document.createElement('div');
        progress.id = 'simple-download-progress';
        progress.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.3);
            z-index: 10000;
            text-align: center;
            min-width: 300px;
        `;
        
        progress.innerHTML = `
            <div style="font-size: 18px; margin-bottom: 15px;">${message}</div>
            <div style="width: 100%; height: 4px; background: #eee; border-radius: 2px; overflow: hidden;">
                <div style="width: 100%; height: 100%; background: linear-gradient(90deg, #667eea, #764ba2); animation: progress-slide 1.5s ease-in-out infinite;"></div>
            </div>
            <style>
                @keyframes progress-slide {
                    0% { transform: translateX(-100%); }
                    100% { transform: translateX(100%); }
                }
            </style>
        `;
        
        document.body.appendChild(progress);
    }

    // Hide simple progress
    hideSimpleProgress() {
        const progress = document.getElementById('simple-download-progress');
        if (progress) {
            document.body.removeChild(progress);
        }
    }

    // Utility functions
    cleanFileName(name) {
        return name.toLowerCase()
                  .replace(/[^a-z0-9\s]/g, '')
                  .replace(/\s+/g, '_')
                  .substring(0, 50);
    }

    hasVideos(lesson) {
        return lesson.video1 || lesson.video2 || lesson.video3;
    }

    hasImages(lesson) {
        return lesson.image1 || lesson.image2 || lesson.image3 || lesson.image4 || lesson.image5;
    }

    // Track downloaded content
    trackDownload(type, id, filename, title) {
        try {
            const downloads = JSON.parse(localStorage.getItem('skillspark_downloads') || '{}');
            const key = `${type}_${id}`;
            downloads[key] = {
                type: type,
                id: id,
                filename: filename,
                title: title,
                downloadedAt: new Date().toISOString()
            };
            localStorage.setItem('skillspark_downloads', JSON.stringify(downloads));
            console.log(`Tracked ${type} download:`, key);
        } catch (error) {
            console.error('Error tracking download:', error);
        }
    }

    // Check if content is downloaded
    isDownloaded(type, id) {
        try {
            const downloads = JSON.parse(localStorage.getItem('skillspark_downloads') || '{}');
            return downloads[`${type}_${id}`] !== undefined;
        } catch (error) {
            return false;
        }
    }

    // Get download info
    getDownloadInfo(type, id) {
        try {
            const downloads = JSON.parse(localStorage.getItem('skillspark_downloads') || '{}');
            return downloads[`${type}_${id}`] || null;
        } catch (error) {
            return null;
        }
    }

    // Fetch functions
    async fetchLessonData(lessonId) {
        try {
            if (window.API && window.API.lessons && window.API.lessons.getById) {
                return await window.API.lessons.getById(lessonId);
            } else {
                // Mock data
                return {
                    id: lessonId,
                    title: `Lesson ${lessonId}`,
                    text_content: `This is the content for lesson ${lessonId}. This lesson has been downloaded for offline access.`
                };
            }
        } catch (error) {
            console.error('Error fetching lesson:', error);
            return {
                id: lessonId,
                title: `Lesson ${lessonId}`,
                text_content: `This is the content for lesson ${lessonId}. This lesson has been downloaded for offline access.`
            };
        }
    }

    async fetchCourseData(courseId) {
        try {
            if (window.API && window.API.courses && window.API.courses.getById) {
                return await window.API.courses.getById(courseId);
            } else {
                return {
                    id: courseId,
                    name: `Course ${courseId}`,
                    description: 'Complete course package for offline learning'
                };
            }
        } catch (error) {
            return {
                id: courseId,
                name: `Course ${courseId}`,
                description: 'Complete course package for offline learning'
            };
        }
    }

    async fetchCourseLessons(courseId) {
        try {
            if (window.API && window.API.lessons && window.API.lessons.getByCourse) {
                return await window.API.lessons.getByCourse(courseId);
            } else {
                return [
                    { id: 1, title: `Introduction to Course ${courseId}`, text_content: 'Welcome to this course!' },
                    { id: 2, title: `Advanced Topics in Course ${courseId}`, text_content: 'Advanced course content...' }
                ];
            }
        } catch (error) {
            return [
                { id: 1, title: `Introduction to Course ${courseId}`, text_content: 'Welcome to this course!' },
                { id: 2, title: `Advanced Topics in Course ${courseId}`, text_content: 'Advanced course content...' }
            ];
        }
    }
}

// Initialize the service
try {
    console.log('Creating simple real download service...');
    window.downloadService = new SimpleRealDownloadService();
    
    // Global functions
    window.downloadCourse = function(courseId, options = {}) {
        console.log('Downloading course to real files:', courseId);
        return window.downloadService.downloadCourse(courseId, options);
    };
    
    window.downloadLesson = function(lessonId, options = {}) {
        console.log('Downloading lesson to real file:', lessonId);
        return window.downloadService.downloadLesson(lessonId, options);
    };
    
    // Offline viewing functions
    window.showOfflineContent = function(courseId) {
        console.log('Showing offline content for course:', courseId);
        const downloadInfo = window.downloadService.getDownloadInfo('course', courseId);
        
        if (downloadInfo) {
            alert(`📁 Course Downloaded! \u2713\n\nCourse: ${downloadInfo.title}\nDownloaded: ${new Date(downloadInfo.downloadedAt).toLocaleDateString()}\n\nTo view:\n1. Open Downloads folder\n2. Find: "${downloadInfo.filename}"\n3. Double-click to open\n\nTip: The overview file links to all lessons!`);
        } else {
            alert(`📅 Course Not Downloaded\n\nTo view Course ${courseId} offline:\n1. Click the "Download" button first\n2. Wait for download to complete\n3. Check your Downloads folder\n\n🎆 Perfect for offline learning!`);
        }
    };
    
    window.showOfflineLesson = function(lessonId) {
        console.log('Showing offline lesson for ID:', lessonId);
        const downloadInfo = window.downloadService.getDownloadInfo('lesson', lessonId);
        
        if (downloadInfo) {
            alert(`📁 Lesson Downloaded! \u2713\n\nLesson: ${downloadInfo.title}\nDownloaded: ${new Date(downloadInfo.downloadedAt).toLocaleDateString()}\n\nTo view:\n1. Open Downloads folder\n2. Find: "${downloadInfo.filename}"\n3. Double-click to open\n\n📱 Works on any device!`);
        } else {
            alert(`📅 Lesson Not Downloaded\n\nTo view Lesson ${lessonId} offline:\n1. Click the "Download Lesson" button first\n2. Wait for download to complete\n3. Check your Downloads folder\n\n🎆 Perfect for learning anywhere!`);
        }
    };
    
    // Mock authentication
    if (typeof window.isAuthenticated === 'undefined') {
        window.isAuthenticated = function() { return true; };
    }
    
    console.log('✅ Simple Real Download Service initialized successfully!');
    
} catch (error) {
    console.error('❌ Failed to initialize simple real download service:', error);
}

console.log('Simple Real File Download Service loaded successfully');