# SkillSpark Education Platform

## Frontend + Django Backend Integration

This project combines a responsive HTML/CSS/JavaScript frontend with a Django REST API backend to create a complete educational platform.

### 🚀 Quick Start

#### Prerequisites
- Python 3.8+ 
- Django 5.2+
- Modern web browser

#### Backend Setup (Django)
The Django backend is located at `E:\Edubridge\`

1. **Start the Django server:**
   ```bash
   cd E:\Edubridge
   python edubridge\manage.py runserver 8000
   ```

2. **Admin Access:**
   - Username: `admin`
   - Password: `admin123`
   - Admin panel: http://127.0.0.1:8000/admin/

#### Frontend Setup
The frontend is located at `E:\SkillSparkEdu\`

1. **Open any HTML file in a web browser or serve with Live Server**
2. **Test the integration:** Open `test-integration.html` to verify the connection

### 📁 Project Structure

```
SkillSparkEdu/
├── index.html              # Main dashboard
├── login.html              # User authentication
├── register.html           # User registration
├── courses.html            # Course catalog (connected to Django API)
├── lessons.html            # Lesson viewer (connected to Django API)
├── blog.html               # Blog posts (connected to Django API)
├── my-learning.html        # User progress dashboard (connected to Django API)
├── api-config.js           # API configuration and helper functions
├── script.js               # Core frontend functionality
├── styles.css              # Main stylesheet
└── test-integration.html   # Integration testing page
```

### 🔗 API Integration

The frontend connects to the Django backend through the following endpoints:

- **Authentication:**
  - `POST /api/auth/login/` - User login
  - `POST /api/auth/register/` - User registration
  - `POST /api/auth/logout/` - User logout

- **Courses:**
  - `GET /api/courses/` - List all courses
  - `GET /api/courses/{id}/` - Get specific course

- **Lessons:**
  - `GET /api/lessons/` - List all lessons
  - `GET /api/lessons/{id}/` - Get specific lesson
  - `GET /api/lessons/?course={id}` - Get lessons for a course

- **Blog Posts:**
  - `GET /api/blogs/` - List all blog posts
  - `GET /api/blogs/{id}/` - Get specific blog post

- **Progress:**
  - `GET /api/progress/` - Get user progress (requires authentication)

### 🧪 Testing the Integration

1. **Open `test-integration.html`** in your browser
2. **Test the connection** - should show green checkmark if Django is running
3. **Test login** with admin credentials (admin/admin123)
4. **Test each API endpoint** using the provided buttons

### 🎯 Features

#### Frontend Features:
- ✅ Responsive design for mobile and desktop
- ✅ User authentication (login/register)
- ✅ Course browsing with search functionality
- ✅ Interactive lesson player with modal views
- ✅ Blog with full-text reading
- ✅ Personal learning dashboard with progress tracking
- ✅ Text-to-speech functionality
- ✅ Accessibility features

#### Backend Features:
- ✅ RESTful API with Django REST Framework
- ✅ Token-based authentication
- ✅ CORS enabled for frontend integration
- ✅ Admin interface for content management
- ✅ User progress tracking
- ✅ Course and lesson management
- ✅ Blog post system

### 📊 Sample Data

The backend includes sample data:
- **9 courses** including JavaScript, Python, React, etc.
- **40+ lessons** with content and multimedia support
- **3 blog posts** with full content
- **Progress records** for the admin user

### 🔐 Authentication

#### Default Test Account:
- **Username:** admin
- **Password:** admin123

#### Creating New Users:
- Use the registration form at `register.html`
- Or create via Django admin at http://127.0.0.1:8000/admin/

### 💡 Usage Instructions

1. **Start the Django backend** (see Backend Setup above)
2. **Open `index.html`** in your browser
3. **Register a new account** or **login with admin credentials**
4. **Explore courses** - click "Enroll" to start learning
5. **View lessons** - interactive content with videos and images
6. **Check progress** - visit "My Learning" to see your progress
7. **Read blog posts** - stay updated with the latest content

### 🛠️ Customization

#### Adding New Content:
- Use the Django admin panel at http://127.0.0.1:8000/admin/
- Create new courses, lessons, and blog posts
- User progress is tracked automatically

#### Styling Changes:
- Modify `styles.css` for visual customization
- All pages use the same stylesheet for consistency

#### API Configuration:
- Update `api-config.js` to change API endpoints or add new functionality
- Base URL is configured as `http://127.0.0.1:8000/api`

### 🐛 Troubleshooting

#### Common Issues:

1. **"Cannot connect to Django backend"**
   - Ensure Django server is running: `python manage.py runserver 8000`
   - Check if port 8000 is available

2. **CORS errors**
   - Django settings include CORS configuration
   - If issues persist, check `CORS_ALLOWED_ORIGINS` in Django settings

3. **Authentication not working**
   - Clear browser localStorage: `localStorage.clear()`
   - Check Django logs for errors

4. **No data showing**
   - Run `python add_sample_data.py` to add sample content
   - Check Django admin to verify data exists

### 🚀 Next Steps

This integration provides a solid foundation for an educational platform. Consider adding:

- Video streaming integration
- Quiz system with scoring
- Discussion forums
- Email notifications
- Payment processing for premium courses
- Mobile app using React Native or Flutter

### 📞 Support

For technical issues or questions about this integration, check the Django logs and browser developer console for error messages.