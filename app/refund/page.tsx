import LegalShell from "@/components/LegalShell";
import { PRO_PRICE } from "@/lib/pricing";

export default function Page() {
  return (
    <LegalShell
      title="Refund Policy"
      updated="January 2, 2027"
      sections={[
        { h: "Pro plan", p: ["Pro costs ₹" + PRO_PRICE + " for 30 days and is paid by UPI. It does not renew automatically, so you will never be charged again unless you pay again yourself."] },
        { h: "When we refund", p: ["We will refund the full amount if: you paid but Pro was not switched on within 48 hours of submitting your UTR and we cannot fix it, or you paid the same period twice by mistake."] },
        { h: "When we do not refund", p: ["Once Pro has been switched on and you have used it, the payment for that 30-day period is not refundable. We also do not refund for accounts suspended for breaking the Terms."] },
        { h: "How to ask", p: ["Email teamaasifrezabusiness@gmail.com from your registered address with your UTR and the payment date. Approved refunds are sent back to the same UPI account within 7 working days."] },
      ]}
    />
  );
}
