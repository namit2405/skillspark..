from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from rest_framework.authtoken.models import Token
from core.models import Course, Lesson, Quiz, Question, Project, Progress

User = get_user_model()

class Command(BaseCommand):
    help = 'Create sample data for SkillSpark platform'

    def handle(self, *args, **options):
        self.stdout.write(self.style.SUCCESS('Creating sample data...'))
        
        # Create sample users (besides your existing admin)
        users = [
            {'username': 'student1', 'email': 'student1@example.com', 'password': 'testpass123', 'display_name': 'John Doe'},
            {'username': 'student2', 'email': 'student2@example.com', 'password': 'testpass123', 'display_name': 'Jane Smith'},
            {'username': 'student3', 'email': 'student3@example.com', 'password': 'testpass123', 'display_name': 'Mike Johnson'},
        ]
        
        created_users = []
        for user_data in users:
            user, created = User.objects.get_or_create(
                username=user_data['username'],
                defaults={
                    'email': user_data['email'],
                    'display_name': user_data['display_name']
                }
            )
            if created:
                user.set_password(user_data['password'])
                user.save()
                # Create auth token for each user
                Token.objects.get_or_create(user=user)
                self.stdout.write(f'Created user: {user.username}')
            created_users.append(user)
        
        # Get your admin user and create token if doesn't exist
        try:
            admin_user = User.objects.get(username='NamitJain')
            Token.objects.get_or_create(user=admin_user)
            created_users.append(admin_user)
            self.stdout.write(f'Found admin user: {admin_user.username}')
        except User.DoesNotExist:
            self.stdout.write(self.style.WARNING('Admin user NamitJain not found'))

        # Create 5 sample courses
        courses_data = [
            {
                'name': 'JavaScript Fundamentals',
                'description': 'Learn the basics of JavaScript programming including variables, functions, objects, and DOM manipulation.',
                'duration': '6 weeks',
                'requisites': 'Basic HTML/CSS knowledge'
            },
            {
                'name': 'React Development',
                'description': 'Build modern web applications with React.js. Learn components, hooks, state management, and routing.',
                'duration': '8 weeks', 
                'requisites': 'JavaScript fundamentals'
            },
            {
                'name': 'CSS Mastery',
                'description': 'Master CSS styling, layouts, animations, and responsive design principles.',
                'duration': '4 weeks',
                'requisites': 'Basic HTML knowledge'
            },
            {
                'name': 'Python Programming',
                'description': 'Learn Python from scratch including data structures, functions, OOP, and popular libraries.',
                'duration': '10 weeks',
                'requisites': 'No programming experience required'
            },
            {
                'name': 'Web Design Principles',
                'description': 'Learn UI/UX design principles, color theory, typography, and modern design tools.',
                'duration': '5 weeks',
                'requisites': 'Basic computer skills'
            }
        ]

        created_courses = []
        for course_data in courses_data:
            course, created = Course.objects.get_or_create(
                name=course_data['name'],
                defaults=course_data
            )
            if created:
                self.stdout.write(f'Created course: {course.name}')
            created_courses.append(course)

        # Create lessons for each course
        for i, course in enumerate(created_courses):
            lesson_count = 5 + i  # Varying number of lessons per course
            for j in range(lesson_count):
                lesson_data = {
                    'course': course,
                    'title': f'Lesson {j+1}: {course.name} Basics {"Advanced" if j > 2 else "Introduction"}',
                    'text_content': f'''
                    Welcome to Lesson {j+1} of {course.name}!
                    
                    In this lesson, you will learn:
                    • Key concept {j+1} of {course.name.split()[0]}
                    • Practical applications and examples
                    • Hands-on exercises and projects
                    • Best practices and common pitfalls to avoid
                    
                    This lesson builds upon previous concepts and prepares you for the next level.
                    Make sure to complete the practice exercises before moving on.
                    '''
                }
                
                lesson, created = Lesson.objects.get_or_create(
                    course=course,
                    title=lesson_data['title'],
                    defaults=lesson_data
                )

        # Create quizzes and questions for each course
        for course in created_courses:
            quiz, created = Quiz.objects.get_or_create(
                course=course,
                title=f'{course.name} Assessment Quiz',
            )
            
            if created:
                # Create 5 questions per quiz
                questions_data = [
                    {
                        'text': f'What is the main focus of {course.name}?',
                        'option1': 'Basic concepts',
                        'option2': 'Advanced techniques', 
                        'option3': 'Practical application',
                        'option4': 'All of the above',
                        'correct_answer': 4
                    },
                    {
                        'text': f'Which prerequisite is most important for {course.name}?',
                        'option1': course.requisites if course.requisites else 'No prerequisites',
                        'option2': 'Years of experience',
                        'option3': 'Advanced degree',
                        'option4': 'Expensive tools',
                        'correct_answer': 1
                    },
                    {
                        'text': f'How long does the {course.name} course take?',
                        'option1': '2 weeks',
                        'option2': course.duration,
                        'option3': '1 year',
                        'option4': '6 months',
                        'correct_answer': 2
                    },
                    {
                        'text': f'What type of skills will you gain from {course.name}?',
                        'option1': 'Theoretical knowledge only',
                        'option2': 'Practical, hands-on skills',
                        'option3': 'Memorization skills',
                        'option4': 'None of the above',
                        'correct_answer': 2
                    },
                    {
                        'text': f'Who would benefit most from {course.name}?',
                        'option1': 'Complete beginners only',
                        'option2': 'Experts only',
                        'option3': 'Anyone wanting to learn',
                        'option4': 'No one',
                        'correct_answer': 3
                    }
                ]
                
                for q_data in questions_data:
                    Question.objects.get_or_create(
                        quiz=quiz,
                        text=q_data['text'],
                        defaults=q_data
                    )

        # Create projects for each course
        for course in created_courses:
            project_data = {
                'course': course,
                'title': f'{course.name} Final Project',
                'description': f'''
                Complete a comprehensive project demonstrating your {course.name} skills.
                
                Project Requirements:
                • Apply key concepts learned throughout the course
                • Create a functional application or demonstration
                • Document your code and approach
                • Present your solution with explanations
                
                This project will showcase your understanding and ability to apply {course.name} in real-world scenarios.
                ''',
                'resources': f'''
                Helpful resources for your {course.name} project:
                • Course materials and lessons
                • Online documentation and tutorials
                • Community forums and support
                • Sample code and examples
                • Best practices guides
                '''
            }
            
            Project.objects.get_or_create(
                course=course,
                defaults=project_data
            )

        # Create progress records for users
        for user in created_users:
            for i, course in enumerate(created_courses):
                # Create varying progress levels
                lessons_total = course.lessons.count()
                quizzes_total = course.quizzes.count()
                
                # Simulate different completion levels
                completion_factor = (i + 1) / len(created_courses)  # Different progress per course
                lessons_completed = int(lessons_total * completion_factor)
                quizzes_completed = int(quizzes_total * completion_factor)
                project_done = completion_factor > 0.8  # Project done if >80% complete
                
                progress, created = Progress.objects.get_or_create(
                    user=user,
                    course=course,
                    defaults={
                        'lessons_completed': lessons_completed,
                        'quizzes_completed': quizzes_completed,
                        'project_done': project_done
                    }
                )
                
                if created:
                    progress.update_progress()  # Calculate percentage
                    self.stdout.write(f'Created progress for {user.username} in {course.name}: {progress.percentage:.1f}%')

        self.stdout.write(
            self.style.SUCCESS(
                f'\nSample data created successfully!\n'
                f'• Users: {len(created_users)}\n'
                f'• Courses: {len(created_courses)}\n'
                f'• Lessons: {sum(course.lessons.count() for course in created_courses)}\n'
                f'• Quizzes: {len(created_courses)}\n'
                f'• Questions: {len(created_courses) * 5}\n'
                f'• Projects: {len(created_courses)}\n'
                f'• Progress records: {len(created_users) * len(created_courses)}\n'
            )
        )
        
        self.stdout.write(self.style.SUCCESS('\nTest user credentials:'))
        for user_data in users:
            self.stdout.write(f'Username: {user_data["username"]}, Password: {user_data["password"]}')