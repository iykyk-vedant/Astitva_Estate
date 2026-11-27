# Interface design notes

The visual update uses the open-source [UI UX Pro Max skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) as design guidance. Its design-system search for a trustworthy fintech/Web3 investor dashboard recommended a restrained grid, IBM Plex Sans, navy surfaces, warm gold for primary actions, clear contrast, and visible keyboard focus. We retained Astitva's existing layout and applied those recommendations to the evidence workflow.

The interface distinguishes three sources: fictional scenario content, optional live Solana account reads, and generated AI text. These states have text labels and do not depend on color alone. The primary path is Overview → Evidence → Distribution → Investor AI, with Placement and Auditor views available from persistent navigation. View selection updates the URL fragment for a direct link.

Responsive checks covered 375, 768, 1024, and 1440 pixel viewports. The narrow layout uses a dismissible navigation drawer, two-column summary cards, and full-width evidence panels. Controls use visible focus rings, minimum 44 pixel touch height where applicable, and reduced-motion support.
