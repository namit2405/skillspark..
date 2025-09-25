// API Configuration for Django Backend Integration
// ================================================

// Base API URL - Django development server
const API_BASE_URL = 'http://127.0.0.1:8000/api';

// API Endpoints
const API_ENDPOINTS = {
    // Authentication endpoints
    auth: {
        login: `${API_BASE_URL}/auth/login/`,
        register: `${API_BASE_URL}/auth/register/`,
        logout: `${API_BASE_URL}/auth/logout/`,
    },
    
    // User endpoints
    users: {
        list: `${API_BASE_URL}/users/`,
        detail: (id) => `${API_BASE_URL}/users/${id}/`,
        profile: `${API_BASE_URL}/users/me/`,
        enrollments: `${API_BASE_URL}/users/enrollments/`,
        settings: `${API_BASE_URL}/users/settings/`,
    },
    
    // Course endpoints
    courses: {
        list: `${API_BASE_URL}/courses/`,
        detail: (id) => `${API_BASE_URL}/courses/${id}/`,
    },
    
    // Lesson endpoints
    lessons: {
        list: `${API_BASE_URL}/lessons/`,
        detail: (id) => `${API_BASE_URL}/lessons/${id}/`,
        byCourse: (courseId) => `${API_BASE_URL}/lessons/?course=${courseId}`,
    },
    
    // Blog endpoints
    blogs: {
        list: `${API_BASE_URL}/blogs/`,
        detail: (id) => `${API_BASE_URL}/blogs/${id}/`,
    },
    
    // Quiz endpoints
    quizzes: {
        list: `${API_BASE_URL}/quizzes/`,
        detail: (id) => `${API_BASE_URL}/quizzes/${id}/`,
        byCourse: (courseId) => `${API_BASE_URL}/quizzes/?course=${courseId}`,
        my: '/api/quizzes/my/'   // example
    },

    // Quiz results endpoints
    quizResults: {
        list: `${API_BASE_URL}/quiz-results/`,
        detail: (id) => `${API_BASE_URL}/quiz-results/${id}/`,
    },
    
    // Question endpoints
    questions: {
        list: `${API_BASE_URL}/questions/`,
        detail: (id) => `${API_BASE_URL}/questions/${id}/`,
        byQuiz: (quizId) => `${API_BASE_URL}/questions/?quiz=${quizId}`,
    },
    
    // Project endpoints
    projects: {
        list: `${API_BASE_URL}/projects/`,
        detail: (id) => `${API_BASE_URL}/projects/${id}/`,
        byCourse: (courseId) => `${API_BASE_URL}/projects/?course=${courseId}`,
    },
    
    // Progress endpoints
    progress: {
        list: `${API_BASE_URL}/progress/`,
        detail: (id) => `${API_BASE_URL}/progress/${id}/`,
        byUser: (userId) => `${API_BASE_URL}/progress/?user=${userId}`,
    },

    activities: {
        list: `${API_BASE_URL}/activities/`
    },
    
    // Enrollment endpoints
    enrollments: {
        list: `${API_BASE_URL}/enrollments/`,
        detail: (id) => `${API_BASE_URL}/enrollments/${id}/`,
        enroll: (courseId) => `${API_BASE_URL}/courses/${courseId}/enroll/`,
    },
    
    // Download endpoints
    downloads: {
        course: (courseId) => `${API_BASE_URL}/courses/${courseId}/download/`,
        lesson: (lessonId) => `${API_BASE_URL}/lessons/${lessonId}/download/`,
        courseContent: (courseId) => `${API_BASE_URL}/courses/${courseId}/content/`,
        lessonContent: (lessonId) => `${API_BASE_URL}/lessons/${lessonId}/content/`,
        media: (mediaId) => `${API_BASE_URL}/media/${mediaId}/`,
    }
};

// HTTP Request Helper Functions
// =============================

// Get authentication token from localStorage
function getAuthToken() {
    return localStorage.getItem('edubridge_token');
}

// Set authentication token in localStorage
function setAuthToken(token) {
    localStorage.setItem('edubridge_token', token);
}

// Remove authentication token from localStorage
function removeAuthToken() {
    localStorage.removeItem('edubridge_token');
}

// Check if user is authenticated
function isAuthenticated() {
    return getAuthToken() !== null;
}

// Get default headers with authentication
function getHeaders(includeAuth = true) {
    const headers = {
        'Content-Type': 'application/json',
    };
    
    if (includeAuth && isAuthenticated()) {
        headers['Authorization'] = `Token ${getAuthToken()}`;
    }
    
    return headers;
}

// Generic API request function
async function apiRequest(url, options = {}) {
    const defaultOptions = {
        headers: getHeaders(options.includeAuth !== false),
        ...options
    };
    
    try {
        const response = await fetch(url, defaultOptions);
        
        // Handle different response types
        if (!response.ok) {
            const errorData = await response.text();
            throw new Error(`API Error: ${response.status} - ${errorData}`);
        }
        
        // Try to parse as JSON, fallback to text
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
            return await response.json();
        } else {
            return await response.text();
        }
        
    } catch (error) {
        console.error('API Request Error:', error);
        throw error;
    }
}

// Specific API methods
// ===================

