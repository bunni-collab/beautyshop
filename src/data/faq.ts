export interface FaqItem {
  q: string;
  a: string;
}

export const SEED_FAQ: FaqItem[] = [
  {
    q: 'How long does delivery take in Pakistan?',
    a: 'Major cities (Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad) typically receive parcels within 2–3 working days. Nationwide delivery takes 3–5 working days.',
  },
  {
    q: 'Which payment methods do you accept?',
    a: 'We accept Cash on Delivery (COD) nationwide, as well as Easypaisa, JazzCash, and Bank Transfer (IBFT) with manual receipt verification.',
  },
  {
    q: 'Is this the official ORIFLAME corporate website?',
    a: 'No. This boutique is operated by an independent seller / Brand Partner serving Pakistani customers with curated beauty products and personal support.',
  },
  {
    q: 'How do I verify an Easypaisa or JazzCash payment?',
    a: 'Select Easypaisa, JazzCash, or Bank Transfer at checkout, transfer the grand total, enter your Transaction ID, and attach a screenshot. Our team verifies it manually before dispatching.',
  },
  {
    q: 'Can I return or exchange a product?',
    a: 'Yes. Unopened, sealed products in original packaging are eligible for return or exchange within 7 days of delivery. Submit a request on our Customer Support page with your Tracking ID.',
  },
];
