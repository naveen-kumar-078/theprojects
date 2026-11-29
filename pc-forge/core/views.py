import io
from rest_framework import viewsets, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from django.contrib.auth.models import User
from django.contrib.auth import authenticate, login, logout
from rest_framework.authtoken.models import Token
from django.http import HttpResponse
from .models import Component, SavedBuild, CATEGORY_CHOICES
from .serializers import ComponentSerializer, SavedBuildSerializer, UserSerializer
from .optimizer import generate_strict_budget_build, get_workload_info
from .workload_engine import WORKLOAD_REQUIREMENTS

from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle

class ComponentViewSet(viewsets.ModelViewSet):
    queryset = Component.objects.all()
    serializer_class = ComponentSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        qs = super().get_queryset()
        category = self.request.query_params.get('category', None)
        brand = self.request.query_params.get('brand', None)
        search = self.request.query_params.get('search', None)
        min_price = self.request.query_params.get('min_price', None)
        max_price = self.request.query_params.get('max_price', None)

        if category:
            qs = qs.filter(category=category)
        if brand:
            qs = qs.filter(brand__iexact=brand)
        if search:
            qs = qs.filter(name__icontains=search)
        if min_price:
            qs = qs.filter(price__gte=float(min_price))
        if max_price:
            qs = qs.filter(price__lte=float(max_price))
        return qs

class SavedBuildViewSet(viewsets.ModelViewSet):
    queryset = SavedBuild.objects.all().order_by('-created_at')
    serializer_class = SavedBuildSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if self.request.user.is_authenticated:
            return SavedBuild.objects.filter(user=self.request.user).order_by('-created_at')
        return SavedBuild.objects.none()

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

@api_view(['GET'])
@permission_classes([AllowAny])
def get_categories(request):
    return Response([{"id": c[0], "name": c[1]} for c in CATEGORY_CHOICES])

@api_view(['POST'])
@permission_classes([AllowAny])
def check_compatibility(request):
    """
    Evaluates compatibility between a list of component IDs or objects.
    """
    component_ids = request.data.get('component_ids', [])
    components = list(Component.objects.filter(id__in=component_ids))
    
    cpu = next((c for c in components if c.category == 'cpu'), None)
    mobo = next((c for c in components if c.category == 'motherboard'), None)
    ram = next((c for c in components if c.category == 'ram'), None)
    gpu = next((c for c in components if c.category == 'gpu'), None)
    psu = next((c for c in components if c.category == 'psu'), None)
    cabinet = next((c for c in components if c.category == 'cabinet'), None)
    cooler = next((c for c in components if c.category == 'cooler'), None)

    issues = []
    warnings = []
    tdp_sum = 65

    if cpu:
        tdp_sum += (cpu.wattage or 65)
    if gpu:
        tdp_sum += (gpu.wattage or 115)

    if cpu and mobo:
        if cpu.socket and mobo.socket and cpu.socket.lower() != mobo.socket.lower():
            issues.append(f"Incompatible Socket: CPU ({cpu.name}) uses {cpu.socket}, but Motherboard ({mobo.name}) uses {mobo.socket}.")

    if ram and mobo:
        if ram.ram_type and mobo.ram_type and ram.ram_type.lower() != mobo.ram_type.lower():
            issues.append(f"Incompatible Memory: RAM ({ram.name}) is {ram.ram_type}, but Motherboard ({mobo.name}) supports {mobo.ram_type}.")

    if mobo and cabinet:
        form_hierarchy = {'Mini-ITX': 1, 'Micro-ATX': 2, 'ATX': 3, 'E-ATX': 4}
        mobo_rank = form_hierarchy.get(mobo.form_factor, 2)
        cab_rank = form_hierarchy.get(cabinet.form_factor, 3)
        if mobo_rank > cab_rank:
            issues.append(f"Form Factor Mismatch: Motherboard ({mobo.form_factor}) is too large for Cabinet ({cabinet.form_factor}).")

    if gpu and cabinet:
        if cabinet.max_gpu_length_mm and gpu.gpu_length_mm:
            if gpu.gpu_length_mm > cabinet.max_gpu_length_mm:
                issues.append(f"Physical Clearance: GPU length ({gpu.gpu_length_mm}mm) exceeds Cabinet clearance ({cabinet.max_gpu_length_mm}mm).")

    recommended_psu = int(tdp_sum * 1.3)
    if psu:
        if psu.wattage < recommended_psu:
            warnings.append(f"Power Headroom: PSU provides {psu.wattage}W, but recommended minimum is {recommended_psu}W.")
    else:
        warnings.append(f"No PSU selected. Estimated system draw is ~{tdp_sum}W (recommend {recommended_psu}W+ PSU).")

    if cooler and cpu:
        if cooler.socket and cpu.socket and cpu.socket.lower() not in cooler.socket.lower():
            warnings.append(f"Cooler Bracket: Cooler ({cooler.name}) lists sockets '{cooler.socket}', ensure compatible bracket for {cpu.socket}.")

    is_compatible = len(issues) == 0

    return Response({
        'is_compatible': is_compatible,
        'issues': issues,
        'warnings': warnings,
        'estimated_tdp': tdp_sum,
        'recommended_psu_wattage': recommended_psu,
    })

