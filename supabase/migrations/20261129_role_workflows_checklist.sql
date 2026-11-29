-- Expand the issuer's private evidence categories to match the nine-item
-- ETHGlobal demonstration checklist (eight required categories plus one optional).
-- These categories do not imply title verification or legal compliance.
alter table public.asset_documents
  drop constraint if exists asset_documents_document_type_check;

alter table public.asset_documents
  add constraint asset_documents_document_type_check check (
    document_type in (
      'property_card', 'sale_deed', 'index_ii', 'encumbrance_certificate',
      'approved_plans', 'occupancy_certificate', 'property_tax_receipt',
      'valuation_report', 'lease_agreement',
      'valuation', 'lease', 'title_search', 'distribution', 'other'
    )
  );
