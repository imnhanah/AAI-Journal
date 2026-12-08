// Small checks about the V8 case-study format that need no editor library.
// Kept apart from caseStudyRichFormat.js so the app's first download does not carry the whole text editor.
const newNodes = new Set(['taskList', 'taskItem', 'table', 'tableRow', 'tableCell', 'tableHeader', 'caseStudyObject']);
const newMarks = new Set(['highlight', 'textStyle']);

export function usesV8CaseStudyContent(node) {
  if (!node || typeof node !== 'object') return false;
  if (newNodes.has(node.type) || (node.marks || []).some(mark => newMarks.has(mark.type))) return true;
  const { textAlign, rotation, flipX, flipY, wrap } = node.attrs || {};
  if (textAlign || rotation || flipX || flipY || wrap) return true;
  return (node.content || []).some(usesV8CaseStudyContent);
}

export const caseStudyLibraryUsesV8 = library => library?.caseStudyDocumentProtocol === 'v8' || ['studies', 'personalTemplates'].some(field =>
  (library?.[field] || []).some(entry => usesV8CaseStudyContent(entry.richDocument?.content) ||
    Object.values(entry.sectionDocuments || {}).some(document => usesV8CaseStudyContent(document?.content))));

export const caseStudyV8CloudEnabled = (env = import.meta.env) =>
  env?.PROD === true && env?.VITE_CASE_STUDY_V8_ENABLED !== 'false';