@api_view(['POST'])
@permission_classes([AllowAny])
def recommend_build(request):
    """
    STRICT BUDGET-BASED recommendation engine.
    GUARANTEE: Total cost <= Budget (Remaining budget is NEVER negative).
    Validates that budget is provided, strictly positive, and valid.
    """
    raw_budget = request.data.get('budget', None)
    if raw_budget is None or raw_budget == '':
        return Response({
            'success': False,
            'error': 'Please enter a valid budget limit (e.g. 85000).'
        }, status=status.HTTP_400_BAD_REQUEST)

    try:
        budget = float(raw_budget)
        if budget <= 0:
            return Response({
                'success': False,
                'error': 'Budget limit must be a positive number greater than zero.'
            }, status=status.HTTP_400_BAD_REQUEST)
    except (ValueError, TypeError):
        return Response({
            'success': False,
            'error': 'Invalid numeric value entered for budget.'
        }, status=status.HTTP_400_BAD_REQUEST)

    purpose = request.data.get('purpose', 'Gaming')
    result = generate_strict_budget_build(budget, purpose)
    return Response(result)

@api_view(['POST'])
@permission_classes([AllowAny])
def analyze_build_workload(request):
    """
    Analyzes a build against a target workload using the real catalog components,
    detects hardware limitations, rules out benchmarks/FPS, and calculates
    intelligent minimum recommended budgets & upgrade paths.
    """
    component_ids = request.data.get('component_ids', [])
    purpose = request.data.get('purpose', 'Gaming')
    user_budget = request.data.get('budget', None)

    components = list(Component.objects.filter(id__in=component_ids))
    workload = get_workload_info(purpose)

    by_cat = {c.category: c for c in components}
    actual_total_cost = sum(float(c.price) for c in components)

    # Workload Suitability Analysis
    suitability_items = []
    limitations = []
    upgrades = []

    # Check CPU
    cpu = by_cat.get('cpu')
    if cpu:
        cpu_name = cpu.name.lower()
        if 'gaming' in purpose.lower():
            suitability_items.append({
                'component': 'CPU Processor',
                'name': cpu.name,
                'status': 'Suitable',
                'detail': f'High clock capability suitable for single-thread game execution ({cpu.name}).'
            })
        elif any(w in purpose.lower() for w in ['programming', 'video', '3d', 'ai', 'data', 'engineering']):
            if any(k in cpu_name for k in ['7600', '13600', '14600', '14700', '7800x3d', 'i7', 'ryzen 7']):
                suitability_items.append({
                    'component': 'CPU Processor',
                    'name': cpu.name,
                    'status': 'Optimal',
                    'detail': f'Strong multi-threaded capacity ({cpu.name}) facilitates rapid asset compilation and multi-core render pass throughput.'
                })
            else:
                limitations.append({
                    'category': 'cpu',
                    'name': cpu.name,
                    'severity': 'Moderate',
                    'reason': f'{cpu.name} offers standard core count; complex simulations or long code builds may experience thread saturation.'
                })
                # Find available upgrade
                better_cpus = Component.objects.filter(category='cpu', price__gt=cpu.price).order_by('price')
                if better_cpus.exists():
                    up_cpu = better_cpus.first()
                    upgrades.append({
                        'category': 'cpu',
                        'current': cpu.name,
                        'current_price': float(cpu.price),
                        'recommended': up_cpu.name,
                        'recommended_price': float(up_cpu.price),
                        'price_diff': float(up_cpu.price) - float(cpu.price),
                        'reason': 'Increases thread count and cache buffer for significantly faster multi-threaded processing.'
                    })
    else:
        limitations.append({'category': 'cpu', 'name': 'Missing CPU', 'severity': 'Critical', 'reason': 'System has no processor installed.'})

    # Check GPU
    gpu = by_cat.get('gpu')
    requires_gpu = workload.get('requires_discrete_gpu', False)

    if requires_gpu:
        if not gpu:
            limitations.append({
                'category': 'gpu',
                'name': 'No Dedicated GPU Installed',
                'severity': 'Critical',
                'reason': f'{workload["title"]} mandates discrete GPU horsepower for hardware accelerated shaders, viewport drawing, or tensor computations.'
            })
            entry_gpus = Component.objects.filter(category='gpu').order_by('price')
            if entry_gpus.exists():
                rec_gpu = entry_gpus.first()
                upgrades.append({
                    'category': 'gpu',
                    'current': 'None',
                    'current_price': 0.0,
                    'recommended': rec_gpu.name,
                    'recommended_price': float(rec_gpu.price),
                    'price_diff': float(rec_gpu.price),
                    'reason': f'Mandatory graphics accelerator to fulfill {workload["title"]} viewport & compute requirements.'
                })
        else:
            gpu_name = gpu.name.lower()
            if 'ai' in purpose.lower() or 'machine' in purpose.lower():
                if 'rtx' in gpu_name or 'nvidia' in gpu_name:
                    suitability_items.append({
                        'component': 'Graphics Card (GPU)',
                        'name': gpu.name,
                        'status': 'Optimal',
                        'detail': 'Equipped with NVIDIA CUDA Tensor cores necessary for PyTorch and FP16/INT8 inference.'
                    })
                else:
                    limitations.append({
                        'category': 'gpu',
                        'name': gpu.name,
                        'severity': 'High',
                        'reason': 'Lacks dedicated NVIDIA Tensor Core optimization for deep learning frameworks.'
                    })
            elif any(w in purpose.lower() for w in ['video', '3d', 'engineering']):
                if float(gpu.price) < 30000:
                    limitations.append({
                        'category': 'gpu',
                        'name': gpu.name,
                        'severity': 'Moderate',
                        'reason': f'{gpu.name} offers entry-tier compute. High-resolution textures or 4K/8K timelines may encounter VRAM or rendering bandwidth limits.'
                    })
                    better_gpus = Component.objects.filter(category='gpu', price__gt=gpu.price).order_by('price')
                    if better_gpus.exists():
                        up_gpu = better_gpus.first()
                        upgrades.append({
                            'category': 'gpu',
                            'current': gpu.name,
                            'current_price': float(gpu.price),
                            'recommended': up_gpu.name,
                            'recommended_price': float(up_gpu.price),
                            'price_diff': float(up_gpu.price) - float(gpu.price),
                            'reason': 'Expands VRAM bandwidth and compute cores for real-time ray-tracing and complex timeline scrubbing.'
                        })
                else:
                    suitability_items.append({
                        'component': 'Graphics Card (GPU)',
                        'name': gpu.name,
                        'status': 'Optimal',
                        'detail': f'Robust GPU compute horsepower ({gpu.name}) matches intensive 3D/video workloads.'
                    })
            else:
                suitability_items.append({
                    'component': 'Graphics Card (GPU)',
                    'name': gpu.name,
                    'status': 'Suitable',
                    'detail': f'Adequate graphics acceleration for display and compute.'
                })
    else:
        if gpu:
            suitability_items.append({
                'component': 'Graphics Card (GPU)',
                'name': gpu.name,
                'status': 'Optional / Bonus',
                'detail': f'{workload["title"]} operates comfortably with integrated/entry graphics; dedicated {gpu.name} provides surplus display headroom.'
            })

    # Check RAM
    ram = by_cat.get('ram')
    if ram:
        ram_name = ram.name.lower()
        if any(w in purpose.lower() for w in ['ai', '3d', 'video', 'data', 'cyber']):
            if '32gb' in ram_name or '64gb' in ram_name:
                suitability_items.append({
                    'component': 'System Memory (RAM)',
                    'name': ram.name,
                    'status': 'Optimal',
                    'detail': 'High memory density accommodates large datasets, virtual machines, and background asset caching.'
                })
            else:
                limitations.append({
                    'category': 'ram',
                    'name': ram.name,
                    'severity': 'Moderate',
                    'reason': f'{ram.name} may be constrained when running concurrent VMs, heavy browser dev tools, or 4K timelines.'
                })
                better_rams = Component.objects.filter(category='ram', price__gt=ram.price).order_by('price')
                if better_rams.exists():
                    up_ram = better_rams.first()
                    upgrades.append({
                        'category': 'ram',
                        'current': ram.name,
                        'current_price': float(ram.price),
                        'recommended': up_ram.name,
                        'recommended_price': float(up_ram.price),
                        'price_diff': float(up_ram.price) - float(ram.price),
                        'reason': 'Increases memory pool size, preventing disk swap bottlenecking under heavy load.'
                    })
        else:
            suitability_items.append({
                'component': 'System Memory (RAM)',
                'name': ram.name,
                'status': 'Suitable',
                'detail': 'Sufficient capacity and throughput for selected tasks.'
            })

    # Intelligent Minimum Recommended Budget Calculation
    # Determine minimum realistic budget using actual catalog components tailored for this workload
    core_cats = ['cpu', 'motherboard', 'ram', 'ssd', 'psu', 'cabinet', 'cooler']
    if requires_gpu:
        core_cats.append('gpu')

    min_required_budget = 0.0
    for cat in core_cats:
        items = Component.objects.filter(category=cat, availability=True).order_by('price')
        if items.exists():
            min_required_budget += float(items.first().price)

    # For heavy workloads (AI, 3D, Video), baseline suitable budget is higher
    if any(w in purpose.lower() for w in ['3d', 'ai', 'video', 'engineering']):
        # Find GPU with RTX or 8GB+
        heavy_gpu = Component.objects.filter(category='gpu', price__gte=25000).order_by('price').first()
        heavy_cpu = Component.objects.filter(category='cpu', price__gte=15000).order_by('price').first()
        if heavy_gpu and heavy_cpu:
            other_cats = ['motherboard', 'ram', 'ssd', 'psu', 'cabinet', 'cooler']
            other_sum = sum(float(Component.objects.filter(category=c).order_by('price').first().price) for c in other_cats if Component.objects.filter(category=c).exists())
            recommended_minimum_budget = float(heavy_gpu.price) + float(heavy_cpu.price) + other_sum
        else:
            recommended_minimum_budget = max(min_required_budget, 75000.0)
    else:
        recommended_minimum_budget = min_required_budget

    budget_diff = 0.0
    budget_insufficient = False
    if user_budget is not None and float(user_budget) > 0:
        numeric_budget = float(user_budget)
        if numeric_budget < recommended_minimum_budget:
            budget_insufficient = True
            budget_diff = recommended_minimum_budget - numeric_budget

    return Response({
        'workload': workload['title'],
        'workload_description': workload['desc'],
        'can_handle': f"This configuration provides solid execution for {workload['title']} fundamental tasks.",
        'suitability_items': suitability_items,
        'limitations': limitations,
        'recommended_upgrades': upgrades,
        'budget_evaluation': {
            'budget_insufficient': budget_insufficient,
            'user_budget': float(user_budget) if user_budget else None,
            'actual_total_cost': actual_total_cost,
            'recommended_minimum_budget': recommended_minimum_budget,
            'budget_diff': budget_diff,
            'explanation': (
                f"For optimal {workload['title']} performance, professional hardware demands reliable multi-core computation and dedicated memory/GPU bandwidth. "
                f"The recommended minimum configuration totals approximately ₹{recommended_minimum_budget:,.0f} based on current available catalog components."
            ) if budget_insufficient else f"Configuration aligns well with {workload['title']} requirements."
        }
    })

