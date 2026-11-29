from .models import Component
from .serializers import ComponentSerializer
from .workload_engine import WORKLOAD_REQUIREMENTS

def get_workload_info(purpose):
    for key, info in WORKLOAD_REQUIREMENTS.items():
        if key.lower() in purpose.lower() or purpose.lower() in key.lower():
            return info
    return WORKLOAD_REQUIREMENTS['Gaming']

def generate_strict_budget_build(budget, purpose):
    """
    Intelligent, strict budget PC recommendation engine with 12 professional workloads.
    GUARANTEE: total_cost <= budget (Remaining budget >= 0 ALWAYS).
    Identifies mandatory vs optional hardware for the requested workload.
    """
    purpose_clean = purpose.strip()
    workload = get_workload_info(purpose_clean)
    all_components = Component.objects.filter(availability=True)

    core_cats = ['cpu', 'motherboard', 'ram', 'gpu', 'ssd', 'psu', 'cabinet', 'cooler']

    cat_items = {cat: list(all_components.filter(category=cat).order_by('price')) for cat in core_cats}

    for cat in core_cats:
        if not cat_items[cat]:
            return {
                'success': False,
                'error': f'Missing components in database for category {cat}.',
                'min_budget_required': 0,
                'components': []
            }

    min_possible_cost = sum(float(cat_items[cat][0].price) for cat in core_cats)

    if budget < min_possible_cost:
        return {
            'success': False,
            'error': f'Budget ₹{budget:,.0f} is below the absolute minimum compatible PC build cost of ₹{min_possible_cost:,.0f}.',
            'min_budget_required': min_possible_cost,
            'purpose': workload['title'],
            'budget': budget,
            'total_cost': 0,
            'remaining_budget': budget,
            'components': []
        }

    def score_component(item, cat):
        price = float(item.price)
        name = item.name.lower()
        specs = item.specs or {}
        p_lower = workload['title'].lower()
        score = price

        if cat == 'gpu':
            if workload.get('requires_discrete_gpu', False):
                score *= 1.8
                if 'gaming' in p_lower:
                    if 'rtx 4070' in name or 'rx 7800' in name:
                        score *= 1.4
                elif 'ai' in p_lower or 'machine' in p_lower:
                    if 'nvidia' in name or 'cuda' in str(specs).lower() or '12gb' in name or '16gb' in name:
                        score *= 2.0
                elif '3d' in p_lower or 'video' in p_lower:
                    if 'rtx' in name or 'cuda' in str(specs).lower():
                        score *= 1.6
            else:
                if price > 15000:
                    score *= 0.2
                else:
                    score *= 0.8

        elif cat == 'cpu':
            if any(w in p_lower for w in ['programming', 'video', 'data', 'cyber', 'engineering']):
                score *= 2.0
                if '14600k' in name or '14700k' in name or '7800x3d' in name:
                    score *= 1.3
            elif 'office' in p_lower or 'general' in p_lower:
                if '4600g' in name or '5600' in name or '12100' in name:
                    score *= 1.8
            else:
                score *= 1.3

        elif cat == 'ram':
            if any(w in p_lower for w in ['programming', 'ai', 'video', 'data', 'cyber', 'engineering', '3d']):
                if '32gb' in name:
                    score *= 2.2
                elif '16gb' in name:
                    score *= 1.4
            elif 'gaming' in p_lower:
                if '32gb' in name or '16gb' in name:
                    score *= 1.5

        elif cat == 'ssd':
            if any(w in p_lower for w in ['video', 'data', 'programming', 'cyber']):
                if '2tb' in name or '1tb' in name:
                    score *= 1.8

        elif cat == 'cooler':
            if 'aio' in name and budget < 90000:
                score *= 0.3

        return score

    sockets = ['AM4', 'LGA1700', 'AM5']
    best_build = None
    best_score = -1
    best_total_cost = 0

    for socket in sockets:
        cpus = [c for c in cat_items['cpu'] if c.socket == socket]
        mobos = [m for m in cat_items['motherboard'] if m.socket == socket]
        coolers = [cl for cl in cat_items['cooler'] if not cl.socket or socket in cl.socket]

        if not cpus or not mobos or not coolers:
            continue

        for mobo in mobos:
            ram_type = mobo.ram_type
            rams = [r for r in cat_items['ram'] if r.ram_type == ram_type]
            if not rams:
                continue

            for cpu in cpus:
                for ram in rams:
                    for cooler in coolers:
                        base_cost = float(cpu.price) + float(mobo.price) + float(ram.price) + float(cooler.price)
                        if base_cost >= budget:
                            continue

                        remaining = budget - base_cost

                        target_gpus = cat_items['gpu']
                        if not workload.get('requires_discrete_gpu', False) and budget < 65000:
                            gpu_candidates = target_gpus
                        else:
                            gpu_candidates = list(reversed(target_gpus))

                        for gpu in gpu_candidates:
                            gpu_cost = float(gpu.price)
                            rem_after_gpu = remaining - gpu_cost
                            if rem_after_gpu < 0:
                                continue

                            min_rest = float(cat_items['ssd'][0].price) + float(cat_items['psu'][0].price) + float(cat_items['cabinet'][0].price)
                            if rem_after_gpu < min_rest:
                                continue

                            est_tdp = (cpu.wattage or 65) + (gpu.wattage or 120) + 65
                            min_psu_watt = int(est_tdp * 1.25)
                            viable_psus = [p for p in cat_items['psu'] if p.wattage >= min_psu_watt]
                            if not viable_psus:
                                viable_psus = cat_items['psu']

                            gpu_len = gpu.gpu_length_mm or 220
                            viable_cabs = [cab for cab in cat_items['cabinet'] if not cab.max_gpu_length_mm or cab.max_gpu_length_mm >= gpu_len]
                            if not viable_cabs:
                                viable_cabs = cat_items['cabinet']

                            for ssd in reversed(cat_items['ssd']):
                                if float(ssd.price) > rem_after_gpu:
                                    continue
                                rem_after_ssd = rem_after_gpu - float(ssd.price)

                                for psu in reversed(viable_psus):
                                    if float(psu.price) > rem_after_ssd:
                                        continue
                                    rem_after_psu = rem_after_ssd - float(psu.price)

                                    for cab in reversed(viable_cabs):
                                        cab_price = float(cab.price)
                                        if cab_price <= rem_after_psu:
                                            current_total = base_cost + gpu_cost + float(ssd.price) + float(psu.price) + cab_price
                                            if current_total <= budget:
                                                combo = [cpu, mobo, ram, gpu, ssd, psu, cab, cooler]
                                                total_score = sum(score_component(x, x.category) for x in combo)
                                                if total_score > best_score:
                                                    best_score = total_score
                                                    best_build = combo
                                                    best_total_cost = current_total
                                            break
                                    if best_build and current_total <= budget and (budget - current_total) < 3000:
                                        break
                                if best_build and current_total <= budget and (budget - current_total) < 3000:
                                    break

    if not best_build:
        for socket in ['AM4', 'LGA1700', 'AM5']:
            cpus = [c for c in cat_items['cpu'] if c.socket == socket]
            mobos = [m for m in cat_items['motherboard'] if m.socket == socket]
            coolers = [cl for cl in cat_items['cooler'] if not cl.socket or socket in cl.socket]
            if not cpus or not mobos or not coolers:
                continue

            cpu = min(cpus, key=lambda x: float(x.price))
            mobo = min(mobos, key=lambda x: float(x.price))
            cooler = min(coolers, key=lambda x: float(x.price))
            rams = [r for r in cat_items['ram'] if r.ram_type == mobo.ram_type]
            if not rams:
                continue
            ram = min(rams, key=lambda x: float(x.price))
            gpu = min(cat_items['gpu'], key=lambda x: float(x.price))
            ssd = min(cat_items['ssd'], key=lambda x: float(x.price))
            psu = min(cat_items['psu'], key=lambda x: float(x.price))
            cab = min(cat_items['cabinet'], key=lambda x: float(x.price))

            cand = [cpu, mobo, ram, gpu, ssd, psu, cab, cooler]
            cand_cost = sum(float(x.price) for x in cand)
            if cand_cost <= budget:
                if not best_build or cand_cost > best_total_cost:
                    best_build = cand
                    best_total_cost = cand_cost

    if not best_build:
        return {
            'success': False,
            'error': f'Unable to configure a compatible PC configuration within ₹{budget:,.0f}. Minimum estimated budget needed is ₹{min_possible_cost:,.0f}.',
            'min_budget_required': min_possible_cost,
            'purpose': workload['title'],
            'budget': budget,
            'total_cost': 0,
            'remaining_budget': budget,
            'components': []
        }

    calc_total = sum(float(item.price) for item in best_build)
    assert calc_total <= budget, f"Internal Error: generated build ₹{calc_total} exceeded budget ₹{budget}"

    serialized = []
    for item in best_build:
        data = ComponentSerializer(item).data
        cat = item.category
        if cat == 'gpu':
            if workload.get('requires_discrete_gpu', False):
                data['workload_role'] = 'Mandatory Dedicated GPU'
                data['workload_reason'] = f'Essential acceleration hardware for {workload["title"]} compute & graphics.'
            else:
                data['workload_role'] = 'Optional Display GPU'
                data['workload_reason'] = f'Affordable display solution preserving budget for CPU & RAM.'
        elif cat == 'cpu':
            data['workload_role'] = 'Core Processing Engine'
            data['workload_reason'] = f'Selected for balanced multi-thread and single-thread throughput for {workload["title"]}.'
        elif cat == 'ram':
            data['workload_role'] = 'System Working Memory'
            data['workload_reason'] = f'Provides responsive buffer capacity for active tasks and background processes.'
        elif cat == 'ssd':
            data['workload_role'] = 'High-Speed NVMe Storage'
            data['workload_reason'] = 'Fast OS boot, asset loading, and rapid file transfers.'
        elif cat == 'psu':
            data['workload_role'] = 'Power Delivery Unit'
            data['workload_reason'] = 'Sufficient wattage headroom for CPU and GPU stability under peak workload.'
        elif cat == 'motherboard':
            data['workload_role'] = 'System Backbone'
            data['workload_reason'] = f'Guaranteed compatible socket and RAM standard for the configured platform.'
        elif cat == 'cabinet':
            data['workload_role'] = 'Chassis & Airflow'
            data['workload_reason'] = 'Optimal component fitment and cooling ventilation.'
        elif cat == 'cooler':
            data['workload_role'] = 'Thermal Management'
            data['workload_reason'] = 'Maintains safe operational temperatures without thermal throttling.'

        serialized.append(data)

    return {
        'success': True,
        'purpose': workload['title'],
        'workload_description': workload['desc'],
        'mandatory_requirements': workload['mandatory'],
        'recommended_features': workload['recommended'],
        'optional_peripherals': workload['optional'],
        'budget': budget,
        'total_cost': calc_total,
        'remaining_budget': budget - calc_total,
        'components': serialized,
        'item_count': len(best_build)
    }
