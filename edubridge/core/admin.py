from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.utils.translation import gettext_lazy as _
from .models import (
    User, BlogPost, Course, Lesson,
    Quiz, Question, Project, Progress, Enrollment, Category
)
# -----------------------------
#  Enrollment Inline
# -----------------------------

class EnrollmentInline(admin.TabularInline):
    model = Enrollment
    extra = 1
    fields = ("course", "enrolled_at", "completed")
    readonly_fields = ("enrolled_at",)


# -----------------------------
#  Custom User
# -----------------------------
@admin.register(User)
class CustomUserAdmin(BaseUserAdmin):
    fieldsets = (
        (None, {"fields": ("username", "password")}),
        ("Personal info", {"fields": ("first_name", "last_name", "email", "display_name", "language", "profile_picture")}),
        ("Permissions", {"fields": ("is_active", "is_staff", "is_superuser", "groups", "user_permissions")}),
        ("Important dates", {"fields": ("last_login", "date_joined")}),
    )
    list_display = ("username", "email", "display_name", "language", "profile_picture", "is_staff")
    search_fields = ("username", "email", "display_name")
    ordering = ("username",)
    inlines = [EnrollmentInline]

# -----------------------------
#  Blog
# -----------------------------
@admin.register(BlogPost)
class BlogPostAdmin(admin.ModelAdmin):
    list_display = ("title", "created_at")
    search_fields = ("title",)
    list_filter = ("created_at",)

# -----------------------------
#  Lessons inline (for Course)
# -----------------------------
class LessonInline(admin.TabularInline):
    model = Lesson
    extra = 1

#  Quiz inline (for Course)
class QuizInline(admin.TabularInline):
    model = Quiz
    extra = 1

#  Project inline (for Course)
class ProjectInline(admin.StackedInline):
    model = Project
    extra = 0
    max_num = 1

@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ("name", "duration", "requisites", "category")
    search_fields = ("name", "description")
    list_filter = ("category",)
    inlines = [LessonInline, QuizInline, ProjectInline]

# -----------------------------
#  Lesson
# -----------------------------
@admin.register(Lesson)
class LessonAdmin(admin.ModelAdmin):
    list_display = ("title", "course")
    search_fields = ("title", "course__name")
    list_filter = ("course",)

# -----------------------------
#  Quiz & Questions
# -----------------------------
class QuestionInline(admin.TabularInline):
    model = Question
    extra = 2

@admin.register(Quiz)
class QuizAdmin(admin.ModelAdmin):
    list_display = ("title", "course")
    search_fields = ("title", "course__name")
    list_filter = ("course",)
    inlines = [QuestionInline]

@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ("text", "quiz", "correct_answer")
    search_fields = ("text", "quiz__title")
    list_filter = ("quiz",)

# -----------------------------
#  Project
# -----------------------------
@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ("title", "course")
    search_fields = ("title", "course__name")

# -----------------------------
#  Progress
# -----------------------------
@admin.register(Progress)
class ProgressAdmin(admin.ModelAdmin):
    list_display = ("user", "course", "lessons_completed",
                    "quizzes_completed", "project_done", "percentage")
    list_filter = ("course", "project_done")
    search_fields = ("user__username", "course__name")

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "description")
    search_fields = ("name",)