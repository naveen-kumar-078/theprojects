from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    ComponentViewSet, SavedBuildViewSet, get_categories,
    check_compatibility, recommend_build, analyze_build_workload, generate_pdf_report,
    api_login, api_register, api_logout, api_user_profile, api_change_password
)

router = DefaultRouter()
router.register(r'components', ComponentViewSet, basename='component')
router.register(r'saved-builds', SavedBuildViewSet, basename='savedbuild')

urlpatterns = [
    path('', include(router.urls)),
    path('categories/', get_categories, name='categories'),
    path('compatibility/check/', check_compatibility, name='check_compatibility'),
    path('recommendations/generate/', recommend_build, name='recommend_build'),
    path('builds/analyze-workload/', analyze_build_workload, name='analyze_build_workload'),
    path('reports/export-pdf/', generate_pdf_report, name='generate_pdf_report'),
    path('auth/login/', api_login, name='api_login'),
    path('auth/register/', api_register, name='api_register'),
    path('auth/logout/', api_logout, name='api_logout'),
    path('auth/profile/', api_user_profile, name='api_user_profile'),
    path('auth/change-password/', api_change_password, name='api_change_password'),
]