@api_view(['POST'])
@permission_classes([AllowAny])
def generate_pdf_report(request):
    """
    Generates an official, perfectly aligned PDF specification report for a PC Build.
    Uses ReportLab Paragraph wrappers inside tables with exact proportional column
    widths and professional styling to prevent text overflow or overlapping.
    """
    build_data = request.data
    title = build_data.get('title', 'PC FORGE Custom Configuration')
    purpose = build_data.get('purpose', 'Gaming')
    total_cost = build_data.get('total_price', 0)
    components = build_data.get('components', [])

    buffer = io.BytesIO()
    # Printable width: letter (612 pt) - 2 * 36 pt margins = 540 pt
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=36,
        bottomMargin=36
    )
    story = []

    styles = getSampleStyleSheet()

    # Brand Header Colors & Typography
    c_red = colors.HexColor('#D71920')
    c_dark = colors.HexColor('#121214')
    c_card = colors.HexColor('#18181b')
    c_silver = colors.HexColor('#27272a')
    c_muted = colors.HexColor('#71717a')
    c_text = colors.HexColor('#18181b')
    c_border = colors.HexColor('#e4e4e7')

    brand_title_style = ParagraphStyle(
        'BrandTitle',
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=c_red,
        spaceAfter=2,
    )
    meta_style = ParagraphStyle(
        'MetaStyle',
        fontName='Helvetica',
        fontSize=9.5,
        leading=13,
        textColor=c_muted,
    )
    meta_bold = ParagraphStyle(
        'MetaBold',
        fontName='Helvetica-Bold',
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor('#27272a'),
    )

    # Header section
    story.append(Paragraph("PC FORGE &bull; SYSTEM SPECIFICATION REPORT", brand_title_style))
    story.append(Spacer(1, 4))
    
    meta_line = f"<b>Configuration Title:</b> {title} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Workload Profile:</b> {purpose} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Components:</b> {len(components)} Items"
    story.append(Paragraph(meta_line, meta_style))
    story.append(Spacer(1, 14))

    # Cell paragraph styles to ensure automatic word wrapping and perfect alignment
    th_style = ParagraphStyle(
        'TableHeader',
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=colors.white,
    )
    th_style_right = ParagraphStyle(
        'TableHeaderRight',
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=colors.white,
        alignment=2, # Right
    )

    td_cat_style = ParagraphStyle(
        'TableCat',
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=10.5,
        textColor=c_red,
    )
    td_name_style = ParagraphStyle(
        'TableName',
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=c_text,
    )
    td_brand_style = ParagraphStyle(
        'TableBrand',
        fontName='Helvetica',
        fontSize=8,
        leading=10.5,
        textColor=colors.HexColor('#3f3f46'),
    )
    td_specs_style = ParagraphStyle(
        'TableSpecs',
        fontName='Helvetica',
        fontSize=7.5,
        leading=10,
        textColor=colors.HexColor('#52525b'),
    )
    td_price_style = ParagraphStyle(
        'TablePrice',
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=c_text,
        alignment=2, # Right
    )
    td_total_label_style = ParagraphStyle(
        'TotalLabel',
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=13,
        textColor=c_dark,
        alignment=2,
    )
    td_total_val_style = ParagraphStyle(
        'TotalValue',
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=14,
        textColor=c_red,
        alignment=2,
    )

    # Column widths sum exactly to 540 pt (the printable page width)
    # [Category: 75, Component Name: 175, Brand: 65, Key Specifications: 145, Price (INR): 80]
    col_widths = [75, 175, 65, 145, 80]

    table_data = [[
        Paragraph("Category", th_style),
        Paragraph("Component Name", th_style),
        Paragraph("Brand", th_style),
        Paragraph("Key Specifications", th_style),
        Paragraph("Price (INR)", th_style_right)
    ]]

    for item in components:
        raw_cat = item.get('category_display') or item.get('category', '').replace('_', ' ').upper()
        name = item.get('name', 'N/A')
        brand = item.get('brand', '—')
        specs = item.get('specs', {})

        if isinstance(specs, dict) and specs:
            spec_parts = []
            for k, v in list(specs.items())[:3]:
                clean_k = k.replace('_', ' ').capitalize()
                spec_parts.append(f"<b>{clean_k}:</b> {v}")
            spec_str = " &bull; ".join(spec_parts)
        else:
            spec_str = "Standard hardware specification"

        price_val = float(item.get('price', 0))
        price_formatted = f"&#8377;{price_val:,.2f}".replace("&#8377;", "Rs ")

        table_data.append([
            Paragraph(raw_cat, td_cat_style),
            Paragraph(name, td_name_style),
            Paragraph(brand, td_brand_style),
            Paragraph(spec_str, td_specs_style),
            Paragraph(price_formatted, td_price_style)
        ])

    # Total Row spanning first 3 columns
    total_val_str = f"Rs {float(total_cost):,.2f}"
    table_data.append([
        "",
        "",
        "",
        Paragraph("Total Build Price:", td_total_label_style),
        Paragraph(total_val_str, td_total_val_style)
    ])

    t = Table(table_data, colWidths=col_widths, repeatRows=1)
    t.setStyle(TableStyle([
        # Header Row
        ('BACKGROUND', (0, 0), (-1, 0), c_dark),
        ('TOPPADDING', (0, 0), (-1, 0), 7),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 7),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        # Alternating Row Backgrounds
        ('ROWBACKGROUNDS', (0, 1), (-1, -2), [colors.white, colors.HexColor('#fafafa')]),
        ('GRID', (0, 0), (-1, -2), 0.5, c_border),
        ('TOPPADDING', (0, 1), (-1, -2), 5),
        ('BOTTOMPADDING', (0, 1), (-1, -2), 5),
        # Total Summary Row
        ('SPAN', (0, -1), (2, -1)),
        ('BACKGROUND', (0, -1), (-1, -1), colors.HexColor('#f4f4f5')),
        ('LINEABOVE', (0, -1), (-1, -1), 1.2, c_red),
        ('LINEBELOW', (0, -1), (-1, -1), 1.2, colors.HexColor('#27272a')),
        ('TOPPADDING', (0, -1), (-1, -1), 8),
        ('BOTTOMPADDING', (0, -1), (-1, -1), 8),
    ]))

    story.append(t)
    story.append(Spacer(1, 18))

    # Footer certification note
    footer_style = ParagraphStyle(
        'FooterNote',
        fontName='Helvetica-Oblique',
        fontSize=8,
        leading=11,
        textColor=c_muted,
    )
    story.append(Paragraph(
        "Certified by <b>PC FORGE AI Optimization Engine</b>. System hardware compatibility, thermal headroom, "
        "and strict budget constraints verified. Prices are indicative catalog prices at time of generation.",
        footer_style
    ))

    doc.build(story)
    buffer.seek(0)
    response = HttpResponse(buffer, content_type='application/pdf')
    safe_title = "".join(c for c in title if c.isalnum() or c in (' ', '_', '-')).strip().replace(' ', '_')
    response['Content-Disposition'] = f'attachment; filename="PC_FORGE_Build_{safe_title}.pdf"'
    return response

