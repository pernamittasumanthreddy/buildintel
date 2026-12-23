from rest_framework import serializers
from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True, default="")
    type_display = serializers.CharField(source="get_notification_type_display", read_only=True)

    class Meta:
        model = Notification
        fields = [
            "id", "project", "project_name", "notification_type", "type_display",
            "severity", "title", "message", "link", "is_read", "created_at",
        ]
