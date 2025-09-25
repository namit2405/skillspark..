// Simple Debug Download Service
// Just for testing the basic functionality

console.log('Loading download-debug.js...');

// Simple mock functions
window.downloadCourse = function(courseId, options = {}) {
    console.log('DEBUG: downloadCourse called with courseId:', courseId);
    alert('✅ Download Course function works! Course ID: ' + courseId);
    return Promise.resolve();
};

window.downloadLesson = function(lessonId, options = {}) {
    console.log('DEBUG: downloadLesson called with lessonId:', lessonId);
    alert('✅ Download Lesson function works! Lesson ID: ' + lessonId);
    return Promise.resolve();
};

// Mock other functions
window.showOfflineContent = function(courseId) {
    console.log('DEBUG: showOfflineContent called with courseId:', courseId);
    alert('ℹ️ Offline content viewer would show here for course: ' + courseId);
};

window.showOfflineLesson = function(lessonId) {
    console.log('DEBUG: showOfflineLesson called with lessonId:', lessonId);
    alert('ℹ️ Offline lesson viewer would show here for lesson: ' + lessonId);
};

// Mock authentication functions if they don't exist
if (typeof window.isAuthenticated === 'undefined') {
    window.isAuthenticated = function() {
        console.log('DEBUG: Mock authentication - returning true');
        return true; // Mock as logged in for testing
    };
}

if (typeof window.getAuthToken === 'undefined') {
    window.getAuthToken = function() {
        console.log('DEBUG: Mock auth token - returning test token');
        return 'mock-test-token';
    };
}

console.log('✅ Download debug functions loaded successfully');
console.log('Available functions:', {
    downloadCourse: typeof window.downloadCourse,
    downloadLesson: typeof window.downloadLesson,
    showOfflineContent: typeof window.showOfflineContent,
    showOfflineLesson: typeof window.showOfflineLesson,
    isAuthenticated: typeof window.isAuthenticated,
    getAuthToken: typeof window.getAuthToken
});