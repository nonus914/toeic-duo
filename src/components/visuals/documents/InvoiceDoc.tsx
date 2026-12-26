import React from 'react';
import { ReceiptText } from 'lucide-react';
import type { DocProps } from './EmailDoc';

export const InvoiceDoc: React.FC<DocProps> = ({ doc, renderText = (t) => t }) => {
  const lines = doc.content.split('\n').map((l) => l.trim()).filter(Boolean);
  let vendor = '';
  let invoiceNo = '';
  let date = '';
  let total = '';
  let terms = '';
  const items: Array<{ label: string; amount: string }> = [];

  for (const line of lines) {
    if (/^vendor:/i.test(line)) vendor = line.replace(/^vendor:\s*/i, '');
    else if (/^invoice\s*#?:/i.test(line)) invoiceNo = line.replace(/^invoice\s*#?:\s*/i, '');
    else if (/^date:/i.test(line)) date = line.replace(/^date:\s*/i, '');
    else if (/^total\s*due:/i.test(line)) total = line.replace(/^total\s*due:\s*/i, '');
    else if (/^payment\s*terms:/i.test(line)) terms = line.replace(/^payment\s*terms:\s*/i, '');
    else if (line.startsWith('-')) {
      const cleaned = line.replace(/^-\s*/, '');
      const idx = cleaned.lastIndexOf(':');
      items.push(
        idx > 0
          ? { label: cleaned.slice(0, idx).trim(), amount: cleaned.slice(idx + 1).trim() }
          : { label: cleaned, amount: '' },
      );
    }
  }

  return (
    <div className="min-w-0 max-w-full overflow-hidden rounded-2xl border-2 border-[#E5E5E5] bg-white p-3 space-y-2.5 text-xs dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-2 rounded-xl bg-[#F8FAFC] p-2.5 border border-[#E5E5E5] dark:bg-slate-800">
        <div className="min-w-0">
          <div className="flex items-center gap-1 text-[10px] font-black uppercase text-[#1899D6]">
            <ReceiptText className="h-3.5 w-3.5 shrink-0" />
            Facture
          </div>
          <div className="break-words text-sm font-black text-[#3C3C3C] dark:text-white">
            {renderText(vendor || doc.title)}
          </div>
        </div>
        <div className="text-right font-mono shrink-0">
          {invoiceNo && <div className="font-black text-[#3C3C3C] dark:text-white">#{invoiceNo}</div>}
          {date && <div className="text-[10px] font-bold text-[#777777]">{date}</div>}
        </div>
      </div>

      {items.length > 0 ? (
        <div className="overflow-x-auto max-w-full">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b-2 border-[#E5E5E5] text-left text-[10px] font-black uppercase text-[#777777]">
                <th className="py-1 pr-2">Article</th>
                <th className="py-1 pl-2 text-right">Montant</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, idx) => (
                <tr key={idx} className="border-b border-[#F0F0F0] dark:border-slate-700">
                  <td className="py-1.5 pr-2 font-bold text-[#3C3C3C] dark:text-slate-100 break-words">
                    {renderText(it.label)}
                  </td>
                  <td className="py-1.5 pl-2 text-right font-mono font-black whitespace-nowrap">
                    {renderText(it.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="whitespace-pre-line break-words font-semibold">{renderText(doc.content)}</div>
      )}

      {total && (
        <div className="flex items-center justify-between rounded-xl bg-[#E8F9D4] px-3 py-2 border border-[#58CC02]/40">
          <span className="text-[10px] font-black uppercase text-[#2D6803]">Total dû</span>
          <span className="font-mono text-sm font-black text-[#2D6803]">{renderText(total)}</span>
        </div>
      )}
      {terms && <div className="text-[10px] font-bold text-[#777777]">Conditions : {renderText(terms)}</div>}
    </div>
  );
};
