import { SHIPPING_STAGES } from './stages';

export interface GeoWaypoint {
  stageIndex: number;
  lng: number;
  lat: number;
  zoom: number;
  pitch: number;
  bearing: number;
  labelAr: string;
  labelEn: string;
}

export interface GovernanceGateCheck {
  code: string;
  labelAr: string;
  labelEn: string;
  passed: boolean;
  requiredForStage: number;
  canAdminOverride: boolean;
}

export interface StageGovernanceEvaluation {
  allowed: boolean;
  requiresAdminOverride: boolean;
  gates: GovernanceGateCheck[];
  blockersAr: string[];
  blockersEn: string[];
  sla: {
    hoursInCurrentStage: number;
    slaLimitHours: number;
    utilizationPct: number;
    health: 'ON_TRACK' | 'WARNING' | 'BREACHED';
  };
}

/**
 * Real-world 3D GIS maritime waypoints from China Manufacturing Hubs -> Ocean Chokepoints -> Destination Port -> Last-Mile Warehouse
 */
export function getMaritimeRouteWaypoints(destinationCountry: string = 'EG'): GeoWaypoint[] {
  const dest =
    destinationCountry === 'SA'
      ? {
          portLng: 39.157,
          portLat: 21.482,
          portAr: 'ميناء جدة الإسلامي 🇸🇦',
          portEn: 'Jeddah Islamic Port 🇸🇦',
          cityLng: 46.738,
          cityLat: 24.642,
          cityAr: 'المستودعات الصناعية - الرياض 🇸🇦',
          cityEn: 'Riyadh Logistics Park 🇸🇦',
          seaMidLng: 56.5,
          seaMidLat: 14.2,
          seaMidAr: 'بحر العرب وباب المندب',
          seaMidEn: 'Arabian Sea & Bab el-Mandeb',
        }
      : destinationCountry === 'AE'
      ? {
          portLng: 55.061,
          portLat: 24.998,
          portAr: 'ميناء جبل علي - دبي 🇦🇪',
          portEn: 'Jebel Ali Port, Dubai 🇦🇪',
          cityLng: 55.274,
          cityLat: 25.188,
          cityAr: 'منطقة القوز / دبي الصناعية 🇦🇪',
          cityEn: 'Dubai Industrial Warehouse 🇦🇪',
          seaMidLng: 64.2,
          seaMidLat: 19.5,
          seaMidAr: 'المحيط الهندي ومضيق هرمز',
          seaMidEn: 'Indian Ocean & Strait of Hormuz',
        }
      : {
          portLng: 32.351,
          portLat: 29.593,
          portAr: 'ميناء العين السخنة / الإسكندرية 🇪🇬',
          portEn: 'Ain Sokhna / Alexandria Port 🇪🇬',
          cityLng: 31.742,
          cityLat: 30.296,
          cityAr: 'مخازن العاشر من رمضان / القاهرة 🇪🇬',
          cityEn: '10th of Ramadan / Cairo Hub 🇪🇬',
          seaMidLng: 43.35,
          seaMidLat: 13.8,
          seaMidAr: 'باب المندب والممر الملاحي للبحر الأحمر',
          seaMidEn: 'Bab el-Mandeb & Red Sea Corridor',
        };

  return [
    { stageIndex: 1, lng: 120.075, lat: 29.306, zoom: 4.4, pitch: 40, bearing: -15, labelAr: 'إيوو - تسجيل الطلب بالصين 🇨🇳', labelEn: 'Yiwu Trade Hub, China 🇨🇳' },
    { stageIndex: 2, lng: 113.264, lat: 23.129, zoom: 5.2, pitch: 45, bearing: 10, labelAr: 'كوانزو / إيوو - اعتماد العقد 🇨🇳', labelEn: 'Guangzhou / Yiwu Desk 🇨🇳' },
    { stageIndex: 3, lng: 120.092, lat: 29.325, zoom: 9.2, pitch: 55, bearing: -20, labelAr: 'مستودع التجميع الرئيسي - إيوو 🇨🇳', labelEn: 'Yiwu Consolidation Terminal 🇨🇳' },
    { stageIndex: 4, lng: 120.115, lat: 29.338, zoom: 10.5, pitch: 58, bearing: 18, labelAr: 'ساحة الفحص والـ CBM - الصين 🇨🇳', labelEn: 'China QC & Laser CBM Bay 🇨🇳' },
    { stageIndex: 5, lng: 121.844, lat: 29.894, zoom: 10.2, pitch: 56, bearing: 32, labelAr: 'رصيف تعبئة الحاويات - ميناء نينغبو 🇨🇳', labelEn: 'Ningbo Container Berth 🇨🇳' },
    { stageIndex: 6, lng: 114.15, lat: 18.2, zoom: 4.1, pitch: 44, bearing: -28, labelAr: 'إبحار السفينة - بحر الصين الجنوبي', labelEn: 'South China Sea Departure' },
    { stageIndex: 7, lng: dest.seaMidLng, lat: dest.seaMidLat, zoom: 4.2, pitch: 48, bearing: -35, labelAr: dest.seaMidAr, labelEn: dest.seaMidEn },
    { stageIndex: 8, lng: dest.portLng, lat: dest.portLat, zoom: 9.8, pitch: 56, bearing: 22, labelAr: dest.portAr, labelEn: dest.portEn },
    { stageIndex: 9, lng: dest.portLng + 0.025, lat: dest.portLat + 0.018, zoom: 11.2, pitch: 58, bearing: -16, labelAr: `الدائرة الجمركية - ${dest.portAr}`, labelEn: `Customs Zone - ${dest.portEn}` },
    { stageIndex: 10, lng: (dest.portLng + dest.cityLng) / 2, lat: (dest.portLat + dest.cityLat) / 2, zoom: 8.2, pitch: 52, bearing: -10, labelAr: 'أسطول التوصيل الداخلي السريع', labelEn: 'Domestic Last-Mile Highway' },
    { stageIndex: 11, lng: dest.cityLng, lat: dest.cityLat, zoom: 11.4, pitch: 60, bearing: 12, labelAr: dest.cityAr, labelEn: dest.cityEn },
  ];
}

