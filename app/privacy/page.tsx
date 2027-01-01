import LegalShell from "@/components/LegalShell";

export default function Page() {
  return (
    <LegalShell
      title="Privacy Policy"
      updated="January 2, 2027"
      sections={[
        { h: "What we collect", p: ["Account data: your email address and login details. Trading data: the trades, notes, strategies, accounts and screenshots you enter. Payment data: the UTR, amount, payment date, and the payment screenshot if you upload one. Basic technical data needed to keep you signed in."] },
        { h: "How we use it", p: ["To run your journal, show your statistics, check your payments, switch on Pro, and prevent abuse. We do not sell your data and we do not show advertising."] },
        { h: "Who can see it", p: ["Your trades, notes and screenshots are visible only to you. The site admin can see account details and payment records (email, UTR, amount, date, proof image) in order to verify payments and support you."] },
        { h: "Where it is stored", p: ["Your data is stored with our infrastructure providers: Supabase (database, login and file storage) and Vercel (website hosting). Files are kept in private storage and are shared only through short-lived links."] },
        { h: "Keeping and deleting data", p: ["We keep your data while your account is active. You can export your trades as CSV with Pro. To have your account and data deleted, email teamaasifrezabusiness@gmail.com from your registered address. Payment records may be kept for accounting and fraud checks."] },
        { h: "Security", p: ["Access to data is restricted per user in the database, and admin actions are logged. No online service is perfectly secure, so please use a strong, unique password."] },
        { h: "Changes and contact", p: ["We may update this policy and will change the date above when we do. Questions: teamaasifrezabusiness@gmail.com."] },
      ]}
    />
  );
}
