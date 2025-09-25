from django.db import models
from django.contrib.auth.models import AbstractUser
from django.conf import settings

# ✅ Custom User model (simpler auth for hackathon)
class User(AbstractUser):
    # optional profile info
    display_name = models.CharField(max_length=100, blank=True)
    LANGUAGE_CHOICES = [
        ('en', 'English'),
        ('es', 'Spanish'),
        ('fr', 'French'),
        ('de', 'German'),
        ('hi', 'Hindi'),
        # add more languages as needed
    ]
    language = models.CharField(
        max_length=2,
        choices=LANGUAGE_CHOICES,
        default='en'
    )
    profile_picture = models.ImageField(
        upload_to='profile_pictures/',
        blank=True,
        null=True
    )
    # enrolled_courses field is now managed via Enrollment through model

    def __str__(self):
        return self.username
    
class BlogPost(models.Model):
    title = models.CharField(max_length=200)
    content = models.TextField()
    image = models.ImageField(upload_to="blogs/images/", blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title

class Category(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True, null=True)

    def __str__(self):
        return self.name

class Course(models.Model):
    name = models.CharField(max_length=200)
    description = models.TextField()
    duration = models.CharField(max_length=100)  # e.g., "6 weeks" or "40 hours"
    requisites = models.TextField(blank=True, null=True)  # prerequisites
    created_at = models.DateTimeField(auto_now_add=True)
    category = models.ForeignKey(Category, related_name="courses", on_delete=models.SET_NULL, null=True, blank=True)  # <-- Added field
    

    def __str__(self):
        return self.name
    
class Lesson(models.Model):
    course = models.ForeignKey(Course, related_name="lessons", on_delete=models.CASCADE)
    title = models.CharField(max_length=200)
    text_content = models.TextField()
    # notes = models.TextField(blank=True, null=True)

    # image fields only
    image1 = models.ImageField(upload_to="lessons/images/", blank=True, null=True)
    image2 = models.ImageField(upload_to="lessons/images/", blank=True, null=True)
    image3 = models.ImageField(upload_to="lessons/images/", blank=True, null=True)
    image4 = models.ImageField(upload_to="lessons/images/", blank=True, null=True)
    image5 = models.ImageField(upload_to="lessons/images/", blank=True, null=True)

    def __str__(self):
        return f"{self.course.name} - {self.title}"

class Quiz(models.Model):
    course = models.ForeignKey(Course, related_name="quizzes", on_delete=models.CASCADE)
    title = models.CharField(max_length=200)

    def __str__(self):
        return f"{self.course.name} - {self.title}"
    
class QuizResult(models.Model):
    quiz = models.ForeignKey(Quiz, on_delete=models.CASCADE, related_name="results")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="quiz_results")
    score = models.FloatField()
    answers = models.JSONField(blank=True, null=True, default=dict)
    completed_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.quiz.title}: {self.score}"


class Question(models.Model):
    quiz = models.ForeignKey(Quiz, related_name="questions", on_delete=models.CASCADE)
    text = models.CharField(max_length=500)
    option1 = models.CharField(max_length=200)
    option2 = models.CharField(max_length=200)
    option3 = models.CharField(max_length=200)
    option4 = models.CharField(max_length=200)
    correct_answer = models.IntegerField(choices=[(1,"Option1"),(2,"Option2"),(3,"Option3"),(4,"Option4")])

    def __str__(self):
        return self.text

class Project(models.Model):
    course = models.OneToOneField(Course, related_name="project", on_delete=models.CASCADE)
    title = models.CharField(max_length=200)
    description = models.TextField()
    resources = models.TextField(blank=True, null=True)

    def __str__(self):
        return f"{self.course.name} Project"

class Progress(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, related_name="progress", on_delete=models.CASCADE)
    course = models.ForeignKey(Course, related_name="progress", on_delete=models.CASCADE)
    lessons_completed = models.IntegerField(default=0)
    quizzes_completed = models.IntegerField(default=0)
    project_done = models.BooleanField(default=False)
    percentage = models.FloatField(default=0.0)

    def update_progress(self):
        total_lessons = self.course.lessons.count()
        total_quizzes = self.course.quizzes.count()

        progress_points = 0
        max_points = total_lessons + total_quizzes + 1  # +1 for project

        if total_lessons > 0:
            progress_points += self.lessons_completed
        if total_quizzes > 0:
            progress_points += self.quizzes_completed
        if self.project_done:
            progress_points += 1

        self.percentage = (progress_points / max_points) * 100
        self.save()

    def __str__(self):
        return f"{self.user.username} - {self.course.name} ({self.percentage:.1f}%)"

class Enrollment(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    course = models.ForeignKey(Course, on_delete=models.CASCADE)
    enrolled_at = models.DateTimeField(auto_now_add=True)
    completed = models.BooleanField(default=False)

    @property
    def progress_percentage(self) -> int:
        """Compute progress based on completed lessons / total lessons for this course.
        Read-only and always consistent with LessonCompletion records.
        """
        total = self.course.lessons.count()
        if total == 0:
            return 0
        done = LessonCompletion.objects.filter(
            user=self.user,
            lesson__course=self.course,
        ).values('lesson').distinct().count()
        return int(round(done * 100 / total))

    def __str__(self):
        status = "completed" if self.completed else "pending"
        return f"{self.user.username} enrolled in {self.course.name} on {self.enrolled_at.date()} ({status})"

class LessonNotes(models.Model):
    """User-specific notes for each lesson"""
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="lesson_notes")
    lesson = models.ForeignKey(Lesson, on_delete=models.CASCADE, related_name="user_notes")
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ('user', 'lesson')  # One note per user per lesson
        verbose_name = 'Lesson Note'
        verbose_name_plural = 'Lesson Notes'
    
    def __str__(self):
        return f"{self.user.username} - {self.lesson.title} Notes"

class LessonCompletion(models.Model):
    """Tracks individual lesson completions by users"""
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="completed_lessons")
    lesson = models.ForeignKey(Lesson, on_delete=models.CASCADE, related_name="completions")
    completed_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ('user', 'lesson')  # A lesson can only be completed once
        verbose_name = 'Lesson Completion'
        verbose_name_plural = 'Lesson Completions'
    
    def __str__(self):
        return f"{self.user.username} completed {self.lesson.title} on {self.completed_at}"


class RecentActivity(models.Model):
    ACTIVITY_TYPES = [
        ('enroll', 'Enrolled in Course'),
        ('complete_lesson', 'Completed Lesson'),
        ('complete_quiz', 'Completed Quiz'),
        ('complete_course', 'Completed Course'),  # <-- Add this line
        ('save_notes', 'Saved Lesson Notes'),  # <-- Add this for notes activity
        # Add more as needed
    ]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    activity_type = models.CharField(max_length=32, choices=ACTIVITY_TYPES)
    description = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.get_activity_type_display()} - {self.timestamp}"
