from django.db import models
from django.contrib.auth.models import User

CATEGORY_CHOICES = [
    ('desktop_pc', 'Desktop PC'),
    ('cpu', 'CPU'),
    ('motherboard', 'Motherboard'),
    ('ram', 'RAM'),
    ('gpu', 'GPU'),
    ('ssd', 'SSD'),
    ('psu', 'PSU'),
    ('cabinet', 'Cabinet'),
    ('cooler', 'CPU Cooler'),
    ('monitor', 'Monitor'),
    ('keyboard', 'Keyboard'),
    ('mouse', 'Mouse'),
]

class Component(models.Model):
    name = models.CharField(max_length=255)
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES)
    brand = models.CharField(max_length=100)
    price = models.DecimalField(max_digits=10, decimal_places=2)  # Price in INR
    image = models.TextField(blank=True, default='')  # Image URL
    availability = models.BooleanField(default=True)
    specs = models.JSONField(default=dict, blank=True)
    
    # Compatibility attributes
    socket = models.CharField(max_length=50, blank=True, null=True) # For CPU, Motherboard, Cooler
    form_factor = models.CharField(max_length=50, blank=True, null=True) # ATX, Micro-ATX, Mini-ITX
    ram_type = models.CharField(max_length=50, blank=True, null=True) # DDR4, DDR5
    ram_slots = models.IntegerField(default=2, blank=True, null=True)
    wattage = models.IntegerField(default=0, blank=True, null=True) # For PSU: output wattage, For CPU/GPU: TDP wattage
    gpu_length_mm = models.IntegerField(default=0, blank=True, null=True)
    max_gpu_length_mm = models.IntegerField(default=0, blank=True, null=True) # For Cabinet
    storage_interface = models.CharField(max_length=50, blank=True, null=True) # NVMe M.2, SATA
    
    # 3D visual parameters
    model_3d_type = models.CharField(max_length=50, blank=True, default='generic')
    color = models.CharField(max_length=30, blank=True, default='#333333')
    rgb_capable = models.BooleanField(default=True)

    def __str__(self):
        return f"[{self.get_category_display()}] {self.brand} {self.name} - ₹{self.price}"

class SavedBuild(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True)
    title = models.CharField(max_length=200, default="My Custom PC Forge Build")
    purpose = models.CharField(max_length=100, default="Gaming")
    total_price = models.DecimalField(max_digits=12, decimal_places=2, default=0.0)
    components = models.ManyToManyField(Component, related_name="builds")
    notes = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.title} (₹{self.total_price})"
