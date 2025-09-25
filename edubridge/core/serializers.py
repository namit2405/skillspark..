from rest_framework import serializers
from .models import (
    User, BlogPost, Course, Lesson, LessonNotes, LessonCompletion,
    Quiz, Question, Project, Progress, Enrollment, RecentActivity, Category, QuizResult
)
# ---------- Course (Basic for Enrollment) ----------
class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "description"]

class CourseBasicSerializer(serializers.ModelSerializer):
    class Meta:
        model = Course
        fields = ["id", "name", "description", "duration"]

# ---------- Enrollment ----------
class EnrollmentSerializer(serializers.ModelSerializer):
    course = CourseBasicSerializer(read_only=True)
    course_id = serializers.PrimaryKeyRelatedField(source='course', read_only=True)
    enrolled_at = serializers.DateTimeField(format="%Y-%m-%d %H:%M:%S", read_only=True)
    completed = serializers.BooleanField()
    progress_percentage = serializers.SerializerMethodField()
    enrollment_id = serializers.IntegerField(source='id', read_only=True)

    class Meta:
        model = Enrollment
        fields = ['enrollment_id', "course", "course_id", "enrolled_at", "completed", "progress_percentage"]
        
    def get_progress_percentage(self, obj):
        # Compute from lessons via model property (completed lessons / total lessons)
        try:
            return int(obj.progress_percentage)
        except Exception:
            return 0

from .models import User

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'display_name', 'language']

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            password=validated_data['password'],
            display_name=validated_data.get('display_name', ''),
            language=validated_data.get('language', 'en'),
        )
        return user

# ---------- Progress ----------
class ProgressSerializer(serializers.ModelSerializer):
    user = serializers.StringRelatedField(read_only=True)
    course = serializers.StringRelatedField(read_only=True)

    class Meta:
        model = Progress
        fields = ["id", "user", "course",
                  "lessons_completed", "quizzes_completed",
                  "project_done", "percentage"]

# ---------- User ----------
from datetime import datetime

class UserSerializer(serializers.ModelSerializer):
    enrollments = EnrollmentSerializer(many=True, source="enrollment_set", read_only=True)
    courses_enrolled_count = serializers.SerializerMethodField()
    courses_enrolled_this_month = serializers.SerializerMethodField()
    progress = ProgressSerializer(many=True, read_only=True)
    completion_rate = serializers.SerializerMethodField()
    active_courses_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "display_name", "language", "profile_picture",
            "enrollments", "courses_enrolled_count", "courses_enrolled_this_month", "completion_rate", "progress", "active_courses_count",
        ]
    def get_completion_rate(self, obj):
        total = obj.enrollment_set.count()
        if total == 0:
            return 0.0
        completed = obj.enrollment_set.filter(completed=True).count()
        return round((completed / total) * 100, 2)

    def get_courses_enrolled_count(self, obj):
        return obj.enrollment_set.count()

    def get_courses_enrolled_this_month(self, obj):
        now = datetime.now()
        return obj.enrollment_set.filter(
            enrolled_at__year=now.year,
            enrolled_at__month=now.month
        ).count()

    def get_active_courses_count(self, obj):
        return obj.enrollment_set.filter(completed=False).count()


# ---------- Blog ----------
class BlogPostSerializer(serializers.ModelSerializer):
    class Meta:
        model = BlogPost
        fields = ["id", "title", "content", "image", "created_at"]


# ---------- Lesson Notes ----------
class LessonNotesSerializer(serializers.ModelSerializer):
    lesson_title = serializers.CharField(source='lesson.title', read_only=True)
    course_name = serializers.CharField(source='lesson.course.name', read_only=True)
    
    class Meta:
        model = LessonNotes
        fields = ['id', 'lesson', 'notes', 'created_at', 'updated_at', 'lesson_title', 'course_name']
        read_only_fields = ['created_at', 'updated_at']


# ---------- Lesson Completion ----------
class LessonCompletionSerializer(serializers.ModelSerializer):
    lesson_title = serializers.CharField(source='lesson.title', read_only=True)
    course_name = serializers.CharField(source='lesson.course.name', read_only=True)
    course_id = serializers.IntegerField(source='lesson.course.id', read_only=True)
    
    class Meta:
        model = LessonCompletion
        fields = ['id', 'lesson', 'completed_at', 'lesson_title', 'course_name', 'course_id']
        read_only_fields = ['completed_at']

# ---------- Course-related ----------
class LessonSerializer(serializers.ModelSerializer):
    course_name = serializers.CharField(source='course.name', read_only=True)
    course_id = serializers.IntegerField(source='course.id', read_only=True)
    user_notes = serializers.SerializerMethodField()
    is_completed = serializers.SerializerMethodField()
    completed_at = serializers.SerializerMethodField()
    
    class Meta:
        model = Lesson
        fields = ['id', 'title', 'text_content', 
                 'image1', 'image2', 'image3', 'image4', 'image5', 'course', 
                 'course_name', 'course_id', 'user_notes', 'is_completed', 'completed_at']
    
    def get_user_notes(self, obj):
        """Get notes for current user for this lesson"""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            try:
                notes = LessonNotes.objects.get(user=request.user, lesson=obj)
                return notes.notes
            except LessonNotes.DoesNotExist:
                return ""
        return ""
    
    def get_is_completed(self, obj):
        """Check if lesson is completed by current user"""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return LessonCompletion.objects.filter(user=request.user, lesson=obj).exists()
        return False
    
    def get_completed_at(self, obj):
        """Get completion timestamp for current user"""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            completion = LessonCompletion.objects.filter(user=request.user, lesson=obj).first()
            return completion.completed_at if completion else None
        return None


class QuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Question
        fields = ["id", "text", "option1", "option2", "option3", "option4", "correct_answer"]


class QuizSerializer(serializers.ModelSerializer):
    questions = QuestionSerializer(many=True, read_only=True)

    class Meta:
        model = Quiz
        fields = ["id", "title", "course", "questions"]


class QuizResultSerializer(serializers.ModelSerializer):
    quiz_id = serializers.IntegerField(source='quiz.id', read_only=True)
    quiz_title = serializers.CharField(source='quiz.title', read_only=True)
    course_id = serializers.IntegerField(source='quiz.course.id', read_only=True)
    course_name = serializers.CharField(source='quiz.course.name', read_only=True)

    class Meta:
        model = QuizResult
        fields = ["id", "quiz", "score", "answers", "completed_at", "quiz_id", "quiz_title", "course_id", "course_name"]
        read_only_fields = ["completed_at"]


class ProjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Project
        fields = ["id", "title", "description", "resources", "course"]


# Nested serializer to return full course details with lessons/quizzes/project
class CourseDetailSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    lessons = LessonSerializer(many=True, read_only=True)
    quizzes = QuizSerializer(many=True, read_only=True)
    project = ProjectSerializer(read_only=True)
    enrollments = EnrollmentSerializer(many=True, source="enrollment_set", read_only=True)

    class Meta:
        model = Course
        fields = ["id", "name", "description", "duration", "requisites", "created_at",
            "category", "lessons", "quizzes", "project", "enrollments"]


class CourseListSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    class Meta:
        model = Course
        fields = ["id", "name", "description", "duration", "category"]  # lighter for list endpoints



class RecentActivitySerializer(serializers.ModelSerializer):
    class Meta:
        model = RecentActivity
        fields = ['id', 'activity_type', 'description', 'timestamp']
        
