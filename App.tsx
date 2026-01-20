
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { LegalCase, SuitNature, CaseStage } from './types';
import { TRANSLATIONS, ScalesIcon } from './constants';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

// UI Components
const Input = ({ label, value, onChange, placeholder = "", type = "text" }: any) => (
  <div className="flex flex-col space-y-1 w-full group">
    <label className="text-xs font-bold text-slate-500 uppercase tracking-tight group-focus-within:text-blue-600 transition-colors">
      {label}
    </label>
    <input
      type={type}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="border border-slate-200 bg-slate-50/50 rounded-lg px-3 py-2.5 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none transition-all"
    />
  </div>
);

const Radio = ({ label, checked, onChange, name }: any) => (
  <label className="flex items-center space-x-3 cursor-pointer group">
    <div className="relative flex items-center justify-center">
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="peer h-5 w-5 cursor-pointer appearance-none rounded-full border border-slate-300 checked:border-blue-600 transition-all"
      />
      <span className="absolute h-2.5 w-2.5 rounded-full bg-blue-600 opacity-0 peer-checked:opacity-100 transition-opacity"></span>
    </div>
    <span className={`text-sm font-semibold transition-colors ${checked ? 'text-blue-700' : 'text-slate-600 group-hover:text-slate-800'}`}>
      {label}
    </span>
  </label>
);

