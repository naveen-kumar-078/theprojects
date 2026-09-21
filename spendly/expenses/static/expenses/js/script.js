/**
 * Spendly - Personal Daily Expense Tracker
 * Vanilla JavaScript for client-side functionality
 */

document.addEventListener('DOMContentLoaded', function() {
    initMobileNav();
    initDeleteConfirmation();
    initFormValidation();
    initAutoHideAlerts();
});

/**
 * Mobile Navigation Toggle
 */
function initMobileNav() {
    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');

    if (!navToggle || !navMenu) return;

    navToggle.addEventListener('click', function() {
        navMenu.classList.toggle('active');
    });

    document.addEventListener('click', function(event) {
        if (!navToggle.contains(event.target) && !navMenu.contains(event.target)) {
            navMenu.classList.remove('active');
        }
    });
}

/**
 * Delete Confirmation Dialog
 */
function initDeleteConfirmation() {
    const deleteButtons = document.querySelectorAll('.btn-danger');

    deleteButtons.forEach(function(button) {
        button.addEventListener('click', function(event) {
            if (this.closest('form')) return;

            const confirmed = confirm('Are you sure you want to delete this expense?');
            if (!confirmed) {
                event.preventDefault();
            }
        });
    });

    const deleteForms = document.querySelectorAll('form[action*="delete"]');

    deleteForms.forEach(function(form) {
        form.addEventListener('submit', function(event) {
            const confirmed = confirm('Are you sure you want to delete this expense?');
            if (!confirmed) {
                event.preventDefault();
            }
        });
    });
}

/**
 * Form Validation
 */
function initFormValidation() {
    const expenseForm = document.getElementById('expenseForm');

    if (!expenseForm) return;

    expenseForm.addEventListener('submit', function(event) {
        let isValid = true;
        clearErrors();

        const amount = document.getElementById('id_amount');
        const category = document.getElementById('id_category');
        const description = document.getElementById('id_description');
        const date = document.getElementById('id_date');

        if (!amount.value || parseFloat(amount.value) <= 0) {
            showError(amount, 'Amount must be greater than 0');
            isValid = false;
        }

        if (!category.value) {
            showError(category, 'Please select a category');
            isValid = false;
        }

        if (!description.value || description.value.trim().length < 2) {
            showError(description, 'Description should have at least 2 characters');
            isValid = false;
        }

        if (!date.value) {
            showError(date, 'Date is required');
            isValid = false;
        }

        if (!isValid) {
            event.preventDefault();
        }
    });
}

/**
 * Show error message for a form field
 */
function showError(field, message) {
    field.style.borderColor = '#dc2626';

    const errorSpan = document.createElement('span');
    errorSpan.className = 'error-message';
    errorSpan.textContent = message;
    errorSpan.style.color = '#dc2626';
    errorSpan.style.fontSize = '13px';
    errorSpan.style.marginTop = '6px';
    errorSpan.style.display = 'block';

    field.parentNode.appendChild(errorSpan);
}

/**
 * Clear all error messages
 */
function clearErrors() {
    const errorMessages = document.querySelectorAll('.error-message');
    errorMessages.forEach(function(msg) {
        if (!msg.closest('.form-group') || !msg.previousElementSibling) {
            msg.remove();
        }
    });

    const formControls = document.querySelectorAll('.form-control');
    formControls.forEach(function(control) {
        control.style.borderColor = '';
    });
}

/**
 * Auto-hide alert messages after 5 seconds
 */
function initAutoHideAlerts() {
    const alerts = document.querySelectorAll('.alert');

    alerts.forEach(function(alert) {
        setTimeout(function() {
            alert.style.opacity = '0';
            alert.style.transition = 'opacity 0.3s ease';
            setTimeout(function() {
                alert.remove();
            }, 300);
        }, 5000);
    });
}
