from rest_framework import serializers
from .models import Component, SavedBuild
from django.contrib.auth.models import User

class ComponentSerializer(serializers.ModelSerializer):
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    
    class Meta:
        model = Component
        fields = '__all__'

class SavedBuildSerializer(serializers.ModelSerializer):
    components_detail = ComponentSerializer(source='components', many=True, read_only=True)
    component_ids = serializers.PrimaryKeyRelatedField(
        many=True, queryset=Component.objects.all(), write_only=True, source='components', required=False
    )

    class Meta:
        model = SavedBuild
        fields = ['id', 'user', 'title', 'purpose', 'total_price', 'components', 'components_detail', 'component_ids', 'notes', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']
        extra_kwargs = {
            'components': {'required': False}
        }

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name']
