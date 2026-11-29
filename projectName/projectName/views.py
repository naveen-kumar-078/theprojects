from django.http import HttpResponse

def home(request):
    return HttpResponse("Hello Django! welcome to your first project")