// File-Based Download Service for SkillSpark
// Creates actual downloadable files that save to the Downloads folder

class FileDownloadService {
    constructor() {
        console.log('File Download Service initialized');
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

    // Download lesson as PDF file
    async downloadLessonAsPDF(lessonId) {
        try {
            this.showProgressModal('Generating PDF...', 'Fetching lesson details...');
            
            // First fetch lesson data to get proper names
            const lessonResponse = await fetch(`http://127.0.0.1:8000/api/lessons/${lessonId}/`, {
                headers: this.getAuthHeaders()
            });
            
            if (!lessonResponse.ok) throw new Error('Failed to fetch lesson details');
            const lessonData = await lessonResponse.json();
            
            this.updateProgressModal(30, 'Preparing lesson PDF...');
            
            // Download PDF directly from API
            const response = await fetch(`http://127.0.0.1:8000/api/lessons/${lessonId}/download_pdf/`, {
                headers: this.getAuthHeaders()
            });
            
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Failed to generate PDF: ${errorText}`);
            }
            
            this.updateProgressModal(70, 'Downloading PDF...');
            
            // Get PDF blob
            const pdfBlob = await response.blob();
            
            // Create proper filename: "LessonName - CourseName.pdf"
            let fileName;
            const contentDisposition = response.headers.get('Content-Disposition');
            
            if (contentDisposition && contentDisposition.includes('filename=')) {
                const filenameMatch = contentDisposition.match(/filename="(.+?)"/);
                if (filenameMatch) {
                    fileName = filenameMatch[1];
                }
            } else {
                // Create custom filename
                const lessonName = lessonData.title || `Lesson ${lessonId}`;
                const courseName = lessonData.course_name || 'Course';
                fileName = this.sanitizeFileName(`${lessonName} - ${courseName}.pdf`);
            }
            
            this.updateProgressModal(90, 'Saving PDF...');
            
            // Create download link
            const url = URL.createObjectURL(pdfBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = fileName;
            link.style.display = 'none';
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            // Clean up
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            
            this.updateProgressModal(100, 'PDF downloaded successfully!');
            
            setTimeout(() => {
                this.hideProgressModal();
                this.showAlert(`"${lessonData.title}" PDF downloaded successfully!`, 'success');
            }, 1500);
            
        } catch (error) {
            console.error('PDF download error:', error);
            this.hideProgressModal();
            this.showAlert('Failed to download lesson PDF. Please try again.', 'error');
            throw error;
        }
    }


    // Download lesson as plain text file
    async downloadLessonAsText(lessonId) {
        try {
            this.showProgressModal('Downloading Text...', 'Fetching lesson data...');
            
            // Fetch lesson data
            const response = await fetch(`http://127.0.0.1:8000/api/lessons/${lessonId}/`, {
                headers: this.getAuthHeaders()
            });
            
            if (!response.ok) throw new Error('Failed to fetch lesson');
            
            const lessonData = await response.json();
            
            this.updateProgressModal(50, 'Formatting text...');
            
            // Create text content
            const textContent = this.generateTextContent(lessonData);
            
            this.updateProgressModal(80, 'Preparing download...');
            
            // Create and download text file
            const fileName = this.sanitizeFileName(`${lessonData.title}.txt`);
            this.downloadFile(textContent, fileName, 'text/plain');
            
            this.updateProgressModal(100, 'Text file downloaded!');
            
            setTimeout(() => {
                this.hideProgressModal();
                this.showAlert(`"${lessonData.title}" downloaded as text file!`, 'success');
            }, 1500);
            
        } catch (error) {
            console.error('Text download error:', error);
            this.hideProgressModal();
            this.showAlert('Failed to download text. Please try again.', 'error');
            throw error;
        }
    }

    // Download entire course as PDF
    async downloadCourseAsPDF(courseId) {
        try {
            this.showProgressModal('Generating Course PDF...', 'Fetching course details...');
            
            // First fetch course data to get proper name
            const courseResponse = await fetch(`http://127.0.0.1:8000/api/courses/${courseId}/`, {
                headers: this.getAuthHeaders()
            });
            
            if (!courseResponse.ok) throw new Error('Failed to fetch course details');
            const courseData = await courseResponse.json();
            
            this.updateProgressModal(30, 'Preparing complete course PDF...');
            
            // Download PDF directly from API
            const response = await fetch(`http://127.0.0.1:8000/api/courses/${courseId}/download_pdf/`, {
                headers: this.getAuthHeaders()
            });
            
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Failed to generate course PDF: ${errorText}`);
            }
            
            this.updateProgressModal(70, 'Downloading course PDF...');
            
            // Get PDF blob
            const pdfBlob = await response.blob();
            
            // Create proper filename: "CourseName.pdf"
            let fileName;
            const contentDisposition = response.headers.get('Content-Disposition');
            
            if (contentDisposition && contentDisposition.includes('filename=')) {
                const filenameMatch = contentDisposition.match(/filename="(.+?)"/);
                if (filenameMatch) {
                    fileName = filenameMatch[1];
                }
            } else {
                // Create custom filename with just the course name
                const courseName = courseData.name || `Course ${courseId}`;
                fileName = this.sanitizeFileName(`${courseName}.pdf`);
            }
            
            this.updateProgressModal(90, 'Saving PDF...');
            
            // Create download link
            const url = URL.createObjectURL(pdfBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = fileName;
            link.style.display = 'none';
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            // Clean up
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            
            this.updateProgressModal(100, 'Course PDF downloaded successfully!');
            
            setTimeout(() => {
                this.hideProgressModal();
                this.showAlert(`"${courseData.name}" PDF downloaded successfully!`, 'success');
            }, 1500);
        } catch (error) {
            console.error('Course PDF download error:', error);
            this.hideProgressModal();
            this.showAlert('Failed to download course PDF. Please try again.', 'error');
            throw error;
        }
    }

    // Download entire course as text files (legacy function)
    async downloadCourseAsFiles(courseId) {
        try {
            this.showProgressModal('Downloading Course...', 'Fetching course data...');
            
            // Fetch course data
            const response = await fetch(`http://127.0.0.1:8000/api/courses/${courseId}/`, {
                headers: this.getAuthHeaders()
            });
            
            if (!response.ok) throw new Error('Failed to fetch course');
            
            const courseData = await response.json();
            
            this.updateProgressModal(20, 'Fetching lessons...');
            
            // Get all lessons for this course
            const lessons = courseData.lessons || [];
            let allContent = '';
            
            // Course overview
            allContent += `# ${courseData.name}\n\n`;
            allContent += `## Description\n${courseData.description}\n\n`;
            allContent += `## Duration: ${courseData.duration}\n\n`;
            if (courseData.requisites) {
                allContent += `## Prerequisites\n${courseData.requisites}\n\n`;
            }
            allContent += `## Lessons (${lessons.length})\n\n`;
            
            // Download each lesson and add to content
            for (let i = 0; i < lessons.length; i++) {
                const lesson = lessons[i];
                const progress = 20 + ((i / lessons.length) * 60);
                
                this.updateProgressModal(progress, `Processing lesson ${i + 1} of ${lessons.length}: ${lesson.title}`);
                
                try {
                    const lessonResponse = await fetch(`http://127.0.0.1:8000/api/lessons/${lesson.id}/`, {
                        headers: this.getAuthHeaders()
                    });
                    
                    if (lessonResponse.ok) {
                        const lessonData = await lessonResponse.json();
                        allContent += `\n---\n\n## Lesson ${i + 1}: ${lessonData.title}\n\n`;
                        allContent += `${lessonData.text_content}\n\n`;
                        
                        // Add media references
                        const mediaUrls = this.extractMediaUrls(lessonData);
                        if (mediaUrls.length > 0) {
                            allContent += `### Media Files:\n`;
                            mediaUrls.forEach((url, index) => {
                                allContent += `- Media ${index + 1}: ${url}\n`;
                            });
                            allContent += '\n';
                        }
                    }
                } catch (lessonError) {
                    console.warn(`Failed to fetch lesson ${lesson.id}:`, lessonError);
                    allContent += `\n---\n\n## Lesson ${i + 1}: ${lesson.title}\n\n[Error: Could not fetch lesson content]\n\n`;
                }
            }
            
            this.updateProgressModal(90, 'Creating course file...');
            
            // Create and download course file
            const fileName = this.sanitizeFileName(`${courseData.name}_Complete_Course.txt`);
            this.downloadFile(allContent, fileName, 'text/plain');
            
            this.updateProgressModal(100, 'Course downloaded!');
            
            setTimeout(() => {
                this.hideProgressModal();
                this.showAlert(`Complete course "${courseData.name}" downloaded as text file!`, 'success');
            }, 1500);
            
        } catch (error) {
            console.error('Course download error:', error);
            this.hideProgressModal();
            this.showAlert('Failed to download course. Please try again.', 'error');
            throw error;
        }
    }

    // Generate HTML content for lesson
    generateLessonHTML(lessonData) {
        const mediaUrls = this.extractMediaUrls(lessonData);
        
        let mediaSection = '';
        if (mediaUrls.length > 0) {
            mediaSection = `
                <div class="media-section">
                    <h2>📎 Media Files</h2>
                    <div class="media-list">
            `;
            
            mediaUrls.forEach((url, index) => {
                const isVideo = url.includes('.mp4') || url.includes('.webm') || url.includes('.avi');
                const isImage = url.includes('.jpg') || url.includes('.png') || url.includes('.gif') || url.includes('.jpeg');
                
                if (isVideo) {
                    mediaSection += `
                        <div class="media-item">
                            <h3>🎥 Video ${index + 1}</h3>
                            <video controls style="max-width: 100%; height: auto;">
                                <source src="${url}" type="video/mp4">
                                <p>Video: <a href="${url}" target="_blank">${url}</a></p>
                            </video>
                        </div>
                    `;
                } else if (isImage) {
                    mediaSection += `
                        <div class="media-item">
                            <h3>🖼️ Image ${index + 1}</h3>
                            <img src="${url}" alt="Lesson Image ${index + 1}" style="max-width: 100%; height: auto;">
                        </div>
                    `;
                } else {
                    mediaSection += `
                        <div class="media-item">
                            <h3>📄 Media ${index + 1}</h3>
                            <p><a href="${url}" target="_blank">${url}</a></p>
                        </div>
                    `;
                }
            });
            
            mediaSection += `
                    </div>
                </div>
            `;
        }
        
        return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${lessonData.title}</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            line-height: 1.6;
            background: #f8f9fa;
        }
        .lesson-container {
            background: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .lesson-header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 25px;
            margin: -30px -30px 30px -30px;
            border-radius: 10px 10px 0 0;
        }
        .lesson-header h1 {
            margin: 0;
            font-size: 2em;
        }
        .lesson-meta {
            margin-top: 10px;
            opacity: 0.9;
            font-size: 0.9em;
        }
        .lesson-content {
            font-size: 16px;
            line-height: 1.8;
            color: #333;
            background: #f8f9fa;
            padding: 25px;
            border-radius: 8px;
            border-left: 4px solid #667eea;
        }
        .media-section {
            margin-top: 30px;
            padding: 20px;
            background: #e9ecef;
            border-radius: 8px;
        }
        .media-section h2 {
            color: #495057;
            margin-top: 0;
        }
        .media-item {
            margin: 20px 0;
            padding: 15px;
            background: white;
            border-radius: 5px;
        }
        .media-item h3 {
            margin-top: 0;
            color: #6c757d;
        }
        .footer {
            margin-top: 30px;
            text-align: center;
            color: #6c757d;
            font-size: 0.9em;
            padding: 20px;
            background: #e9ecef;
            border-radius: 8px;
        }
        @media print {
            body { background: white; }
            .lesson-container { box-shadow: none; }
        }
    </style>
