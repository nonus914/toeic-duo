import React from 'react';
import type { ToeicDocument } from '../../../types/toeic';
import { EmailDoc } from './EmailDoc';
import { SlackChatDoc } from './SlackChatDoc';
import { InvoiceDoc } from './InvoiceDoc';
import { BoardingPassDoc } from './BoardingPassDoc';
import { JobNoticeDoc } from './JobNoticeDoc';

export interface DocumentRendererProps {
  doc: ToeicDocument;
  renderText?: (text: string) => React.ReactNode;
}

export const DocumentRenderer: React.FC<DocumentRendererProps> = ({ doc, renderText }) => {
  if (doc.docType) {
    switch (doc.docType) {
      case 'email':
        return <EmailDoc doc={doc} renderText={renderText} />;
      case 'slack':
        return <SlackChatDoc doc={doc} renderText={renderText} />;
      case 'invoice':
        return <InvoiceDoc doc={doc} renderText={renderText} />;
      case 'boarding-pass':
        return <BoardingPassDoc doc={doc} renderText={renderText} />;
      case 'job-notice':
        return <JobNoticeDoc doc={doc} renderText={renderText} />;
    }
  }

  switch (doc.type) {
    case 'email':
      return <EmailDoc doc={doc} renderText={renderText} />;
    case 'chat':
      return <SlackChatDoc doc={doc} renderText={renderText} />;
    case 'invoice':
      return <InvoiceDoc doc={doc} renderText={renderText} />;
    case 'schedule':
      return <BoardingPassDoc doc={doc} renderText={renderText} />;
    case 'memo':
    case 'notice':
    case 'article':
    case 'form':
    default:
      return <JobNoticeDoc doc={doc} renderText={renderText} />;
  }
};
