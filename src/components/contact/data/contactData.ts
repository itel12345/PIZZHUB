// src/components/contact/data/contactData.ts
//
// Only statements the app itself can back up. The earlier hardcoded personal
// email, phone number, street address and opening hours were removed (they
// were unverified), and so were FAQ answers that promised delivery times or
// a "support team" channel that does not exist on this site.

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Do you offer pickup instead of delivery?",
    answer: "Yes. Choose Pickup as your delivery method at checkout.",
  },
  {
    question: "What payment methods do you accept?",
    answer:
      "You can pay with Cash on Delivery, or pay online with Paystack. The online options available are shown at checkout.",
  },
];