/**
 * Computes SLA Dwell health for any shipment based on its current stage completion timestamp
 */
export function computeShipmentSla(shipment: any): StageGovernanceEvaluation['sla'] {
  const currentIdx = shipment?.currentStageIndex || 1;
  const stageDef = SHIPPING_STAGES.find((s) => s.index === currentIdx) || SHIPPING_STAGES[0];
  const currentStageRow = shipment?.stages?.find((st: any) => st.stageIndex === currentIdx);
  const enteredAt = currentStageRow?.completedAt || shipment?.updatedAt || shipment?.createdAt || new Date();
  const elapsedMs = Math.max(0, Date.now() - new Date(enteredAt).getTime());
  const hoursInCurrentStage = Math.round((elapsedMs / (1000 * 60 * 60)) * 10) / 10;
  const slaLimitHours = stageDef.slaHours || 48;
  const utilizationPct = Math.min(150, Math.round((hoursInCurrentStage / slaLimitHours) * 100));

  const health: 'ON_TRACK' | 'WARNING' | 'BREACHED' =
    currentIdx === 11
      ? 'ON_TRACK'
      : utilizationPct >= 100
      ? 'BREACHED'
      : utilizationPct >= 75
      ? 'WARNING'
      : 'ON_TRACK';

  return {
    hoursInCurrentStage,
    slaLimitHours,
    utilizationPct,
    health,
  };
}

/**
 * Enterprise Governance State-Machine Evaluator:
 * Enforces sequential transitions, barcode scan verification, container/BL manifest rules,
 * ACID/SABER customs rules, and strict Financial Release Hold before stage 10/11 delivery.
 */