const Button = ({ children, onClick, variant = 'primary', className = "", disabled = false }: any) => {
  const variants: any = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-200',
    secondary: 'bg-white text-blue-600 border border-blue-200 hover:bg-blue-50 shadow-slate-100',
    success: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-200',
    danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-rose-200',
  };
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`px-4 py-2 rounded-lg font-bold shadow-sm transition-all active:scale-95 disabled:opacity-50 disabled:scale-100 flex items-center justify-center space-x-2 ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

const App: React.FC = () => {
  const [cases, setCases] = useState<LegalCase[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [activeCase, setActiveCase] = useState<Partial<LegalCase>>({
    id: Date.now().toString(),
    client: { name: '', contact: '', email: '', address: '' },
    nature: SuitNature.FAMILY,
    caseNumber: '',
    courtNumber: '',
    presenting: '',
    filingDate: '',
    plaintiff: '',
    defendant: '',
    stage: CaseStage.FILING,
    updatedAt: Date.now()
  });

  // Load from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('paklaw_cases');
    if (saved) {
      try {
        setCases(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse cases", e);
      }
    }
  }, []);

  // Save to localStorage whenever cases array changes
  useEffect(() => {
    localStorage.setItem('paklaw_cases', JSON.stringify(cases));
  }, [cases]);

  // Auto-save activeCase to cases array (Debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!activeCase.id) return;
      
      setCases((prev) => {
        const index = prev.findIndex(c => c.id === activeCase.id);
        if (index === -1) return prev; // Don't auto-create until manual save/add
        
        const updated = [...prev];
        updated[index] = { ...updated[index], ...activeCase, updatedAt: Date.now() } as LegalCase;
        
        // Only update if something actually changed to avoid loop
        if (JSON.stringify(prev[index]) === JSON.stringify(updated[index])) return prev;
        
        return updated;
      });
    }, 1000);

    return () => clearTimeout(timer);
  }, [activeCase]);

  const handleSave = () => {
    if (!activeCase.client?.name || !activeCase.caseNumber) {
      alert("Please enter Client Name and Case Number — براہ کرم کلائنٹ کا نام اور کیس نمبر درج کریں");
      return;
    }
    
    setIsSyncing(true);
    const newCase = { ...activeCase, updatedAt: Date.now() } as LegalCase;
    
    setCases((prev) => {
      const exists = prev.find((c) => c.id === newCase.id);
      if (exists) {
        return prev.map((c) => (c.id === newCase.id ? newCase : c));
      }
      return [newCase, ...prev];
    });

    setTimeout(() => {
      setIsSyncing(false);
      alert("Case saved successfully! — کیس کامیابی کے ساتھ محفوظ کر لیا گیا!");
    }, 500);
  };

  const handleAddNew = () => {
    setActiveCase({
      id: Date.now().toString(),
      client: { name: '', contact: '', email: '', address: '' },
      nature: SuitNature.FAMILY,
      caseNumber: '',
      courtNumber: '',
      presenting: '',
      filingDate: '',
      plaintiff: '',
      defendant: '',
      stage: CaseStage.FILING,
      updatedAt: Date.now()
    });
  };

  const filteredCases = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return cases.filter(c => 
      c.client.name.toLowerCase().includes(q) || 
      c.caseNumber.toLowerCase().includes(q) ||
      c.nature.toLowerCase().includes(q) ||
      c.criminal?.firNumber?.toLowerCase().includes(q) ||
      c.courtNumber?.toLowerCase().includes(q)
    );
  }, [cases, searchQuery]);

  // EXPORT FUNCTIONS
  const exportToExcel = (dataToExport = [activeCase as LegalCase]) => {
    const ws = XLSX.utils.json_to_sheet(dataToExport.map(c => ({
      'Client Name': c.client.name,
      'Nature': c.nature,
      'Case #': c.caseNumber,
      'Court #': c.courtNumber,
      'Plaintiff': c.plaintiff,
      'Defendant': c.defendant,
      'Stage': c.stage,
      'Date': c.filingDate,
      'FIR #': c.criminal?.firNumber || 'N/A',
      'Contact': c.client.contact
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Cases");
    XLSX.writeFile(wb, `PakLaw_Cases_${Date.now()}.xlsx`);
  };

  const exportToPdf = (dataToExport = [activeCase as LegalCase]) => {
    const doc = new jsPDF() as any;
    doc.setFontSize(18);
    doc.setTextColor(37, 99, 235);
    doc.text("PakLaw Case Report", 14, 20);
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 28);

    const tableData = dataToExport.map(c => [
      c.client.name,
      c.nature,
      c.caseNumber,
      c.plaintiff,
      c.defendant,
      c.stage,
      c.filingDate
    ]);

    doc.autoTable({
      head: [['Client', 'Nature', 'Case #', 'Plaintiff', 'Defendant', 'Stage', 'Date']],
      body: tableData,
      startY: 35,
      theme: 'striped',
      headStyles: { fillStyle: '#2563eb' },
    });
    doc.save(`PakLaw_Report_${Date.now()}.pdf`);
  };

  const exportToGmail = () => {
    const c = activeCase as LegalCase;
    const subject = encodeURIComponent(`Legal Case: ${c.caseNumber} - ${c.client.name}`);
    const body = encodeURIComponent(
      `Case Details / کیس کی تفصیلات:\n\n` +
      `Client / کلائنٹ: ${c.client.name}\n` +
      `Nature / نوعیت: ${c.nature}\n` +
      `Case # / کیس نمبر: ${c.caseNumber}\n` +
      `Court # / عدالت نمبر: ${c.courtNumber}\n` +
      `Stage / مرحلہ: ${c.stage}\n` +
      `Filing Date / تاریخ: ${c.filingDate}\n\n` +
      `Generated by PakLaw Management System`
    );
    window.open(`mailto:?subject=${subject}&body=${body}`);
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50/30">
      {/* Sidebar - Saved Cases */}
      <aside className="w-full md:w-80 lg:w-96 bg-white border-r border-slate-200 shadow-xl flex flex-col h-screen overflow-hidden sticky top-0 z-20">
        <div className="p-5 border-b bg-blue-600 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <ScalesIcon className="w-9 h-9" />
            <h1 className="text-xl font-bold urdu-text leading-tight drop-shadow-sm">{TRANSLATIONS.appName}</h1>
          </div>
          {isSyncing && (
            <div className="w-2 h-2 rounded-full bg-white animate-pulse shadow-glow"></div>
          )}
        </div>
        
        <div className="p-4 bg-white border-b sticky top-0 z-10">
          <div className="relative">
            <input
              type="text"
              placeholder={TRANSLATIONS.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 focus:outline-none transition-all bg-slate-50"
            />
            <svg className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50/50">
          <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-2 py-2 border-b border-slate-100 flex justify-between items-center">
            <span>{TRANSLATIONS.savedCases}</span>
            <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">{filteredCases.length}</span>
          </h2>
          {filteredCases.length === 0 ? (
            <div className="text-center py-12 flex flex-col items-center opacity-40">
              <ScalesIcon className="w-12 h-12 text-slate-300 mb-2" />
              <p className="text-sm font-medium">{TRANSLATIONS.noCases}</p>
            </div>
          ) : (
            filteredCases.map((c) => (
              <div
                key={c.id}
                onClick={() => setActiveCase(c)}
                className={`p-4 rounded-xl cursor-pointer border transition-all duration-200 group relative overflow-hidden ${
                  activeCase.id === c.id 
                    ? 'bg-white border-blue-500 shadow-md ring-4 ring-blue-500/5' 
                    : 'bg-white border-slate-100 hover:border-blue-200 hover:shadow-sm'
                }`}
              >
                {activeCase.id === c.id && <div className="absolute left-0 top-0 w-1 h-full bg-blue-600"></div>}
                <div className="flex justify-between items-start mb-1">
                  <span className={`font-bold transition-colors truncate pr-2 ${activeCase.id === c.id ? 'text-blue-700' : 'text-slate-800 group-hover:text-blue-600'}`}>
                    {c.client.name || 'Untitled Client'}
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tighter ${
                    c.nature === SuitNature.CRIMINAL ? 'bg-rose-50 text-rose-600' : 
                    c.nature === SuitNature.REVENUE ? 'bg-amber-50 text-amber-600' :
                    'bg-blue-50 text-blue-600'
                  }`}>
                    {c.nature}
                  </span>
                </div>
                <div className="text-xs text-slate-500 font-mono">Case No: {c.caseNumber || '---'}</div>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-50">
                   <div className="flex items-center text-[10px] font-bold text-slate-400">
                     <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                     {c.filingDate || 'No Date'}
                   </div>
                   <div className="text-[10px] font-bold text-emerald-600 uppercase italic">{c.stage}</div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-5 border-t bg-white shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
          <Button variant="primary" className="w-full py-3 text-base" onClick={handleAddNew}>
            {TRANSLATIONS.addNew}
          </Button>
        </div>
      </aside>

      {/* Main Content Form */}
      <main className="flex-1 p-4 md:p-8 lg:p-12 h-screen overflow-y-auto overflow-x-hidden">
        <div className="max-w-5xl mx-auto">
          
          <div className="bg-white/90 backdrop-blur-md shadow-2xl rounded-2xl border border-white overflow-hidden animate-in fade-in zoom-in duration-500">
            
            {/* Header Sticky Actions */}
            <div className="bg-slate-50/80 backdrop-blur px-6 py-4 border-b flex flex-wrap gap-4 items-center justify-between sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <ScalesIcon className="text-blue-600 w-6 h-6" />
                </div>
                <div>
                   <h2 className="text-lg font-black text-slate-800 tracking-tight">
                    {activeCase.id && cases.some(c => c.id === activeCase.id) ? 'Edit Record' : 'Create New Record'}
                  </h2>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{activeCase.id}</p>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-2">
                <Button variant="success" onClick={handleSave}>{TRANSLATIONS.saveCase}</Button>
                <div className="flex border rounded-lg overflow-hidden shadow-sm">
                  <button onClick={() => exportToPdf()} className="px-3 py-2 bg-white hover:bg-slate-50 border-r text-xs font-bold text-slate-600 transition-colors">PDF</button>
                  <button onClick={() => exportToExcel()} className="px-3 py-2 bg-white hover:bg-slate-50 border-r text-xs font-bold text-slate-600 transition-colors">EXCEL</button>
                  <button onClick={exportToGmail} className="px-3 py-2 bg-white hover:bg-slate-50 text-xs font-bold text-slate-600 transition-colors">EMAIL</button>
                </div>
                <Button variant="danger" className="text-xs" onClick={() => exportToExcel(cases)}>{TRANSLATIONS.exportAll}</Button>
              </div>
            </div>

            <div className="p-8 space-y-12">
              {/* Section: Client Info */}
              <section className="space-y-6">
                <div className="flex items-center space-x-3">
                  <div className="w-1.5 h-8 bg-blue-600 rounded-full"></div>
                  <h3 className="text-xl font-black text-slate-800 urdu-text tracking-tight">{TRANSLATIONS.clientInfo}</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input label={TRANSLATIONS.clientName} value={activeCase.client?.name} onChange={(v: string) => setActiveCase({...activeCase, client: {...activeCase.client!, name: v}})} />
                  <Input label={TRANSLATIONS.contact} value={activeCase.client?.contact} onChange={(v: string) => setActiveCase({...activeCase, client: {...activeCase.client!, contact: v}})} />
                  <Input label={TRANSLATIONS.email} type="email" value={activeCase.client?.email} onChange={(v: string) => setActiveCase({...activeCase, client: {...activeCase.client!, email: v}})} />
                  <Input label={TRANSLATIONS.address} value={activeCase.client?.address} onChange={(v: string) => setActiveCase({...activeCase, client: {...activeCase.client!, address: v}})} />
                </div>
              </section>

              {/* Section: Nature of Suit */}
              <section className="space-y-6">
                <div className="flex items-center space-x-3">
                  <div className="w-1.5 h-8 bg-blue-600 rounded-full"></div>
                  <h3 className="text-xl font-black text-slate-800 urdu-text tracking-tight">{TRANSLATIONS.natureOfSuit}</h3>
                </div>
                <div className="flex flex-wrap gap-4 p-6 bg-slate-50/50 rounded-2xl border border-slate-100 shadow-inner">
                  {Object.values(SuitNature).map((n) => (
                    <div key={n} className={`px-4 py-2 rounded-xl transition-all ${activeCase.nature === n ? 'bg-white shadow-md' : ''}`}>
                      <Radio
                        name="nature"
                        label={n}
                        checked={activeCase.nature === n}
                        onChange={() => setActiveCase({ ...activeCase, nature: n })}
                      />
                    </div>
                  ))}
                </div>
              </section>

              {/* Section: Common Case Fields */}
              <section className="space-y-6">
                <div className="flex items-center space-x-3">
                  <div className="w-1.5 h-8 bg-blue-600 rounded-full"></div>
                  <h3 className="text-xl font-black text-slate-800 urdu-text tracking-tight">{TRANSLATIONS.commonFields}</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Input label={TRANSLATIONS.caseNumber} value={activeCase.caseNumber} onChange={(v: string) => setActiveCase({...activeCase, caseNumber: v})} />
                  <Input label={TRANSLATIONS.courtNumber} value={activeCase.courtNumber} onChange={(v: string) => setActiveCase({...activeCase, courtNumber: v})} />
                  <Input label={TRANSLATIONS.presenting} value={activeCase.presenting} onChange={(v: string) => setActiveCase({...activeCase, presenting: v})} />
                  <Input label={TRANSLATIONS.filingDate} type="date" value={activeCase.filingDate} onChange={(v: string) => setActiveCase({...activeCase, filingDate: v})} />
                  <Input label={TRANSLATIONS.plaintiff} value={activeCase.plaintiff} onChange={(v: string) => setActiveCase({...activeCase, plaintiff: v})} />
                  <Input label={TRANSLATIONS.defendant} value={activeCase.defendant} onChange={(v: string) => setActiveCase({...activeCase, defendant: v})} />
                </div>
              </section>

              {/* Conditional Section: Criminal Fields */}
              {activeCase.nature === SuitNature.CRIMINAL && (
                <section className="space-y-6 animate-in slide-in-from-top duration-500">
                  <div className="flex items-center space-x-3">
                    <div className="w-1.5 h-8 bg-rose-600 rounded-full"></div>
                    <h3 className="text-xl font-black text-slate-800 urdu-text tracking-tight">{TRANSLATIONS.criminalFields}</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 bg-rose-50/30 p-8 rounded-2xl border border-rose-100 shadow-sm">
                    <Input label={TRANSLATIONS.firNumber} value={activeCase.criminal?.firNumber} onChange={(v: string) => setActiveCase({...activeCase, criminal: {...(activeCase.criminal || {} as any), firNumber: v}})} />
                    <Input label={TRANSLATIONS.policeStation} value={activeCase.criminal?.policeStation} onChange={(v: string) => setActiveCase({...activeCase, criminal: {...(activeCase.criminal || {} as any), policeStation: v}})} />
                    <Input label={TRANSLATIONS.offence} value={activeCase.criminal?.offence} onChange={(v: string) => setActiveCase({...activeCase, criminal: {...(activeCase.criminal || {} as any), offence: v}})} />
                    <Input label={TRANSLATIONS.complainant} value={activeCase.criminal?.complainant} onChange={(v: string) => setActiveCase({...activeCase, criminal: {...(activeCase.criminal || {} as any), complainant: v}})} />
                    <Input label={TRANSLATIONS.accused} value={activeCase.criminal?.accused} onChange={(v: string) => setActiveCase({...activeCase, criminal: {...(activeCase.criminal || {} as any), accused: v}})} />
                  </div>
                </section>
              )}

              {/* Conditional Section: Revenue Workflow */}
              {activeCase.nature === SuitNature.REVENUE && (
                <section className="space-y-6 animate-in slide-in-from-top duration-500">
                  <div className="flex items-center space-x-3">
                    <div className="w-1.5 h-8 bg-amber-600 rounded-full"></div>
                    <h3 className="text-xl font-black text-slate-800 urdu-text tracking-tight">{TRANSLATIONS.revenueWorkflow}</h3>
                  </div>
                  <div className="flex flex-col md:flex-row gap-4 p-8 bg-amber-50/30 rounded-2xl border border-amber-100">
                    {['filing — درخواست', 'evidence — شہادت', 'argument — دلائل', 'decision — فیصلہ'].map((stepText, idx) => {
                      const stepId = ['filing', 'evidence', 'argument', 'decision'][idx];
                      return (
                        <button
                          key={stepId}
                          onClick={() => setActiveCase({...activeCase, revenue: { workflowStep: stepId as any }})}
                          className={`flex-1 p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${
                            activeCase.revenue?.workflowStep === stepId 
                              ? 'bg-white border-amber-500 shadow-lg scale-105 z-10' 
                              : 'bg-transparent border-amber-100 text-amber-800/50 hover:bg-white/50'
                          }`}
                        >
                          <span className="text-[10px] font-black uppercase">Step {idx + 1}</span>
                          <span className="text-sm font-bold text-center urdu-text">{stepText}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Section: Stages Timeline */}
              <section className="space-y-6">
                <div className="flex items-center space-x-3">
                  <div className="w-1.5 h-8 bg-emerald-600 rounded-full"></div>
                  <h3 className="text-xl font-black text-slate-800 urdu-text tracking-tight">{TRANSLATIONS.caseStage}</h3>
                </div>
                <div className="relative flex flex-col md:flex-row items-center gap-2">
                  <div className="absolute top-1/2 left-0 w-full h-1 bg-slate-100 -translate-y-1/2 hidden md:block"></div>
                  {Object.values(CaseStage).map((s, idx) => (
                    <button
                      key={s}
                      onClick={() => setActiveCase({...activeCase, stage: s})}
                      className={`relative z-10 flex-1 w-full md:w-auto px-6 py-4 rounded-2xl border-2 font-black transition-all duration-300 ${
                        activeCase.stage === s 
                          ? 'bg-emerald-600 text-white border-emerald-500 shadow-xl shadow-emerald-200 -translate-y-1 scale-105' 
                          : 'bg-white text-slate-400 border-slate-100 hover:border-emerald-200'
                      }`}
                    >
                      <div className="text-[10px] mb-1 opacity-70">STAGE 0{idx+1}</div>
                      <div className="text-sm">{s}</div>
                    </button>
                  ))}
                </div>
              </section>
            </div>
            
            <div className="p-8 bg-slate-50/50 border-t flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="text-slate-400 text-xs font-medium flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                Auto-saving to offline storage...
              </div>
              <Button variant="success" className="w-full md:w-auto px-16 py-4 text-xl shadow-xl shadow-emerald-200" onClick={handleSave}>
                {TRANSLATIONS.saveCase}
              </Button>
            </div>
          </div>

          <footer className="mt-12 text-center text-slate-400 pb-12">
            <p className="text-xs font-bold uppercase tracking-widest">PakLaw Management System v1.2</p>
            <p className="text-[10px] mt-1 opacity-60">Production Ready • Court Friendly • Secure & Offline</p>
          </footer>
        </div>
      </main>
    </div>
  );
};

export default App;
