import LegalShell from "@/components/LegalShell";
import { PRO_PRICE } from "@/lib/pricing";

export default function Page() {
  return (
    <LegalShell
      title="Terms of Service"
      updated="January 2, 2027"
      sections={[
        { h: "About Trading Journals", p: ["Trading Journals is a tool for recording and reviewing your own trades. It shows statistics and charts based on the data you enter. It is not a broker, and it does not place trades."] },
        { h: "Not financial advice", p: ["Nothing on this site is investment, trading, tax or legal advice. Statistics such as win rate, profit factor or R:R describe your past entries only and do not predict future results. Trading involves risk of loss, and all trading decisions are yours."] },
        { h: "Your account", p: ["You must give a valid email address and keep your login secure. You are responsible for the data you enter and for activity on your account. We may suspend an account that is used to abuse the service, attempt to bypass limits, or submit false payment details."] },
        { h: "Plans and payment", p: [
          "The Free plan allows 30 trades per month and 1 screenshot per trade. The Pro plan costs ₹" + PRO_PRICE + " for 30 days and allows unlimited trades, one extra journal for a second trading account, up to 5 screenshots per trade, and CSV and PDF export.",
          "Payment is made by UPI to the ID shown on the Upgrade page. After paying, you submit the UTR (transaction reference). We check the payment by hand, and Pro is switched on for 30 days after approval. Pro does not renew automatically. Prices and features may change for future periods.",
        ] },
        { h: "Fair use", p: ["Do not upload unlawful content, try to access other users' data, or attempt to break or overload the service. Screenshots you upload should be your own trading screenshots."] },
        { h: "Availability", p: ["We work to keep the service running, but it is provided as is, without a guarantee of uninterrupted access. We may change or stop features with reasonable notice where possible."] },
        { h: "Limits of liability", p: ["To the extent allowed by law, we are not liable for trading losses, or for indirect losses arising from your use of the service. Keep your own backup of important records, for example with the CSV export."] },
        { h: "Contact", p: ["Questions about these terms: teamaasifrezabusiness@gmail.com."] },
      ]}
    />
  );
}