export function evaluateStageGovernance(
  shipment: any,
  targetStageIndex: number,
  payload: {
    containerNumber?: string;
    vesselName?: string;
    billOfLading?: string;
    acidNumber?: string;
    scanVerified?: boolean;
    adminOverride?: boolean;
    financialOverride?: boolean;
    overrideReason?: string;
  } = {},
  actorRole: string = 'OPERATIONS'
): StageGovernanceEvaluation {
  const currentIdx = shipment?.currentStageIndex || 1;
  const isAdmin = actorRole === 'ADMIN';
  const adminOverrideActive = Boolean(isAdmin && payload.adminOverride && (payload.overrideReason || '').trim().length >= 3);
  const financialOverrideActive = Boolean(
    isAdmin && (payload.financialOverride || payload.adminOverride) && (payload.overrideReason || '').trim().length >= 3
  );

  const gates: GovernanceGateCheck[] = [];

  // 1. Sequential Progression Gate (No skipping > 1 stage & no rollback without ADMIN override)
  const stepDelta = targetStageIndex - currentIdx;
  const isSequential = stepDelta === 1 || stepDelta === 0;
  gates.push({
    code: 'SEQUENTIAL_FLOW',
    labelAr:
      stepDelta > 1
        ? `تسلسل المراحل الإلزامي (منع القفز من ${currentIdx} إلى ${targetStageIndex} دون تفويض المدير)`
        : stepDelta < 0
        ? `حماية التراجع العكسي للمراحل (يتطلب صلاحية المدير العام وسبب رقابي)`
        : 'التسلسل القياسي للمرحلة التالية (+1)',
    labelEn:
      stepDelta > 1
        ? `Sequential Milestone Rule (Cannot skip stage ${currentIdx} ➔ ${targetStageIndex} without Admin Override)`
        : stepDelta < 0
        ? `Rollback Protection Gate (Requires Super Admin & audit reason)`
        : 'Sequential Next-Stage Progression (+1)',
    passed: isSequential || adminOverrideActive,
    requiredForStage: targetStageIndex,
    canAdminOverride: true,
  });

  // 2. China Hub Barcode / QR Scan Verification Gate (Stages 3, 4, 5)
  if (targetStageIndex >= 3 && targetStageIndex <= 5) {
    const hasDocs = (shipment?.documents?.length || 0) > 0;
    const scanOk = Boolean(payload.scanVerified || hasDocs || currentIdx >= 3 || adminOverrideActive);
    gates.push({
      code: 'WAREHOUSE_SCAN_GATE',
      labelAr: 'بوابة المسح المخزني (مسح باركود / QR الطرد بالكاميرا أو المسدس الليزري)',
      labelEn: 'Warehouse Barcode/QR Scan Verification Gate',
      passed: scanOk,
      requiredForStage: 3,
      canAdminOverride: true,
    });
  }

  // 3. Ocean Vessel & Bill of Lading Manifest Gate (Stages 6, 7, 8)
  if (targetStageIndex >= 6) {
    const effContainer = (payload.containerNumber || shipment?.containerNumber || '').trim();
    const effVessel = (payload.vesselName || shipment?.vesselName || '').trim();
    const effBL = (payload.billOfLading || shipment?.billOfLading || '').trim();
    const manifestComplete = Boolean((effContainer && (effVessel || effBL)) || adminOverrideActive);
    gates.push({
      code: 'OCEAN_MANIFEST_GATE',
      labelAr: 'بوابة الإبحار الملاحي (إدراج رقم الحاوية واسم السفينة / البوليصة B/L)',
      labelEn: 'Maritime Manifest Gate (Container No. & Vessel / Bill of Lading)',
      passed: manifestComplete,
      requiredForStage: 6,
      canAdminOverride: true,
    });
  }

  // 4. Customs Pre-Registration ACID / SABER Gate (Stages 9, 10, 11)
  if (targetStageIndex >= 9) {
    const effAcid = (payload.acidNumber || shipment?.acidNumber || '').trim();
    gates.push({
      code: 'CUSTOMS_ACID_GATE',
      labelAr: 'بوابة الامتثال الجمركي (توثيق رقم شهادة ACID / سابر / البيان الجمركي)',
      labelEn: 'Customs Compliance Gate (Verified ACID / SABER Reference)',
      passed: Boolean(effAcid || adminOverrideActive),
      requiredForStage: 9,
      canAdminOverride: true,
    });
  }

  // 5. Strict Financial Release Hold Gate (Stages 10 & 11 — Prevents Cargo Release before Settlement!)
  if (targetStageIndex >= 10) {
    const total = Number(shipment?.totalAmountUSD || 0);
    const paid = Number(shipment?.paidAmountUSD || 0);
    const isFinanciallySettled =
      shipment?.paymentStatus === 'PAID' || (total > 0 && paid >= total) || total === 0;
    gates.push({
      code: 'FINANCIAL_HOLD_GATE',
      labelAr: `قفل المخالصة المالية قبل التسليم (المسدد $${paid} من $${total} USD)`,
      labelEn: `Financial Settlement Release Lock (Paid $${paid} of $${total} USD)`,
      passed: isFinanciallySettled || financialOverrideActive,
      requiredForStage: 10,
      canAdminOverride: true,
    });
  }

  const failedGates = gates.filter((g) => !g.passed);

  return {
    allowed: failedGates.length === 0,
    requiresAdminOverride: failedGates.length > 0 && failedGates.every((g) => g.canAdminOverride),
    gates,
    blockersAr: failedGates.map((g) => g.labelAr),
    blockersEn: failedGates.map((g) => g.labelEn),
    sla: computeShipmentSla(shipment),
  };
}
