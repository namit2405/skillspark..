// Global variables
let sidebarOpen = false;
let ssEngine = null;
let currentSpeech = null;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    // Initialize sidebar
    initializeSidebar();
    
    // Initialize header interactions
    initializeHeader();
    
    // Initialize text-to-speech
    initializeTextToSpeech();
    
    // Initialize responsive behavior
    initializeResponsive();
    
    // Set active menu item based on current page
    setActiveMenuItem();
    
    console.log('SkillSpark application initialized');
}

// Sidebar functionality
function initializeSidebar() {
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('overlay');
    const mainContent = document.getElementById('mainContent');

    if (menuToggle) {
        menuToggle.addEventListener('click', toggleSidebar);
    }

    if (overlay) {
        overlay.addEventListener('click', closeSidebar);
    }

    // Close sidebar when clicking on menu items (mobile)
    const menuItems = document.querySelectorAll('.menu-item');
    menuItems.forEach(item => {
        item.addEventListener('click', () => {
            if (window.innerWidth <= 768) {
                closeSidebar();
            }
        });
    });
}

function toggleSidebar() {
    sidebarOpen = !sidebarOpen;
    updateSidebarState();
}

function closeSidebar() {
    sidebarOpen = false;
    updateSidebarState();
}

function updateSidebarState() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('overlay');
    const mainContent = document.getElementById('mainContent');

    if (sidebar) {
        sidebar.classList.toggle('open', sidebarOpen);
    }
    
    if (overlay) {
        overlay.classList.toggle('show', sidebarOpen && window.innerWidth <= 768);
    }
    
    if (mainContent && window.innerWidth > 768) {
        mainContent.classList.toggle('sidebar-open', sidebarOpen);
    }
}

// Header functionality
function initializeHeader() {
    // User menu dropdown
    const userBtn = document.getElementById('userBtn');
    const userDropdown = document.getElementById('userDropdown');
    
    if (userBtn && userDropdown) {
        userBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            userDropdown.classList.toggle('show');
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', function() {
            userDropdown.classList.remove('show');
        });
    }

    // Notification button
    const notificationBtn = document.getElementById('notificationBtn');
    if (notificationBtn) {
        notificationBtn.addEventListener('click', function() {
            showNotifications();
        });
    }
}

// Text-to-Speech functionality
function initializeTextToSpeech() {
    const textToSpeechBtn = document.getElementById('textToSpeechBtn');
    
    if (textToSpeechBtn) {
        textToSpeechBtn.addEventListener('click', toggleTextToSpeech);
    }
    
    // Check if speech synthesis is supported
    if ('speechSynthesis' in window) {
        ssEngine = window.speechSynthesis;
    } else {
        console.warn('Text-to-speech not supported in this browser');
        if (textToSpeechBtn) {
            textToSpeechBtn.style.display = 'none';
        }
    }
}

function toggleTextToSpeech() {
    const textToSpeechBtn = document.getElementById('textToSpeechBtn');
    
    if (!ssEngine) {
        alert('Text-to-speech is not supported in your browser');
        return;
    }

    if (ssEngine.speaking) {
        // Stop current speech
        ssEngine.cancel();
        textToSpeechBtn.classList.remove('speaking');
        return;
    }

    // Get page content to read
    const content = getPageContentForSpeech();
    if (!content) {
        alert('No content available to read');
        return;
    }

    // Create speech synthesis utterance
    currentSpeech = new SpeechSynthesisUtterance(content);
    currentSpeech.rate = 0.8;
    currentSpeech.pitch = 1;
    currentSpeech.volume = 1;

    // Event listeners for speech
    currentSpeech.onstart = function() {
        textToSpeechBtn.classList.add('speaking');
    };

    currentSpeech.onend = function() {
        textToSpeechBtn.classList.remove('speaking');
    };

    currentSpeech.onerror = function() {
        textToSpeechBtn.classList.remove('speaking');
        alert('Error occurred during text-to-speech');
    };

    // Start speaking
    ssEngine.speak(currentSpeech);
}

function getPageContentForSpeech() {
    const mainContent = document.getElementById('mainContent');
    if (!mainContent) return null;

    // Get text content from main content area
    const textElements = mainContent.querySelectorAll('h1, h2, h3, p, .card-title, .card-description');
    let content = '';

    textElements.forEach(element => {
        const text = element.textContent.trim();
        if (text) {
            content += text + '. ';
        }
    });

    return content || null;
}