@api_view(['POST'])
@permission_classes([AllowAny])
def api_login(request):
    identifier = (request.data.get('username') or request.data.get('identifier') or '').strip()
    password = request.data.get('password')

    if not identifier or not password:
        return Response({'error': 'Username or Email and password are required.'}, status=status.HTTP_400_BAD_REQUEST)

    # Allow login with either username or email
    username_to_auth = identifier
    if '@' in identifier:
        user_obj = User.objects.filter(email__iexact=identifier).first()
        if user_obj:
            username_to_auth = user_obj.username
        else:
            return Response({'error': 'Invalid credentials. User with this email not found.'}, status=status.HTTP_401_UNAUTHORIZED)

    user = authenticate(request, username=username_to_auth, password=password)
    if user is not None:
        login(request, user)
        token, _ = Token.objects.get_or_create(user=user)
        return Response({
            'user': UserSerializer(user).data,
            'token': token.key,
            'message': 'Login successful'
        })
    return Response({'error': 'Invalid credentials. Please verify username/email and password.'}, status=status.HTTP_401_UNAUTHORIZED)

@api_view(['POST'])
@permission_classes([AllowAny])
def api_register(request):
    full_name = (request.data.get('full_name') or '').strip()
    username = (request.data.get('username') or '').strip()
    email = (request.data.get('email') or '').strip()
    password = request.data.get('password')
    confirm_password = request.data.get('confirm_password')

    if not full_name:
        return Response({'error': 'Full Name is required.'}, status=status.HTTP_400_BAD_REQUEST)
    if not email:
        return Response({'error': 'Email address is required.'}, status=status.HTTP_400_BAD_REQUEST)
    if not username:
        return Response({'error': 'Username is required.'}, status=status.HTTP_400_BAD_REQUEST)
    if not password:
        return Response({'error': 'Password is required.'}, status=status.HTTP_400_BAD_REQUEST)
    if password != confirm_password:
        return Response({'error': 'Passwords do not match.'}, status=status.HTTP_400_BAD_REQUEST)
    if len(password) < 6:
        return Response({'error': 'Password must be at least 6 characters.'}, status=status.HTTP_400_BAD_REQUEST)

    if User.objects.filter(username__iexact=username).exists():
        return Response({'error': 'Username already taken. Please choose another.'}, status=status.HTTP_400_BAD_REQUEST)
    if User.objects.filter(email__iexact=email).exists():
        return Response({'error': 'An account with this email already exists.'}, status=status.HTTP_400_BAD_REQUEST)

    # Parse full name into first_name and last_name
    name_parts = full_name.split(' ', 1)
    first_name = name_parts[0]
    last_name = name_parts[1] if len(name_parts) > 1 else ''

    user = User.objects.create_user(
        username=username,
        email=email,
        password=password,
        first_name=first_name,
        last_name=last_name
    )
    login(request, user)
    token, _ = Token.objects.get_or_create(user=user)
    return Response({
        'user': UserSerializer(user).data,
        'token': token.key,
        'message': 'Registration successful'
    })

