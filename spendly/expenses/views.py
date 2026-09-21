from django.shortcuts import render, redirect, get_object_or_404
from django.contrib import messages
from django.utils import timezone
from django.db.models import Sum, Count, Q
from datetime import timedelta
from .models import Expense
from .forms import ExpenseForm


def dashboard(request):
    today = timezone.now().date()
    week_start = today - timedelta(days=today.weekday())
    month_start = today.replace(day=1)

    today_total = Expense.objects.filter(date=today).aggregate(total=Sum('amount'))['total'] or 0
    week_total = Expense.objects.filter(date__gte=week_start, date__lte=today).aggregate(total=Sum('amount'))['total'] or 0
    month_total = Expense.objects.filter(date__gte=month_start, date__lte=today).aggregate(total=Sum('amount'))['total'] or 0
    total_expenses = Expense.objects.count()

    recent_expenses = Expense.objects.all()[:5]

    category_data = Expense.objects.filter(date__gte=month_start, date__lte=today) \
        .values('category') \
        .annotate(total=Sum('amount')) \
        .order_by('-total')

    max_category_total = 0
    if category_data:
        max_category_total = max(cat['total'] for cat in category_data)

    highest_category = None
    highest_amount = 0
    if category_data:
        highest_category = category_data[0]['category']
        highest_amount = category_data[0]['total']

    avg_expense = 0
    if total_expenses > 0:
        total_all = Expense.objects.aggregate(total=Sum('amount'))['total'] or 0
        avg_expense = total_all / total_expenses

    context = {
        'today_total': today_total,
        'week_total': week_total,
        'month_total': month_total,
        'total_expenses': total_expenses,
        'recent_expenses': recent_expenses,
        'category_data': category_data,
        'max_category_total': max_category_total,
        'highest_category': highest_category,
        'highest_amount': highest_amount,
        'avg_expense': avg_expense,
        'today': today,
    }
    return render(request, 'expenses/dashboard.html', context)


def expense_list(request):
    expenses = Expense.objects.all()

    search_query = request.GET.get('search', '').strip()
    category_filter = request.GET.get('category', '')
    date_filter = request.GET.get('date', '')
    today = timezone.now().date()

    if search_query:
        expenses = expenses.filter(
            Q(description__icontains=search_query) |
            Q(category__icontains=search_query)
        )

    if category_filter:
        expenses = expenses.filter(category=category_filter)

    if date_filter == 'today':
        expenses = expenses.filter(date=today)
    elif date_filter == 'week':
        week_start = today - timedelta(days=today.weekday())
        expenses = expenses.filter(date__gte=week_start, date__lte=today)
    elif date_filter == 'month':
        month_start = today.replace(day=1)
        expenses = expenses.filter(date__gte=month_start, date__lte=today)

    context = {
        'expenses': expenses,
        'search_query': search_query,
        'category_filter': category_filter,
        'date_filter': date_filter,
    }
    return render(request, 'expenses/expense_list.html', context)


def add_expense(request):
    if request.method == 'POST':
        form = ExpenseForm(request.POST)
        if form.is_valid():
            form.save()
            messages.success(request, 'Expense added successfully!')
            return redirect('expense_list')
    else:
        form = ExpenseForm(initial={'date': timezone.now().date()})

    context = {'form': form, 'title': 'Add Expense'}
    return render(request, 'expenses/expense_form.html', context)


def edit_expense(request, pk):
    expense = get_object_or_404(Expense, pk=pk)
    if request.method == 'POST':
        form = ExpenseForm(request.POST, instance=expense)
        if form.is_valid():
            form.save()
            messages.success(request, 'Expense updated successfully!')
            return redirect('expense_list')
    else:
        form = ExpenseForm(instance=expense)

    context = {'form': form, 'title': 'Edit Expense', 'expense': expense}
    return render(request, 'expenses/expense_form.html', context)


def delete_expense(request, pk):
    expense = get_object_or_404(Expense, pk=pk)
    if request.method == 'POST':
        expense.delete()
        messages.success(request, 'Expense deleted successfully!')
        return redirect('expense_list')
    context = {'expense': expense}
    return render(request, 'expenses/expense_confirm_delete.html', context)