const API = {
    // Authentication methods
    auth: {
        async login(username, password) {
            const response = await apiRequest(API_ENDPOINTS.auth.login, {
                method: 'POST',
                body: JSON.stringify({ username, password }),
                includeAuth: false
            });
            
            if (response.token) {
                setAuthToken(response.token);
            }
            
            return response;
        },
        
        async register(userData) {
            const response = await apiRequest(API_ENDPOINTS.auth.register, {
                method: 'POST',
                body: JSON.stringify(userData),
                includeAuth: false
            });
            
            return response;
        },
        
        async logout() {
            try {
                await apiRequest(API_ENDPOINTS.auth.logout, {
                    method: 'POST'
                });
            } finally {
                removeAuthToken();
            }
        }
    },
    
    // Course methods
    courses: {
        async getAll() {
            return await apiRequest(API_ENDPOINTS.courses.list);
        },
        
        async getById(id) {
            return await apiRequest(API_ENDPOINTS.courses.detail(id));
        }
    },
    
    // Lesson methods
    lessons: {
        async getAll() {
            return await apiRequest(API_ENDPOINTS.lessons.list);
        },
        
        async getById(id) {
            return await apiRequest(API_ENDPOINTS.lessons.detail(id));
        },
        
        async getByCourse(courseId) {
            return await apiRequest(API_ENDPOINTS.lessons.byCourse(courseId));
        }
    },
    
    // Blog methods
    blogs: {
        async getAll() {
            return await apiRequest(API_ENDPOINTS.blogs.list);
        },
        
        async getById(id) {
            return await apiRequest(API_ENDPOINTS.blogs.detail(id));
        }
    },
    
    // Quiz methods
    quizzes: {
        async getAll() {
            return await apiRequest(API_ENDPOINTS.quizzes.list);
        },
        
        async getById(id) {
            return await apiRequest(API_ENDPOINTS.quizzes.detail(id));
        },
        
        async getByCourse(courseId) {
            return await apiRequest(API_ENDPOINTS.quizzes.byCourse(courseId));
        },

        async getMine() {
        return await apiRequest(API_ENDPOINTS.quizzes.my);
        }

    },

    // Quiz Results methods
    quizResults: {
        async getAll() {
            return await apiRequest(API_ENDPOINTS.quizResults.list);
        },
        async create(result) {
            return await apiRequest(API_ENDPOINTS.quizResults.list, {
                method: 'POST',
                body: JSON.stringify(result)
            });
        },
        async getById(id) {
            return await apiRequest(API_ENDPOINTS.quizResults.detail(id));
        },
        async getByQuiz(quizId) {
            return await apiRequest(`${API_ENDPOINTS.quizResults.list}by_quiz/?quiz=${quizId}`);
        }
    },

    users: {
        async getProfile() {
            return await apiRequest(API_ENDPOINTS.users.profile);
        },
        async getById(id) {
            return await apiRequest(API_ENDPOINTS.users.detail(id));
        },
        async updateProfile(profileData) {
            return await apiRequest(API_ENDPOINTS.users.profile, {
                method: 'PATCH',
                body: JSON.stringify(profileData)
            });
        },
        async getEnrollments() {
            return await apiRequest(API_ENDPOINTS.users.enrollments);
        },
        async getSettings() {
            return await apiRequest(API_ENDPOINTS.users.settings);
        },
        async updateSettings(settingsData) {
            return await apiRequest(API_ENDPOINTS.users.settings, {
                method: 'PATCH',
                body: JSON.stringify(settingsData)
            });
        }
    },
    
    // Progress methods
    progress: {
        async getAll() {
            return await apiRequest(API_ENDPOINTS.progress.list);
        },
        
        async getByUser(userId) {
            return await apiRequest(API_ENDPOINTS.progress.byUser(userId));
        }
    },

    activities: {
        async getAll() {
            return await apiRequest(API_ENDPOINTS.activities.list);
        }
    },
    
    // Enrollment methods
    enrollments: {
        async getAll() {
            return await apiRequest(API_ENDPOINTS.enrollments.list);
        },
        async enroll(courseId) {
            return await apiRequest(API_ENDPOINTS.enrollments.enroll(courseId), {
                method: 'POST'
            });
        },
        async getById(id) {
            return await apiRequest(API_ENDPOINTS.enrollments.detail(id));
        }
    },
    
    // Download methods
    downloads: {
        async getCoursePackage(courseId) {
            return await apiRequest(API_ENDPOINTS.downloads.course(courseId));
        },
        async getLessonPackage(lessonId) {
            return await apiRequest(API_ENDPOINTS.downloads.lesson(lessonId));
        },
        async getCourseContent(courseId) {
            return await apiRequest(API_ENDPOINTS.downloads.courseContent(courseId));
        },
        async getLessonContent(lessonId) {
            return await apiRequest(API_ENDPOINTS.downloads.lessonContent(lessonId));
        },
        async getMediaFile(mediaId) {
            const response = await fetch(API_ENDPOINTS.downloads.media(mediaId), {
                headers: getHeaders()
            });
            if (!response.ok) {
                throw new Error(`Failed to download media: ${response.statusText}`);
            }
            return response.blob();
        }
    }
};

if (typeof window !== 'undefined') {
    window.API = API;
    window.API_ENDPOINTS = API_ENDPOINTS;
    window.isAuthenticated = isAuthenticated;
    window.getAuthToken = getAuthToken;
}