</head>
<body>
    <div class="lesson-container">
        <div class="lesson-header">
            <h1>📚 ${lessonData.title}</h1>
            <div class="lesson-meta">
                Downloaded on: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}
                <br>Course: ${lessonData.course || 'Unknown Course'}
            </div>
        </div>
        
        <div class="lesson-content">
            ${lessonData.text_content ? lessonData.text_content.replace(/\n/g, '<br>') : 'No content available'}
        </div>
        
        ${mediaSection}
        
        <div class="footer">
            <strong>SkillSpark Lesson</strong><br>
            This file was downloaded from SkillSpark for offline viewing.<br>
            Visit the online platform for interactive features and updates.
        </div>
    </div>
</body>
</html>
        `.trim();
    }

    // Generate PDF-optimized HTML
    generatePDFHTML(lessonData) {
        const htmlContent = this.generateLessonHTML(lessonData);
        
        // Add PDF-specific styles
        const pdfStyles = `
            <style>
                @page {
                    margin: 1in;
                    size: A4;
                }
                body { 
                    background: white !important; 
                    font-size: 12pt;
                }
                .lesson-container { 
                    box-shadow: none !important; 
                    max-width: none;
                }
                .lesson-header {
                    background: #333 !important;
                    -webkit-print-color-adjust: exact;
                    color-adjust: exact;
                }
                video, audio { 
                    display: none; 
                }
                img { 
                    max-width: 100%; 
                    page-break-inside: avoid; 
                }
                h1, h2, h3 { 
                    page-break-after: avoid; 
                }
                .media-item { 
                    page-break-inside: avoid; 
                }
            </style>
        `;
        
        return htmlContent.replace('</head>', pdfStyles + '</head>');
    }

    // Generate plain text content
    generateTextContent(lessonData) {
        const mediaUrls = this.extractMediaUrls(lessonData);
        
        let content = `${lessonData.title}\n`;
        content += '='.repeat(lessonData.title.length) + '\n\n';
        
        content += `Downloaded: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}\n`;
        content += `Course: ${lessonData.course || 'Unknown Course'}\n\n`;
        
        content += 'LESSON CONTENT:\n';
        content += '-'.repeat(15) + '\n';
        content += `${lessonData.text_content || 'No content available'}\n\n`;
        
        if (mediaUrls.length > 0) {
            content += 'MEDIA FILES:\n';
            content += '-'.repeat(12) + '\n';
            mediaUrls.forEach((url, index) => {
                content += `${index + 1}. ${url}\n`;
            });
            content += '\n';
        }
        
        content += '\n---\n';
        content += 'This file was downloaded from SkillSpark.\n';
        content += 'Visit the online platform for interactive features and media content.\n';
        
        return content;
    }

    // Extract media URLs from lesson data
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

    // Sanitize filename for download
    sanitizeFileName(fileName) {
        // Replace invalid filename characters with underscore, but keep spaces
        return fileName.replace(/[<>:"/\\|?*]/g, '_').replace(/\s+/g, ' ').trim();
    }

    // Create and trigger file download
    downloadFile(content, fileName, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.style.display = 'none';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Clean up the blob URL
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    // Progress modal functions (same as before)
    showProgressModal(title, message) {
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
        }, 5000);
    }
}

// Initialize the file download service
const fileDownloadService = new FileDownloadService();

// Global functions for use in HTML
window.downloadLessonAsPDF = (lessonId) => fileDownloadService.downloadLessonAsPDF(lessonId);
window.downloadLessonAsText = (lessonId) => fileDownloadService.downloadLessonAsText(lessonId);
window.downloadCourseAsPDF = (courseId) => fileDownloadService.downloadCourseAsPDF(courseId);
window.downloadCourseAsFiles = (courseId) => fileDownloadService.downloadCourseAsFiles(courseId);

console.log('File Download Service loaded successfully!');