// Responsive behavior
function initializeResponsive() {
    // Handle window resize
    window.addEventListener('resize', function() {
        updateSidebarState();
        
        // Auto-open sidebar on desktop
        if (window.innerWidth >= 1200) {
            sidebarOpen = true;
            updateSidebarState();
        }
    });

    // Set initial state for desktop
    if (window.innerWidth >= 1200) {
        sidebarOpen = true;
        updateSidebarState();
    }
}

// Set active menu item
function setActiveMenuItem() {
    const currentPage = getCurrentPageName();
    const menuItems = document.querySelectorAll('.menu-item');
    
    menuItems.forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('data-page') === currentPage) {
            item.classList.add('active');
        }
    });
}

function getCurrentPageName() {
    const path = window.location.pathname;
    const filename = path.split('/').pop() || 'index.html';
    
    // Map filenames to page names
    const pageMap = {
        'index.html': 'home',
        'courses.html': 'courses',
        'lessons.html': 'lessons',
        'my-learning.html': 'my-learning',
        'assignments.html': 'assignments',
        'settings.html': 'settings',
        'blog.html': 'blog'
    };
    
    return pageMap[filename] || 'home';
}

// Notification functionality
function showNotifications() {
    const notifications = [
        { id: 1, message: "New course available: Advanced JavaScript", time: "2 hours ago", type: "info" },
        { id: 2, message: "Assignment due tomorrow: React Components", time: "1 day ago", type: "warning" },
        { id: 3, message: "Course completed: HTML Basics", time: "3 days ago", type: "success" }
    ];

    // Create notification modal (simplified version)
    let notificationHtml = '<div class="notifications-modal"><h3>Notifications</h3>';
    
    notifications.forEach(notification => {
        notificationHtml += `
            <div class="notification-item ${notification.type}">
                <p>${notification.message}</p>
                <small>${notification.time}</small>
            </div>
        `;
    });
    
    notificationHtml += '</div>';
    
    // For now, just show an alert (in a real app, you'd show a proper modal)
    alert('Notifications:\n\n' + notifications.map(n => `• ${n.message} (${n.time})`).join('\n'));
}

// User authentication functions
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        // Clear user session (in a real app, you'd make an API call)
        localStorage.removeItem('userToken');
        localStorage.removeItem('userData');
        
        // Redirect to login page
        window.location.href = 'login.html';
    }
}

// Form validation utilities
function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function validatePassword(password) {
    // At least 8 characters, one uppercase, one lowercase, one number
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
    return passwordRegex.test(password);
}

function showAlert(message, type = 'info') {
    // Create alert element
    const alert = document.createElement('div');
    alert.className = `alert alert-${type} fade-in`;
    alert.textContent = message;
    
    // Insert at the top of main content
    const mainContent = document.getElementById('mainContent');
    if (mainContent) {
        mainContent.insertBefore(alert, mainContent.firstChild);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (alert.parentNode) {
                alert.parentNode.removeChild(alert);
            }
        }, 5000);
    }
}

// Progress tracking utilities
function updateProgress(elementId, percentage) {
    const progressFill = document.getElementById(elementId);
    if (progressFill) {
        progressFill.style.width = percentage + '%';
    }
}

// Animation utilities
function addFadeInAnimation(element) {
    if (element) {
        element.classList.add('fade-in');
    }
}

// Page navigation utilities
function navigateToPage(url) {
    window.location.href = url;
}

// Search functionality (for future implementation)
function searchContent(query) {
    console.log('Searching for:', query);
    // This would implement search functionality across courses and content
}

// Course interaction utilities
function enrollInCourse(courseId) {
    console.log('Enrolling in course:', courseId);
    showAlert('Successfully enrolled in course!', 'success');
}

function markLessonComplete(lessonId) {
    console.log('Marking lesson complete:', lessonId);
    showAlert('Lesson marked as complete!', 'success');
}

// Initialize tooltips (if needed)
function initializeTooltips() {
    const tooltipElements = document.querySelectorAll('[title]');
    tooltipElements.forEach(element => {
        element.addEventListener('mouseenter', function() {
            // Custom tooltip implementation could go here
        });
    });
}

// Export functions for use in other files
window.SkillSpark = {
    toggleSidebar,
    closeSidebar,
    toggleTextToSpeech,
    showNotifications,
    logout,
    validateEmail,
    validatePassword,
    showAlert,
    updateProgress,
    navigateToPage,
    enrollInCourse,
    markLessonComplete
};