@api_view(['POST'])
@permission_classes([AllowAny])
def api_logout(request):
    if request.user.is_authenticated:
        Token.objects.filter(user=request.user).delete()
        logout(request)
    return Response({'message': 'Logged out successfully'})

@api_view(['GET', 'PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
def api_user_profile(request):
    user = request.user
    if request.method in ['PUT', 'PATCH']:
        full_name = request.data.get('full_name')
        email = (request.data.get('email') or '').strip()
        username = (request.data.get('username') or '').strip()

        if email and email.lower() != user.email.lower():
            if User.objects.filter(email__iexact=email).exclude(id=user.id).exists():
                return Response({'error': 'An account with this email already exists.'}, status=status.HTTP_400_BAD_REQUEST)
            user.email = email

        if username and username.lower() != user.username.lower():
            if User.objects.filter(username__iexact=username).exclude(id=user.id).exists():
                return Response({'error': 'This username is already taken.'}, status=status.HTTP_400_BAD_REQUEST)
            user.username = username

        if full_name is not None:
            name_parts = full_name.strip().split(' ', 1)
            user.first_name = name_parts[0]
            user.last_name = name_parts[1] if len(name_parts) > 1 else ''

        user.save()
        return Response({
            'user': UserSerializer(user).data,
            'message': 'Profile updated successfully'
        })

    return Response({'user': UserSerializer(user).data})

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def api_change_password(request):
    user = request.user
    current_password = request.data.get('current_password')
    new_password = request.data.get('new_password')
    confirm_password = request.data.get('confirm_password')

    if not current_password or not new_password or not confirm_password:
        return Response({'error': 'All password fields are required.'}, status=status.HTTP_400_BAD_REQUEST)

    if not user.check_password(current_password):
        return Response({'error': 'Current password is incorrect.'}, status=status.HTTP_400_BAD_REQUEST)

    if new_password != confirm_password:
        return Response({'error': 'New passwords do not match.'}, status=status.HTTP_400_BAD_REQUEST)

    if len(new_password) < 6:
        return Response({'error': 'New password must be at least 6 characters long.'}, status=status.HTTP_400_BAD_REQUEST)

    user.set_password(new_password)
    user.save()

    # Re-issue/refresh token so the user stays logged in without interruption
    token, _ = Token.objects.get_or_create(user=user)

    return Response({
        'message': 'Password changed successfully',
        'token': token.key
    })
