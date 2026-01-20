
import React from 'react';

export const TRANSLATIONS = {
  appName: 'PakLaw Management — پاک لا مینجمنٹ',
  searchPlaceholder: 'Search cases... — مقدمات تلاش کریں...',
  addNew: '+ Add New Case — نیا کیس شامل کریں',
  saveCase: 'Save Case — کیس محفوظ کریں',
  savedCases: 'Saved Cases — محفوظ شدہ مقدمات',
  clientInfo: 'Client Information — کلائنٹ کی معلومات',
  clientName: 'Client Name — کلائنٹ کا نام',
  contact: 'Contact — رابطہ',
  email: 'Email — ای میل',
  address: 'Address — پتہ',
  natureOfSuit: 'Nature of Suit — دعویٰ کی نوعیت',
  commonFields: 'Case Details — کیس کی تفصیلات',
  caseNumber: 'Case Number — کیس نمبر',
  courtNumber: 'Court Number — عدالت نمبر',
  presenting: 'Presenting / Advocate — وکیل / پیش کنندہ',
  filingDate: 'Filing/Hiring Date — تاریخ داخلہ / خدمات',
  plaintiff: 'Plaintiff / Petitioner — مدعی / سائل',
  defendant: 'Defendant / Respondent — مدعا علیہ / ذمہ دار',
  caseStage: 'Current Stage — موجودہ مرحلہ',
  criminalFields: 'Criminal Specifics — فوجداری تفصیلات',
  firNumber: 'FIR Number — ایف آئی آر نمبر',
  policeStation: 'Police Station — تھانہ',
  offence: 'Offence — جرم',
  complainant: 'Complainant — مستغیث',
  accused: 'Accused — ملزم',
  revenueWorkflow: 'Revenue Workflow — ریونیو ورک فلو',
  exportPdf: 'Export PDF — پی ڈی ایف نکالیں',
  exportExcel: 'Export Excel — ایکسل نکالیں',
  exportGmail: 'Export to Gmail — جی میل بھیجیں',
  exportAll: 'Export All — تمام ایکسپورٹ کریں',
  noCases: 'No cases found. — کوئی کیس نہیں ملا۔',
};

export const ScalesIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>
    <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>
    <path d="M7 21h10"/>
    <path d="M12 3v18"/>
    <path d="M3 7h18"/>
  </svg>
);
