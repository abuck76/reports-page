import { useState, useMemo, useCallback, useEffect } from 'react';
import {
  Search, Star, Play, Clock, Plus, X, Check, AlertCircle, ChevronDown, ChevronLeft, ChevronRight,
  Bell, Settings, Filter, Trash2, Mail, Package, Layers, LayoutGrid,
  Home, Building2, Users, BellRing, Umbrella, Wifi, Phone, DollarSign,
  Wrench, PiggyBank, Hammer, Database, FileText, CalendarClock,
  Calendar, MoreVertical, Download, Printer, ArrowLeft,
  HandCoins, Store,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  Data model — real Voyager 8 production report catalog             */
/* ------------------------------------------------------------------ */

type CategoryKey =
  | 'leasing' | 'property' | 'resident' | 'concierge' | 'renters_insurance'
  | 'rentcafe_connect' | 'call_automation' | 'accounting' | 'maintenance' | 'deposit_interest'
  | 'affordable' | 'commercial';
type ToolKey = 'builder' | 'sql' | 'ysr' | 'scheduler';
type ViewKey = 'all' | 'favorites' | 'residential_correspondence' | CategoryKey | ToolKey;

interface ReportItem { name: string; tag?: 'T' | 'R'; }
interface CategoryDef { label: string; icon: typeof Home; partial?: boolean; reports: ReportItem[]; }

const r = (name: string, tag?: 'T' | 'R'): ReportItem => ({ name, tag });

const catalog: Record<CategoryKey, CategoryDef> = {
  leasing: {
    label: 'Leasing', icon: Home,
    reports: [
      r('Activity Register'), r('Aged Missed Follow-up'), r('Agent Notification Response Time'),
      r('Agent Performance', 'T'), r('Call Scoring'), r('ChatIQ Agent Handoff'),
      r('Conversion Detail Report', 'R'), r('Conversion Life Cycle', 'R'), r('Conversion Ratios', 'R'),
      r('First Show Conversion Ratios'), r('Follow-Up Event Type'), r('ID Verification Report'),
      r('Incoming Traffic', 'T'), r('Lead Stage Summary', 'T'), r('Marketing Overview'),
      r('Prospect Directory'), r('Prospects Without Follow-ups'), r('Reasons Did Not Rent'),
      r('Queue Management'), r('SMS Opt-in Status'), r('Term Based Pricing Availability'),
      r('Traffic By Day'), r('Traffic Sheet'),
    ],
  },
  property: {
    label: 'Property', icon: Building2, partial: true,
    reports: [
      r('12 Month Occupancy'), r('Aged Receivables'), r('Box Score Summary'),
      r('Concession Burn off'), r('Gross Potential Rent'),
    ],
  },
  resident: {
    label: 'Resident', icon: Users,
    reports: [
      r('Bulk Documents'), r('Delinquency Summary'), r('Effective Rent'), r('Lease Expiration'),
      r('New Leases'), r('Rent Roll'), r('Rent Roll With Lease Charges'), r('Resident Activity'),
      r('Resident Directory'), r('Security Deposit Activity'),
    ],
  },
  concierge: {
    label: 'Concierge', icon: BellRing,
    reports: [
      r('Amenity Reservation Detail'), r('Amenity Schedule Template Detail'), r('Amenity Settings'),
      r('Amenity Type Settings'), r('Amenity Utilization'), r('Away Services'),
      r('Concierge Activities Summary'), r('Delivery Inventory'), r('Delivery Open Aged'),
      r('Delivery Summary'), r('Guest Activity'), r('Shift Note Detail'), r('Visitor Activity'),
    ],
  },
  renters_insurance: {
    label: 'Renters Insurance', icon: Umbrella,
    reports: [r('Policy Information'), r('Policy Portfolio')],
  },
  rentcafe_connect: {
    label: 'RentCafe Connect', icon: Wifi, partial: true,
    reports: [
      r('Auto Notification Audit'), r('Budget Configuration'), r('Connect Activity'),
      r('Connect Budget'), r('Connect Interaction'),
    ],
  },
  call_automation: {
    label: 'Call Automation', icon: Phone,
    reports: [r('Call Endpoint Summary'), r('Call Intent Summary'), r('Callout History')],
  },
  accounting: {
    label: 'Accounting', icon: DollarSign,
    reports: [
      r('AP Analytics'), r('AP Aging'), r('AR Calendar'), r('Bank Analytics'),
      r('Custom Financial Analytics'), r('Custom Financial Analytics w/ Notes'),
      r('Financial Reports'), r('Financial Reports w/ Notes'), r('Financial Packets'),
      r('Payee Ledger'), r('Receivable Analytics'), r('Register Reports'), r('Segment Analytics'),
    ],
  },
  maintenance: {
    label: 'Maintenance', icon: Wrench,
    reports: [r('WO Analytics'), r('WO Directory Report')],
  },
  deposit_interest: {
    label: 'Deposit Interest', icon: PiggyBank,
    reports: [
      r('Deposit Interest Batch Register'), r('Deposit Interest Calculation Report'),
      r('Deposit Interest Distribution'), r('Deposit Interest Liability Detail'),
      r('Deposit Interest Liability Detail Summary'), r('Deposit Interest Liability Summary'),
      r('Deposit Interest Liability Summary by Property'), r('Deposit Interest Paid Summary'),
      r('Deposit Interest Reconciliation'), r('Residents With No Anniversary Date'),
      r('UnDistributed Deposit Interest'),
    ],
  },
  affordable: {
    label: 'Affordable', icon: HandCoins,
    reports: [
      r('Adobe Merge Letters'), r('Affordable Resident Ledger'), r('Certification Count'),
      r('Certification Listing'), r('Scheduled Annual Recertification'), r('Property by Income Limit'),
      r('Affordable Active Property Unit Count'), r('Affordable Resident Demographics'), r('Affordable OFR Report'),
      r('Income Limit History by Property'), r('Utility Allowance'), r('Affordable Rent Roll'),
      r('Affordable Rent Roll With Lease Charges'), r('Assets greater than Net Asset Limit'),
      r('Missing Resident Email Address Report'),
    ],
  },
  commercial: {
    label: 'Commercial', icon: Store,
    reports: [
      r('Commercial Rent Roll'), r('Lease Expiration'), r('CAM Reconciliation'),
      r('Recovery Reconciliation'), r('Percentage Rent'), r('Sales Overage'),
      r('Stacking Plan'), r('Occupancy Cost Analysis'), r('Straight-Line Rent'),
      r('Tenant Sales Analysis'), r('Future Lease Charges'), r('Rent Steps / Escalations'),
      r('Critical Dates'), r('Clause Report'), r('Commercial Aged Receivables'),
    ],
  },
};

const CATEGORY_ORDER = (Object.keys(catalog) as CategoryKey[]);

const sqlReports = [
  { name: 'CO Renewal Lease Doc', fileName: 'rs_sql_BPCO_Renewal.txt', lastRun: '2026-07-15' },
  { name: 'Billingsley Application', fileName: 'rs_sql_Billingsley.txt', lastRun: '2026-07-14' },
  { name: 'Custom Delinquency Extract', fileName: 'rs_sql_DelinqExtract.txt', lastRun: '2026-07-10' },
];

const ysrReports = [
  { name: 'AR Aging Summary Report',      fileName: 'ysr_AR_Aging_Summary.rpt',          lastRun: '2026-07-28' },
  { name: 'Resident Rent Bill',           fileName: 'ysr_Resident_Rent_Bill.rpt',         lastRun: '2026-07-25' },
  { name: 'Residential Unit Availability',fileName: 'ysr_Res_Unit_Availability.rpt',      lastRun: '2026-07-20' },
  { name: 'Monthly Owner Packet',         fileName: 'ysr_Monthly_Owner_Packet.rpt',       lastRun: '2026-07-01' },
  { name: 'Security Deposit Ledger',      fileName: 'ysr_Security_Deposit_Ledger.rpt',    lastRun: '2026-07-15' },
];

const customReportNames = new Set([...sqlReports.map(r => r.name), ...ysrReports.map(r => r.name)]);

const initialPackets = [
  { id: 1, name: 'Monthly Owner Packet', reports: 6, frequency: 'Monthly · 1st', nextRun: '2026-08-01', recipients: 3 },
  { id: 2, name: 'Weekly Leasing Snapshot', reports: 4, frequency: 'Weekly · Mon', nextRun: '2026-07-27', recipients: 5 },
  { id: 3, name: 'Quarterly Board Report', reports: 9, frequency: 'Quarterly', nextRun: '2026-10-01', recipients: 8 },
];

/* Rent Roll mock output (mirrors the production report) */
const rentRollRows = [
  { property: 'cnoff01', state: 'ON', totalUnits: '32', name: 'Airport Plaza', marketRent: '0.00', residentRent: '0.00', deposit: '71,000.00', avgMarket: '0.00', avgResident: '0.00', avgDeposit: '2,958.33', balance: '0.00' },
  { property: 'jdcomm', state: '', totalUnits: '3', name: "Please do not use - Jason's Commercial Prop", marketRent: '3,000.00', residentRent: '0.00', deposit: '0.00', avgMarket: '1,000.00', avgResident: '0.00', avgDeposit: '0.00', balance: '0.00' },
  { property: 'kcomm', state: 'CA', totalUnits: '30', name: 'Kishors Commercial Property', marketRent: '8,100.00', residentRent: '0.00', deposit: '0.00', avgMarket: '270.00', avgResident: '0.00', avgDeposit: '0.00', balance: '0.00' },
  { property: 'resca02', state: 'CA', totalUnits: '168', name: 'Villas Flores', marketRent: '195,163.33', residentRent: '159,088.83', deposit: '15,061.15', avgMarket: '1,161.69', avgResident: '1,074.92', avgDeposit: '101.76', balance: '0.00' },
];
const rentRollTotal = { totalUnits: '233', marketRent: '206,263.33', residentRent: '159,088.83', deposit: '86,061.15', avgMarket: '885.25', avgResident: '841.74', avgDeposit: '455.35', balance: '0.00' };

const rentRollSummary = [
  { group: 'Current/Notice/Vacant Residents', sqft: '165,420', marketRent: '206,263.33', actualRent: '159,088.83', securityDeposit: '86,061.15', otherDeposits: '2,010.00', units: '233', unitOcc: '81.12', sqftOcc: '87.67', balance: '0.00' },
  { group: 'Future Residents/Applicants', sqft: '14,840', marketRent: '17,486.60', actualRent: '0.00', securityDeposit: '0.00', otherDeposits: '0.00', units: '15', unitOcc: '', sqftOcc: '', balance: '0.00' },
  { group: 'Occupied Units', sqft: '145,030', marketRent: '176,374.35', actualRent: '', securityDeposit: '', otherDeposits: '', units: '189', unitOcc: '81.12', sqftOcc: '87.67', balance: '' },
  { group: 'Total Non Rev Units', sqft: '1,000', marketRent: '850.00', actualRent: '', securityDeposit: '', otherDeposits: '', units: '1', unitOcc: '0.43', sqftOcc: '0.68', balance: '' },
  { group: 'Total Vacant Units', sqft: '19,390.00', marketRent: '29,038.98', actualRent: '', securityDeposit: '', otherDeposits: '', units: '43', unitOcc: '18.45', sqftOcc: '11.79', balance: '' },
];
const rentRollSummaryTotal = { sqft: '165,420', marketRent: '206,263.33', actualRent: '159,088.83', securityDeposit: '86,061.15', otherDeposits: '2,010.00', units: '233', unitOcc: '100.00', sqftOcc: '100.00', balance: '0.00' };

/* Unit-level detail (drill-down from a Rent Roll property row) */
const money = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const UNIT_FIRST = ['James', 'Maria', 'Robert', 'Linda', 'Michael', 'Patricia', 'John', 'Jennifer', 'David', 'Elizabeth', 'William', 'Susan'];
const UNIT_LAST = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez'];
const UNIT_TYPES = ['Studio', '1x1', '2x1', '2x2', '3x2'];
const STATUS_CYCLE = ['Current', 'Current', 'Current', 'Notice', 'Current', 'Vacant', 'Current', 'Future', 'Current', 'Current'];

interface UnitRow {
  unit: string; type: string; resident: string; status: string; sqft: number;
  market: number; residentRent: number; deposit: number; balance: number; leaseStart: string; leaseEnd: string;
}

function unitsFor(code: string, total: number): UnitRow[] {
  const count = Math.min(total, 10);
  const seed = code.length;
  const rows: UnitRow[] = [];
  for (let i = 0; i < count; i++) {
    const status = STATUS_CYCLE[i % STATUS_CYCLE.length];
    const type = UNIT_TYPES[i % UNIT_TYPES.length];
    const occupied = status === 'Current' || status === 'Notice';
    const sqft = 650 + (i % 5) * 120 + (type === 'Studio' ? -150 : 0);
    const market = 900 + (i % 6) * 85 + (type === 'Studio' ? -150 : type === '3x2' ? 400 : 0);
    const resident = status === 'Vacant' ? 'VACANT'
      : status === 'Future' ? 'APPLICANT'
        : `${UNIT_FIRST[(i + seed) % UNIT_FIRST.length]} ${UNIT_LAST[(i * 2 + seed) % UNIT_LAST.length]}`;
    rows.push({
      unit: String(101 + i + (i >= 5 ? 95 : 0)),
      type,
      resident,
      status,
      sqft,
      market,
      residentRent: occupied ? market - (i % 3) * 25 : 0,
      deposit: occupied ? 500 + (i % 4) * 50 : 0,
      balance: occupied && i % 7 === 0 ? (i % 3) * 45.5 : 0,
      leaseStart: occupied ? '08/01/2025' : '',
      leaseEnd: occupied ? '07/31/2026' : '',
    });
  }
  return rows;
}

const statusBadge: Record<string, string> = {
  Current: 'bg-green-100 text-green-700',
  Notice: 'bg-amber-100 text-amber-700',
  Vacant: 'bg-gray-100 text-gray-600',
  Future: 'bg-blue-100 text-blue-700',
};

/* Product areas — the page is product-area agnostic; sections show based on what a client is licensed for.
   'Core' categories apply across products and always show (when licensed for anything). */
type ProductArea = 'Residential' | 'Commercial' | 'Affordable' | 'Core';
const PRODUCT_AREAS: Exclude<ProductArea, 'Core'>[] = ['Residential', 'Commercial', 'Affordable'];
const categoryProductArea: Record<CategoryKey, ProductArea> = {
  leasing: 'Residential', property: 'Core', resident: 'Residential', concierge: 'Residential',
  renters_insurance: 'Residential', rentcafe_connect: 'Residential', call_automation: 'Residential',
  accounting: 'Core', maintenance: 'Core', deposit_interest: 'Residential',
  affordable: 'Affordable', commercial: 'Commercial',
};

/* Roles -> visible categories. Demonstrates permission-driven show/hide. */
type Role = 'Administrator' | 'Property Manager' | 'Leasing Agent' | 'Accountant' | 'Compliance Specialist';
const roleCategories: Record<Role, CategoryKey[]> = {
  'Administrator': CATEGORY_ORDER,
  'Property Manager': ['leasing', 'property', 'resident', 'concierge', 'maintenance', 'accounting', 'commercial'],
  'Leasing Agent': ['leasing', 'property', 'resident', 'concierge'],
  'Accountant': ['accounting', 'deposit_interest', 'property', 'commercial'],
  'Compliance Specialist': ['accounting', 'deposit_interest', 'resident', 'affordable'],
};
const ROLES = Object.keys(roleCategories) as Role[];

/* ------------------------------------------------------------------ */
/*  Toasts                                                             */
/* ------------------------------------------------------------------ */

interface Toast { id: number; message: string; type: 'success' | 'error' | 'info'; }
let toastSeq = 0;

function ToastContainer({ toasts, removeToast }: { toasts: Toast[]; removeToast: (id: number) => void }) {
  return (
    <div className="fixed bottom-4 right-4 space-y-2" style={{ zIndex: 100000 }}>
      {toasts.map(t => (
        <div key={t.id} className={`flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-white text-sm ${t.type === 'success' ? 'bg-green-600' : t.type === 'error' ? 'bg-red-600' : 'bg-blue-600'}`}>
          {t.type === 'success' && <Check className="w-4 h-4" />}
          {t.type === 'error' && <AlertCircle className="w-4 h-4" />}
          {t.message}
          <button onClick={() => removeToast(t.id)} className="ml-2 hover:opacity-70"><X className="w-4 h-4" /></button>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Report viewer modal                                                */
/* ------------------------------------------------------------------ */

function ParamField({ label, value, required, icon: Icon }: { label: string; value: string; required?: boolean; icon?: typeof Calendar }) {
  return (
    <div className="min-w-[9rem]">
      <label className="block text-[11px] text-gray-500 mb-0.5">{label}{required && <span className="text-red-500"> *</span>}</label>
      <div className="flex items-center justify-between gap-2 border rounded-md px-2.5 py-1.5 bg-white text-sm text-gray-800">
        <span className="truncate">{value}</span>
        {Icon ? <Icon className="w-4 h-4 text-gray-400 shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />}
      </div>
    </div>
  );
}

function ReportViewer({ name, isFav, onToggleFav, onClose, addToast }: {
  name: string; isFav: boolean; onToggleFav: () => void; onClose: () => void; addToast: (m: string, t?: Toast['type']) => void;
}) {
  return (
    <div className="bg-white w-full">
        {/* Report header / parameter bar */}
        <div className="border-b px-5 py-3">
          <div className="flex items-start gap-4 flex-wrap">
            <div className="flex items-center gap-2 pt-2">
              <button onClick={onClose} className="flex items-center gap-1.5 text-sm text-blue-600 hover:underline mr-2">
                <ArrowLeft className="w-4 h-4" />Back to Reports
              </button>
              <h2 className="text-xl font-bold text-gray-900">{name}</h2>
              <button onClick={onToggleFav} className="text-gray-300 hover:text-amber-400" aria-label="Favorite">
                <Star className={`w-5 h-5 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`} />
              </button>
            </div>
            {name === 'Rent Roll' && (
              <>
                <ParamField label="Property" required value="demo resident and c..." />
                <ParamField label="Summary Type" required value="Property" />
                <ParamField label="To Date" required value="07/01/2026" icon={Calendar} />
                <ParamField label="To Month/ Year" required value="07/2026" icon={Calendar} />
                <ParamField label="Unit Type" value="Select Unit Type..." />
                <ParamField label="Unit" value="Select Units..." />
              </>
            )}
            <div className="flex items-center gap-2 pt-2 ml-auto">
              <button onClick={() => addToast('Report refreshed', 'info')} className="px-4 py-1.5 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700">Display</button>
              <button onClick={() => addToast('Parameters saved', 'success')} className="px-3 py-1.5 border rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50">Save</button>
              <button onClick={onClose} className="px-3 py-1.5 text-sm font-medium text-blue-600 hover:underline">Clear</button>
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between px-5 py-3">
          <div className="relative w-72 max-w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input placeholder="Search" className="w-full pl-9 pr-3 py-1.5 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => addToast('Exported to Excel', 'success')} className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded" aria-label="Export"><Download className="w-4 h-4" /></button>
            <button onClick={() => addToast('Sent to printer', 'info')} className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded" aria-label="Print"><Printer className="w-4 h-4" /></button>
            <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded" aria-label="More"><MoreVertical className="w-4 h-4" /></button>
          </div>
        </div>

        {/* Body */}
        <div className="px-5 pb-6 overflow-x-auto">
          {name === 'Rent Roll' ? <RentRollReport /> : <GenericReport name={name} />}
        </div>
    </div>
  );
}

function RentRollReport() {
  const [drill, setDrill] = useState<{ code: string; name: string; total: number } | null>(null);
  const num = 'px-3 py-2 text-right text-gray-800 tabular-nums whitespace-nowrap';
  const numH = 'px-3 py-2 text-right text-xs font-medium text-gray-500 whitespace-nowrap';
  if (drill) return <UnitDetail code={drill.code} name={drill.name} total={drill.total} onBack={() => setDrill(null)} />;
  return (
    <div className="space-y-8 text-sm">
      {/* Property-level table */}
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b">
            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Property</th>
            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">State</th>
            <th className={numH}>Total Units</th>
            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Name</th>
            <th className={numH}>Market Rent</th>
            <th className={numH}>Resident Rent</th>
            <th className={numH}>Deposit</th>
            <th className={numH}>Average Market Rent</th>
            <th className={numH}>Average Resident Rent</th>
            <th className={numH}>Average Deposit</th>
            <th className={numH}>Balance</th>
          </tr>
        </thead>
        <tbody>
          {rentRollRows.map(row => (
            <tr key={row.property} className="border-b hover:bg-gray-50">
              <td className="px-3 py-2">
                <button onClick={() => setDrill({ code: row.property, name: row.name, total: Number(row.totalUnits) })} className="text-blue-600 hover:underline font-medium">{row.property}</button>
              </td>
              <td className="px-3 py-2 text-gray-700">{row.state}</td>
              <td className={num}>{row.totalUnits}</td>
              <td className="px-3 py-2 text-gray-700">{row.name}</td>
              <td className={num}>{row.marketRent}</td>
              <td className={num}>{row.residentRent}</td>
              <td className={num}>{row.deposit}</td>
              <td className={num}>{row.avgMarket}</td>
              <td className={num}>{row.avgResident}</td>
              <td className={num}>{row.avgDeposit}</td>
              <td className={num}>{row.balance}</td>
            </tr>
          ))}
          <tr className="border-b-2 border-gray-300 font-semibold text-gray-900">
            <td className="px-3 py-2" />
            <td className="px-3 py-2" />
            <td className={`${num} font-semibold`}>{rentRollTotal.totalUnits}</td>
            <td className="px-3 py-2">Total</td>
            <td className={`${num} font-semibold`}>{rentRollTotal.marketRent}</td>
            <td className={`${num} font-semibold`}>{rentRollTotal.residentRent}</td>
            <td className={`${num} font-semibold`}>{rentRollTotal.deposit}</td>
            <td className={`${num} font-semibold`}>{rentRollTotal.avgMarket}</td>
            <td className={`${num} font-semibold`}>{rentRollTotal.avgResident}</td>
            <td className={`${num} font-semibold`}>{rentRollTotal.avgDeposit}</td>
            <td className={`${num} font-semibold`}>{rentRollTotal.balance}</td>
          </tr>
        </tbody>
      </table>

      {/* Summary groups table */}
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b">
            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Summary Groups</th>
            <th className={numH}>Square Footage</th>
            <th className={numH}>Market Rent</th>
            <th className={numH}>Actual Rent</th>
            <th className={numH}>Security Deposit</th>
            <th className={numH}>Other Deposits</th>
            <th className={numH}># of Units</th>
            <th className={numH}>% Unit Occupancy</th>
            <th className={numH}>% Sqft Occupied</th>
            <th className={numH}>Balance</th>
          </tr>
        </thead>
        <tbody>
          {rentRollSummary.map(row => (
            <tr key={row.group} className="border-b hover:bg-gray-50">
              <td className="px-3 py-2 text-gray-700">{row.group}</td>
              <td className={num}>{row.sqft}</td>
              <td className={num}>{row.marketRent}</td>
              <td className={num}>{row.actualRent}</td>
              <td className={num}>{row.securityDeposit}</td>
              <td className={num}>{row.otherDeposits}</td>
              <td className={num}>{row.units}</td>
              <td className={num}>{row.unitOcc}</td>
              <td className={num}>{row.sqftOcc}</td>
              <td className={num}>{row.balance}</td>
            </tr>
          ))}
          <tr className="border-b-2 border-gray-300 font-semibold text-gray-900">
            <td className="px-3 py-2">Total :</td>
            <td className={`${num} font-semibold`}>{rentRollSummaryTotal.sqft}</td>
            <td className={`${num} font-semibold`}>{rentRollSummaryTotal.marketRent}</td>
            <td className={`${num} font-semibold`}>{rentRollSummaryTotal.actualRent}</td>
            <td className={`${num} font-semibold`}>{rentRollSummaryTotal.securityDeposit}</td>
            <td className={`${num} font-semibold`}>{rentRollSummaryTotal.otherDeposits}</td>
            <td className={`${num} font-semibold`}>{rentRollSummaryTotal.units}</td>
            <td className={`${num} font-semibold`}>{rentRollSummaryTotal.unitOcc}</td>
            <td className={`${num} font-semibold`}>{rentRollSummaryTotal.sqftOcc}</td>
            <td className={`${num} font-semibold`}>{rentRollSummaryTotal.balance}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function UnitDetail({ code, name, total, onBack }: { code: string; name: string; total: number; onBack: () => void }) {
  const rows = unitsFor(code, total);
  const num = 'px-3 py-2 text-right text-gray-800 tabular-nums whitespace-nowrap';
  const numH = 'px-3 py-2 text-right text-xs font-medium text-gray-500 whitespace-nowrap';

  const sum = (fn: (u: UnitRow) => number) => rows.reduce((a, u) => a + fn(u), 0);
  const totals = {
    sqft: sum(u => u.sqft), market: sum(u => u.market), residentRent: sum(u => u.residentRent),
    deposit: sum(u => u.deposit), balance: sum(u => u.balance),
  };

  return (
    <div className="text-sm">
      {/* Breadcrumb / back */}
      <div className="flex items-center gap-2 mb-4">
        <button onClick={onBack} className="flex items-center gap-1 px-2.5 py-1.5 border rounded-md text-sm text-gray-700 hover:bg-gray-50">
          <ArrowLeft className="w-4 h-4" />Back
        </button>
        <nav className="flex items-center gap-1 text-sm text-gray-500">
          <button onClick={onBack} className="text-blue-600 hover:underline">Rent Roll</button>
          <ChevronRight className="w-4 h-4" />
          <span className="text-gray-800 font-medium">{name} <span className="text-gray-400">({code})</span></span>
        </nav>
      </div>

      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b">
            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Unit</th>
            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Unit Type</th>
            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Resident</th>
            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Status</th>
            <th className={numH}>Sq Ft</th>
            <th className={numH}>Market Rent</th>
            <th className={numH}>Resident Rent</th>
            <th className={numH}>Deposit</th>
            <th className={numH}>Balance</th>
            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Lease Start</th>
            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Lease End</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(u => (
            <tr key={u.unit} className="border-b hover:bg-gray-50">
              <td className="px-3 py-2 text-blue-600 font-medium">{u.unit}</td>
              <td className="px-3 py-2 text-gray-700">{u.type}</td>
              <td className={`px-3 py-2 ${u.resident === 'VACANT' || u.resident === 'APPLICANT' ? 'text-gray-400 italic' : 'text-gray-700'}`}>{u.resident}</td>
              <td className="px-3 py-2">
                <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${statusBadge[u.status]}`}>{u.status}</span>
              </td>
              <td className={num}>{u.sqft.toLocaleString('en-US')}</td>
              <td className={num}>{money(u.market)}</td>
              <td className={num}>{money(u.residentRent)}</td>
              <td className={num}>{money(u.deposit)}</td>
              <td className={num}>{money(u.balance)}</td>
              <td className="px-3 py-2 text-gray-700">{u.leaseStart || '—'}</td>
              <td className="px-3 py-2 text-gray-700">{u.leaseEnd || '—'}</td>
            </tr>
          ))}
          <tr className="border-b-2 border-gray-300 font-semibold text-gray-900">
            <td className="px-3 py-2" colSpan={4}>Total ({rows.length} units)</td>
            <td className={`${num} font-semibold`}>{totals.sqft.toLocaleString('en-US')}</td>
            <td className={`${num} font-semibold`}>{money(totals.market)}</td>
            <td className={`${num} font-semibold`}>{money(totals.residentRent)}</td>
            <td className={`${num} font-semibold`}>{money(totals.deposit)}</td>
            <td className={`${num} font-semibold`}>{money(totals.balance)}</td>
            <td className="px-3 py-2" colSpan={2} />
          </tr>
        </tbody>
      </table>

      {total > rows.length && (
        <p className="text-xs text-gray-400 mt-3">Showing {rows.length} of {total} units (sample data).</p>
      )}
    </div>
  );
}

function GenericReport({ name }: { name: string }) {
  return (
    <div className="border rounded-lg p-10 text-center text-gray-500 bg-gray-50">
      <FileText className="w-10 h-10 mx-auto mb-3 text-gray-300" />
      <p className="font-medium text-gray-700">{name}</p>
      <p className="text-sm mt-1">Sample output for this report isn’t mocked yet.</p>
      <p className="text-xs mt-3 text-gray-400">Rent Roll has a full mock — tell me which report to build out next.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Top Voyager-style nav bar                                          */
/* ------------------------------------------------------------------ */

function TopNav() {
  const modules = ['Prospects', 'Residents', 'Accounting', 'Maintenance', 'Reports', 'More'];
  return (
    <div className="bg-gradient-to-r from-sky-500 to-blue-600 text-white">
      <div className="flex items-center h-12 px-4 gap-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded bg-white/95 flex items-center justify-center text-blue-600 font-bold">V</div>
          <span className="font-semibold tracking-wide">Voyager 8</span>
        </div>
        <nav className="flex items-center gap-1 ml-2">
          {modules.map(m => (
            <button key={m} className={`px-3 py-1.5 text-sm rounded ${m === 'Reports' ? 'bg-white/20 font-medium' : 'hover:bg-white/10'}`}>
              {m}{m === 'More' && <ChevronDown className="inline w-3.5 h-3.5 ml-0.5" />}
            </button>
          ))}
        </nav>
        <div className="flex-1" />
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/70" />
          <input placeholder="Search" className="pl-8 pr-3 py-1.5 rounded bg-white/15 placeholder-white/70 text-sm w-40 focus:outline-none focus:bg-white/25" />
        </div>
        <button className="px-3 py-1.5 text-sm rounded bg-white/20 hover:bg-white/30 flex items-center gap-1"><Plus className="w-4 h-4" />Add New</button>
        <Star className="w-5 h-5 text-white/90" />
        <Bell className="w-5 h-5 text-white/90" />
        <span className="text-sm">EN</span>
        <span className="text-sm font-medium">Andrew Buchanan (YSI)</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Shared bits                                                        */
/* ------------------------------------------------------------------ */


function ReportLink({ item, isFav, onToggleFav, onRun }: { item: ReportItem; isFav: boolean; onToggleFav: () => void; onRun: () => void }) {
  return (
    <div className="group flex items-center gap-1.5 py-1">
      <button onClick={onToggleFav} className="text-gray-300 hover:text-amber-400 shrink-0" aria-label="Favorite">
        <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`} />
      </button>
      <button onClick={onRun} className="text-sm text-blue-600 hover:underline text-left">{item.name}</button>
    </div>
  );
}

interface CommonProps { favorites: string[]; toggleFav: (n: string) => void; runReport: (n: string) => void; }

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */

export default function ReportsPage() {
  const [view, setView] = useState<ViewKey>('all');
  const [role, setRole] = useState<Role>('Administrator');
  const [licensed, setLicensed] = useState<ProductArea[]>(['Residential', 'Commercial', 'Affordable']);
  const [search, setSearch] = useState('');
  const [favorites, setFavorites] = useState<string[]>(['Rent Roll', 'Traffic Sheet', 'Financial Reports', 'AP Aging']);
  const [packets, setPackets] = useState(initialPackets);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [openReport, setOpenReport] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const addToast = useCallback((message: string, type: Toast['type'] = 'success') => {
    const id = ++toastSeq;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  }, []);
  const removeToast = useCallback((id: number) => setToasts(prev => prev.filter(t => t.id !== id)), []);

  const toggleFav = (name: string) =>
    setFavorites(prev => prev.includes(name) ? prev.filter(f => f !== name) : [...prev, name]);
  const runReport = (name: string) => setOpenReport(name);
  const navigate = (v: ViewKey) => { setView(v); setOpenReport(null); };
  const common: CommonProps = { favorites, toggleFav, runReport };

  useEffect(() => {
    if (!openReport) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpenReport(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openReport]);

  const allowedCats = roleCategories[role];
  const canSeeSql = role === 'Administrator';
  const isLicensed = (k: CategoryKey) => {
    const pa = categoryProductArea[k];
    return pa === 'Core' || licensed.includes(pa);
  };
  const toggleLicense = (pa: ProductArea) =>
    setLicensed(prev => prev.includes(pa) ? prev.filter(x => x !== pa) : [...prev, pa]);

  const favLookup = useMemo(() => {
    const map: Record<string, string> = {};
    CATEGORY_ORDER.forEach(k => catalog[k].reports.forEach(rep => { map[rep.name] = catalog[k].label; }));
    return map;
  }, []);

  const sidebarCategories = CATEGORY_ORDER.filter(k => allowedCats.includes(k) && isLicensed(k));
  const tools: { key: ToolKey; label: string; icon: typeof Home; gated?: boolean }[] = [
    { key: 'builder', label: 'Report Builder', icon: Hammer },
    { key: 'sql', label: 'SQL Reports', icon: Database, gated: !canSeeSql },
    { key: 'ysr', label: 'YSR Reports', icon: FileText },
    { key: 'scheduler', label: 'Report Packet Scheduler', icon: CalendarClock },
  ];

  const viewHidden =
    (view in catalog && (!allowedCats.includes(view as CategoryKey) || !isLicensed(view as CategoryKey))) ||
    (view === 'sql' && !canSeeSql) ||
    (view === 'residential_correspondence' && !licensed.includes('Residential'));
  const effectiveView: ViewKey = viewHidden ? 'all' : view;

  const SidebarItem = ({ active, icon: Icon, label, onClick }: { active: boolean; icon: typeof Home; label: string; onClick: () => void }) => (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left rounded-md ${active ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-700 hover:bg-gray-100'}`}
    >
      <Icon className="w-4 h-4 shrink-0" /><span className="truncate">{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <TopNav />

      {/* Page title + permission context */}
      <div className="bg-white border-b px-6 py-3 flex items-center gap-4 flex-wrap">
        <h1 className="text-xl font-semibold text-gray-900">Reports</h1>
        <div className="flex-1" />
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Filter className="w-4 h-4 text-gray-400" />
          <span>Viewing as</span>
          <div className="relative">
            <select
              value={role}
              onChange={e => setRole(e.target.value as Role)}
              className="appearance-none pl-3 pr-8 py-1.5 border rounded-lg bg-white text-gray-800 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {ROLES.map(rr => <option key={rr} value={rr}>{rr}</option>)}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
          <span className="mx-1 h-5 w-px bg-gray-200" />
          <span>Licensed</span>
          <div className="flex items-center gap-1">
            {PRODUCT_AREAS.map(pa => (
              <button
                key={pa}
                onClick={() => toggleLicense(pa)}
                title={`Toggle ${pa} product license`}
                className={`px-2 py-1 rounded-md text-xs font-medium border transition-colors ${licensed.includes(pa) ? 'bg-blue-50 border-blue-300 text-blue-700' : 'bg-white border-gray-200 text-gray-400 hover:text-gray-600'}`}
              >
                {pa}
              </button>
            ))}
          </div>
          <span className="text-xs text-gray-400 hidden xl:inline">Reports auto show/hide by role, license &amp; config</span>
        </div>
      </div>

      <div className="flex flex-1 min-h-0">
        {/* Sidebar */}
        <aside className={`${sidebarOpen ? 'w-60' : 'w-10'} shrink-0 bg-white border-r overflow-y-auto transition-all duration-200 relative`}>
          {/* Toggle button */}
          <button
            onClick={() => setSidebarOpen(o => !o)}
            className="absolute top-3 right-2 z-10 p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>

          {sidebarOpen && (
            <div className="p-3">
              <div className="relative mb-3 mr-7">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search reports..."
                  className="w-full pl-8 pr-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <SidebarItem active={effectiveView === 'all'} icon={LayoutGrid} label="All Reports" onClick={() => navigate('all')} />
              <SidebarItem active={effectiveView === 'favorites'} icon={Star} label={`My Reports (${favorites.length})`} onClick={() => navigate('favorites')} />

              <p className="px-3 pt-4 pb-1 text-xs font-semibold text-gray-400 uppercase tracking-wide">Categories</p>
              {sidebarCategories.map(k => (
                <SidebarItem key={k} active={effectiveView === k} icon={catalog[k].icon} label={catalog[k].label} onClick={() => navigate(k)} />
              ))}
              {licensed.includes('Residential') && (
                <SidebarItem active={effectiveView === 'residential_correspondence'} icon={Mail} label="Residential Correspondence" onClick={() => navigate('residential_correspondence')} />
              )}

              <p className="px-3 pt-4 pb-1 text-xs font-semibold text-gray-400 uppercase tracking-wide">Custom Reports</p>
              {tools.filter(t => !t.gated).map(t => (
                <SidebarItem key={t.key} active={effectiveView === t.key} icon={t.icon} label={t.label} onClick={() => navigate(t.key)} />
              ))}
            </div>
          )}
        </aside>

        {/* Main */}
        <main className={`flex-1 overflow-y-auto ${openReport ? '' : 'p-6'}`}>
          {openReport ? (
            <ReportViewer
              name={openReport}
              isFav={favorites.includes(openReport)}
              onToggleFav={() => toggleFav(openReport)}
              onClose={() => setOpenReport(null)}
              addToast={addToast}
            />
          ) : (
            <>
              {effectiveView === 'all' && (
                <AllReportsView cats={sidebarCategories} canSeeSql={canSeeSql} search={search} common={common} setView={setView} favLookup={favLookup} />
              )}
              {effectiveView === 'favorites' && (
                <FavoritesView favorites={favorites} favLookup={favLookup} toggleFav={toggleFav} runReport={runReport} search={search} />
              )}
              {effectiveView in catalog && (
                <SingleCategoryView cat={catalog[effectiveView as CategoryKey]} common={common} search={search} />
              )}
              {effectiveView === 'builder' && <ReportBuilderView addToast={addToast} />}
              {effectiveView === 'sql' && <SqlView favorites={favorites} toggleFav={toggleFav} runReport={runReport} search={search} />}
              {effectiveView === 'ysr' && <YsrView favorites={favorites} toggleFav={toggleFav} runReport={runReport} search={search} />}
              {effectiveView === 'scheduler' && <SchedulerView packets={packets} setPackets={setPackets} addToast={addToast} />}
              {effectiveView === 'residential_correspondence' && <ResidentialCorrespondenceView addToast={addToast} />}
            </>
          )}
        </main>
      </div>

      <footer className="bg-white border-t px-6 py-3 text-center text-xs text-gray-400">
        © 2026 Copyright Yardi Systems, Inc. All Rights Reserved.
      </footer>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Category column (masonry) with More.../Less... collapse            */
/* ------------------------------------------------------------------ */

const COLLAPSE_AT = 8;

function CategoryColumn({ cat, common, search }: { cat: CategoryDef; common: CommonProps; search: string }) {
  const [expanded, setExpanded] = useState(false);
  const Icon = cat.icon;
  const filtered = cat.reports.filter(rep => rep.name.toLowerCase().includes(search.toLowerCase()));
  if (filtered.length === 0) return null;

  const searching = search.trim().length > 0;
  const collapsible = !searching && filtered.length > COLLAPSE_AT;
  const shown = collapsible && !expanded ? filtered.slice(0, COLLAPSE_AT) : filtered;

  return (
    <div className="break-inside-avoid mb-6">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-800 mb-2">
        <Icon className="w-4 h-4 text-blue-600" />{cat.label}
        {cat.partial && <span title="Additional reports exist in production" className="text-[10px] font-normal text-gray-400">(partial)</span>}
      </h3>
      <div>
        {shown.map(rep => (
          <ReportLink
            key={rep.name}
            item={rep}
            isFav={common.favorites.includes(rep.name)}
            onToggleFav={() => common.toggleFav(rep.name)}
            onRun={() => common.runReport(rep.name)}
          />
        ))}
        {collapsible && (
          <button onClick={() => setExpanded(e => !e)} className="text-sm text-blue-600 hover:underline mt-1">
            {expanded ? 'Less...' : 'More...'}
          </button>
        )}
      </div>
    </div>
  );
}

function CustomReportsColumn({ canSeeSql, setView, favorites, toggleFav, runReport }: {
  canSeeSql: boolean; setView: (v: ViewKey) => void; favorites: string[]; toggleFav: (n: string) => void; runReport: (n: string) => void;
}) {
  const links: { label: string; view: ViewKey; show: boolean }[] = [
    { label: 'SQL Reports', view: 'sql', show: canSeeSql },
    { label: 'YSR Reports', view: 'ysr', show: true },
    { label: 'Report Builder', view: 'builder', show: true },
  ];
  const favCustom = favorites.filter(n => customReportNames.has(n));
  return (
    <div className="break-inside-avoid mb-6">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-800 mb-2">
        <Layers className="w-4 h-4 text-blue-600" />Custom Reports
      </h3>
      <div>
        {links.filter(l => l.show).map(l => (
          <div key={l.label} className="py-1">
            <button onClick={() => setView(l.view)} className="text-sm text-blue-600 hover:underline text-left">{l.label}</button>
          </div>
        ))}
        {favCustom.length > 0 && (
          <>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mt-3 mb-1">Starred</p>
            {favCustom.map(name => (
              <ReportLink key={name} item={{ name }} isFav={true} onToggleFav={() => toggleFav(name)} onRun={() => runReport(name)} />
            ))}
          </>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Views                                                              */
/* ------------------------------------------------------------------ */

function AllReportsView({ cats, canSeeSql, search, common, setView, favLookup }: {
  cats: CategoryKey[]; canSeeSql: boolean; search: string; common: CommonProps; setView: (v: ViewKey) => void; favLookup: Record<string, string>;
}) {
  const favShown = common.favorites.filter(f => !customReportNames.has(f) && f.toLowerCase().includes(search.toLowerCase()));
  return (
    <div>
      {favShown.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-2 mb-2">
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            <h3 className="text-sm font-semibold text-amber-800">My Reports</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {favShown.map(name => (
              <div key={name} className="group inline-flex items-center gap-1.5 bg-white border rounded-lg pl-3 pr-1.5 py-1">
                <button onClick={() => common.runReport(name)} className="text-sm text-blue-600 hover:underline" title={favLookup[name]}>{name}</button>
                <button onClick={() => common.toggleFav(name)} className="text-amber-400 hover:text-amber-500" aria-label="Unfavorite"><Star className="w-3.5 h-3.5 fill-amber-400" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="[column-fill:balance] columns-1 md:columns-2 xl:columns-4 gap-8">
        {cats.map(k => <CategoryColumn key={k} cat={catalog[k]} common={common} search={search} />)}
        {search.trim().length === 0 && <CustomReportsColumn canSeeSql={canSeeSql} setView={setView} favorites={common.favorites} toggleFav={common.toggleFav} runReport={common.runReport} />}
      </div>
    </div>
  );
}

function FavoritesView({ favorites, toggleFav, runReport, search }: {
  favorites: string[]; favLookup: Record<string, string>; toggleFav: (n: string) => void; runReport: (n: string) => void; search: string;
}) {
  const term = search.toLowerCase();
  const catalogFavs = favorites.filter(f => !customReportNames.has(f) && f.toLowerCase().includes(term));
  const customFavs = favorites.filter(f => customReportNames.has(f) && f.toLowerCase().includes(term));
  const hasAny = catalogFavs.length > 0 || customFavs.length > 0;
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
        <h2 className="text-lg font-semibold text-gray-900">My Reports</h2>
      </div>
      {!hasAny ? (
        <div className="bg-white rounded-xl border p-12 text-center text-gray-500">
          <Star className="w-10 h-10 mx-auto mb-3 text-gray-300" />
          No favorites yet. Star any report to pin it here.
        </div>
      ) : (
        <>
          {catalogFavs.length > 0 && (
            <div className="bg-white rounded-xl border p-5">
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-0">
                {catalogFavs.map(name => (
                  <ReportLink key={name} item={{ name }} isFav={true} onToggleFav={() => toggleFav(name)} onRun={() => runReport(name)} />
                ))}
              </div>
            </div>
          )}
          {customFavs.length > 0 && (
            <>
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-blue-600" />
                <h2 className="text-lg font-semibold text-gray-900">My Custom Reports</h2>
              </div>
              <div className="bg-white rounded-xl border p-5">
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-0">
                  {customFavs.map(name => (
                    <ReportLink key={name} item={{ name }} isFav={true} onToggleFav={() => toggleFav(name)} onRun={() => runReport(name)} />
                  ))}
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

function SingleCategoryView({ cat, common, search }: { cat: CategoryDef; common: CommonProps; search: string }) {
  const Icon = cat.icon;
  const reports = cat.reports.filter(rep => rep.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-5 h-5 text-blue-600" />
        <h2 className="text-lg font-semibold text-gray-900">{cat.label} Reports</h2>
        {cat.partial && <span className="text-xs text-gray-400">(partial list — more exist in production)</span>}
      </div>
      <div className="bg-white rounded-xl border p-5">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-0">
          {reports.map(rep => (
            <ReportLink key={rep.name} item={rep} isFav={common.favorites.includes(rep.name)} onToggleFav={() => common.toggleFav(rep.name)} onRun={() => common.runReport(rep.name)} />
          ))}
        </div>
      </div>
    </div>
  );
}

function YsrView({ favorites, toggleFav, runReport, search }: { favorites: string[]; toggleFav: (n: string) => void; runReport: (n: string) => void; search: string }) {
  const rows = ysrReports.filter(r => r.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <FileText className="w-5 h-5 text-blue-600" />
        <h2 className="text-lg font-semibold text-gray-900">YSR Reports</h2>
      </div>
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="w-10 px-4 py-3" />
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Report</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Report File</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Last Run</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map(row => (
              <tr key={row.name} className="hover:bg-gray-50 group">
                <td className="px-4 py-3">
                  <button onClick={() => toggleFav(row.name)} className="text-gray-300 hover:text-amber-400" aria-label="Favorite">
                    <Star className={`w-4 h-4 ${favorites.includes(row.name) ? 'fill-amber-400 text-amber-400' : ''}`} />
                  </button>
                </td>
                <td className="px-4 py-3 font-medium text-gray-900">{row.name}</td>
                <td className="px-4 py-3 text-sm text-gray-500 font-mono">{row.fileName}</td>
                <td className="px-4 py-3 text-sm text-gray-500"><span className="inline-flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />{row.lastRun}</span></td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => runReport(row.name)} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 inline-flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play className="w-3.5 h-3.5" />Run
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SqlView({ favorites, toggleFav, runReport, search }: { favorites: string[]; toggleFav: (n: string) => void; runReport: (n: string) => void; search: string }) {
  const rows = sqlReports.filter(r2 => r2.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <Database className="w-5 h-5 text-blue-600" />
        <h2 className="text-lg font-semibold text-gray-900">SQL Reports</h2>
        <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">Administrator</span>
      </div>
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="w-10 px-4 py-3" />
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Report</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Script File</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Last Run</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map(row => (
              <tr key={row.name} className="hover:bg-gray-50 group">
                <td className="px-4 py-3">
                  <button onClick={() => toggleFav(row.name)} className="text-gray-300 hover:text-amber-400" aria-label="Favorite">
                    <Star className={`w-4 h-4 ${favorites.includes(row.name) ? 'fill-amber-400 text-amber-400' : ''}`} />
                  </button>
                </td>
                <td className="px-4 py-3 font-medium text-gray-900">{row.name}</td>
                <td className="px-4 py-3 text-sm text-gray-500 font-mono">{row.fileName}</td>
                <td className="px-4 py-3 text-sm text-gray-500"><span className="inline-flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />{row.lastRun}</span></td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => runReport(row.name)} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 inline-flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play className="w-3.5 h-3.5" />Run
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ReportBuilderView({ addToast }: { addToast: (m: string, t?: Toast['type']) => void }) {
  const fields = ['Property', 'Unit', 'Resident', 'Lease Start', 'Lease End', 'Market Rent', 'Balance', 'Status'];
  const [selected, setSelected] = useState<string[]>(['Property', 'Unit', 'Resident']);
  const toggle = (f: string) => setSelected(p => p.includes(f) ? p.filter(x => x !== f) : [...p, f]);
  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <Hammer className="w-5 h-5 text-blue-600" />
        <h2 className="text-lg font-semibold text-gray-900">Report Builder</h2>
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Data Source</h3>
          <select className="w-full px-3 py-2 border rounded-lg text-sm mb-4">
            <option>Residential — Lease</option>
            <option>Residential — Ledger</option>
            <option>Maintenance — Work Order</option>
          </select>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Available Fields</h3>
          <div className="space-y-1">
            {fields.map(f => (
              <label key={f} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                <input type="checkbox" checked={selected.includes(f)} onChange={() => toggle(f)} className="rounded" />{f}
              </label>
            ))}
          </div>
        </div>
        <div className="lg:col-span-2 bg-white rounded-xl border p-5 flex flex-col">
          <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2"><Layers className="w-4 h-4" />Columns</h3>
          <div className="flex-1 border-2 border-dashed rounded-lg p-4 min-h-40">
            {selected.length === 0 ? (
              <p className="text-sm text-gray-400 text-center mt-8">Select fields to add columns</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {selected.map(f => (
                  <span key={f} className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg text-sm">
                    {f}<button onClick={() => toggle(f)} className="hover:text-blue-900"><X className="w-3.5 h-3.5" /></button>
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <button onClick={() => addToast('Preview generated', 'info')} className="px-4 py-2 border rounded-lg text-sm font-medium hover:bg-gray-50">Preview</button>
            <button onClick={() => addToast('Custom report saved', 'success')} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">Save Report</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function RCDateField() {
  return (
    <div className="flex items-center border border-gray-300 rounded bg-white overflow-hidden">
      <input className="flex-1 px-2 py-[5px] text-sm text-gray-700 focus:outline-none min-w-0 w-0" />
      <button type="button" className="px-1.5 border-l border-gray-200 text-gray-400 hover:text-gray-600 flex items-center py-[5px]">
        <Calendar className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

function RCMonthYearField() {
  return (
    <div className="flex items-center border border-gray-300 rounded bg-white overflow-hidden">
      <input placeholder="Month And Year" className="flex-1 px-2 py-[5px] text-sm text-gray-700 placeholder-gray-400 focus:outline-none min-w-0 w-0" />
      <button type="button" className="px-1.5 border-l border-gray-200 text-gray-400 hover:text-gray-600 flex items-center py-[5px]">
        <Calendar className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

function RCMultiField({ placeholder = '' }: { placeholder?: string }) {
  return (
    <div className="flex items-center border border-gray-300 rounded bg-white overflow-hidden">
      <input placeholder={placeholder} className="flex-1 px-2 py-[5px] text-sm text-gray-700 placeholder-gray-400 focus:outline-none min-w-0 w-0" />
      <button type="button" className="px-2 border-l border-gray-200 text-gray-500 hover:text-gray-700 py-[5px] text-xs font-bold leading-none">···</button>
    </div>
  );
}

function ResidentialCorrespondenceView({ addToast }: { addToast: (m: string, t?: Toast['type']) => void }) {
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [reportType, setReportType] = useState('');
  const [checks, setChecks] = useState({
    printBlank: false, includeLeaseHolders: false, attachDocs: false,
    showPortal: false, mergePdf: false, markCopy: false, publishSharepoint: false,
  });

  const fld = 'w-full border border-gray-300 rounded px-2 py-[5px] text-sm text-gray-700 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white';
  const lbl = 'block text-xs text-gray-600 mb-0.5 whitespace-nowrap';
  const req = <span className="text-red-500"> *</span>;

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold text-gray-900 mb-5">Residential Correspondence</h1>

      {/* Resident Filter */}
      <h2 className="text-sm font-semibold text-gray-800 mb-3">Resident Filter</h2>

      {/* Row 1 – 6 fields */}
      <div className="grid grid-cols-6 gap-3 mb-3">
        <div>
          <label className={lbl}>Property{req}</label>
          <div className="flex items-center border border-gray-300 rounded bg-white px-1.5 gap-1 min-h-[31px]">
            <span className="inline-flex items-center gap-0.5 bg-gray-100 border border-gray-200 rounded px-1.5 py-0.5 text-xs text-gray-700 whitespace-nowrap">
              The Hendry (hendry)
              <button type="button" className="ml-0.5 text-gray-400 hover:text-gray-600"><X className="w-2.5 h-2.5" /></button>
            </span>
            <button type="button" className="ml-auto text-gray-500 hover:text-gray-700 text-xs font-bold shrink-0 px-1 leading-none">···</button>
          </div>
        </div>
        <div><label className={lbl}>Unit Type</label><RCMultiField placeholder="Select Unit Type..." /></div>
        <div><label className={lbl}>Unit</label><RCMultiField placeholder="Select Units..." /></div>
        <div><label className={lbl}>Resident</label><RCMultiField placeholder="Select Resident..." /></div>
        <div>
          <label className={lbl}>Status{req}</label>
          <select value={status} onChange={e => setStatus(e.target.value)} className={fld}>
            <option value="">--- Select ---</option>
            <option>Current</option><option>Notice</option><option>Past</option><option>Future</option>
          </select>
        </div>
        <div><label className={lbl}>Document Date</label><RCDateField /></div>
      </div>

      {/* Row 2 – 7 fields */}
      <div className="grid grid-cols-7 gap-3 mb-3">
        <div><label className={lbl}>Lease Charge Month</label><RCMonthYearField /></div>
        <div><label className={lbl}>Post Month From{req}</label><RCMonthYearField /></div>
        <div><label className={lbl}>Post Month To{req}</label><RCMonthYearField /></div>
        <div><label className={lbl}>Trans From Date</label><RCDateField /></div>
        <div><label className={lbl}>Trans To Date</label><RCDateField /></div>
        <div><label className={lbl}>Move In From Date</label><RCDateField /></div>
        <div><label className={lbl}>Move In To Date</label><RCDateField /></div>
      </div>

      {/* Row 3 – 8 fields */}
      <div className="grid grid-cols-8 gap-3">
        <div><label className={lbl}>Move Out From Date</label><RCDateField /></div>
        <div><label className={lbl}>Move Out To Date</label><RCDateField /></div>
        <div><label className={lbl}>Amount Owed From</label><input className={fld} /></div>
        <div><label className={lbl}>Amount Owed To</label><input className={fld} /></div>
        <div><label className={lbl}>(Lease From) From</label><RCDateField /></div>
        <div><label className={lbl}>(Lease From) To</label><RCDateField /></div>
        <div><label className={lbl}>(Lease To) From</label><RCDateField /></div>
        <div><label className={lbl}>(Lease To) To</label><RCDateField /></div>
      </div>

      <hr className="my-5 border-gray-200" />

      {/* Create/Email Documents */}
      <h2 className="text-sm font-semibold text-gray-800 mb-3">Create/Email Documents</h2>

      {/* Row 1 – 5 fields */}
      <div className="grid grid-cols-5 gap-3 mb-4">
        <div>
          <label className={lbl}>Category{req}</label>
          <select value={category} onChange={e => setCategory(e.target.value)} className={fld}>
            <option value="" /><option>Lease</option><option>Notice</option><option>Move In</option><option>Move Out</option>
          </select>
        </div>
        <div>
          <label className={lbl}>Report Type{req}</label>
          <select value={reportType} onChange={e => setReportType(e.target.value)} className={fld}>
            <option value="" /><option>Standard</option><option>Custom</option>
          </select>
        </div>
        <div><label className={lbl}>Display Charge Codes</label><RCMultiField /></div>
        <div><label className={lbl}>Having Charge</label><RCMultiField /></div>
        <div>
          <label className={lbl}>Roommate Type</label>
          <select className={fld}>
            <option value="" /><option>All</option><option>Primary</option><option>Roommate</option>
          </select>
        </div>
      </div>

      {/* Checkboxes */}
      <div className="grid grid-cols-4 gap-x-8 gap-y-2.5">
        {([
          ['printBlank', 'Print Blank', false],
          ['includeLeaseHolders', 'Include All Lease Holders', true],
          ['attachDocs', 'Attach Documents', false],
          ['showPortal', 'Show on Portal', false],
          ['mergePdf', 'Merge Documents In Single PDF', false],
          ['markCopy', 'Mark Documents as "Copy"', false],
          ['publishSharepoint', 'Publish to Sharepoint', false],
        ] as [keyof typeof checks, string, boolean][]).map(([key, label, link]) => (
          <label key={key} className="flex items-center gap-1.5 text-sm cursor-pointer select-none">
            <input
              type="checkbox"
              checked={checks[key]}
              onChange={() => setChecks(p => ({ ...p, [key]: !p[key] }))}
              className="rounded border-gray-300 w-3.5 h-3.5 shrink-0"
            />
            <span className={link ? 'text-blue-600 hover:underline' : 'text-gray-700'}>{label}</span>
          </label>
        ))}
      </div>

      {/* Action buttons */}
      <div className="flex justify-end gap-2 mt-8 pt-4 border-t border-gray-200">
        <button onClick={() => addToast('Displaying results', 'info')} className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700">Display</button>
        <button onClick={() => addToast('Generating documents…', 'success')} className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700">Generate Documents</button>
        <button onClick={() => addToast('Email Documents', 'info')} className="px-4 py-1.5 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700">Email Documents</button>
      </div>
    </div>
  );
}

function SchedulerView({ packets, setPackets, addToast }: { packets: typeof initialPackets; setPackets: React.Dispatch<React.SetStateAction<typeof initialPackets>>; addToast: (m: string, t?: Toast['type']) => void }) {
  const remove = (id: number) => { setPackets(p => p.filter(x => x.id !== id)); addToast('Packet deleted', 'info'); };
  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <CalendarClock className="w-5 h-5 text-blue-600" />
        <h2 className="text-lg font-semibold text-gray-900">Report Packet Scheduler</h2>
        <div className="flex-1" />
        <button onClick={() => addToast('New packet builder coming soon', 'info')} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 flex items-center gap-2">
          <Plus className="w-4 h-4" />Create Packet
        </button>
      </div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {packets.map(p => (
          <div key={p.id} className="bg-white rounded-xl border p-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center"><Package className="w-5 h-5 text-blue-600" /></div>
                <div className="font-medium text-gray-900">{p.name}</div>
              </div>
              <button onClick={() => remove(p.id)} className="text-gray-300 hover:text-red-500" aria-label="Delete"><Trash2 className="w-4 h-4" /></button>
            </div>
            <dl className="mt-4 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-gray-500">Reports</dt><dd className="text-gray-800 font-medium">{p.reports}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">Schedule</dt><dd className="text-gray-800 font-medium">{p.frequency}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">Next run</dt><dd className="text-gray-800 font-medium">{p.nextRun}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500 flex items-center gap-1"><Mail className="w-3.5 h-3.5" />Recipients</dt><dd className="text-gray-800 font-medium">{p.recipients}</dd></div>
            </dl>
            <div className="flex gap-2 mt-4">
              <button onClick={() => addToast(`Editing “${p.name}”`, 'info')} className="flex-1 px-3 py-1.5 border rounded-lg text-sm font-medium hover:bg-gray-50 flex items-center justify-center gap-1.5"><Settings className="w-3.5 h-3.5" />Edit</button>
              <button onClick={() => addToast(`Running “${p.name}” now`, 'success')} className="flex-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 flex items-center justify-center gap-1.5"><Play className="w-3.5 h-3.5" />Run Now</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
