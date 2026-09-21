from django.contrib import admin
from .models import Expense


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = ['date', 'category', 'description', 'amount', 'created_at']
    list_filter = ['category', 'date']
    search_fields = ['description', 'category']
    ordering = ['-date', '-created_at']
    list_editable = ['amount', 'category', 'description']
