import { LegalPage, LegalContent } from "@/components/legal-page";

const { SectionHeading, Paragraph, List } = LegalContent;

export const metadata = {
  title: "Delete your account",
};

// The public account deletion page that Google Play links to from the store listing
export default function DeleteAccountPage() {
  return (
    <LegalPage
      title="Delete your Farmer App account"
      description="How to delete your account in the Farmer App, and what happens to your data."
    >
      <SectionHeading>Delete it in the app</SectionHeading>
      <List
        items={[
          "Open the Farmer App and sign in.",
          "Go to Settings.",
          "Tap Delete my account, at the bottom of the screen.",
          "Enter your password and confirm.",
        ]}
      />

      <SectionHeading>Ask us to delete it</SectionHeading>
      <Paragraph>
        If you cannot use the app, email info@food.rw or call +250 788 963 267
        and ask us to delete your account. Tell us the phone number or email you
        signed up with. We will check that the account is yours before deleting
        it.
      </Paragraph>

      <SectionHeading>What is deleted</SectionHeading>
      <List
        variant="bullets"
        items={[
          "Your name, phone number, email and password.",
          "Your farm profile, crops and exact farm location.",
          "Your security and sign-in history.",
        ]}
      />

      <SectionHeading>What is kept</SectionHeading>
      <Paragraph>
        Records of past sales, payments and vouchers are kept for as long as
        accounting and tax law requires. This includes the phone number a
        payment was sent to. Messages you sent to our support team are also
        kept.
      </Paragraph>
      <Paragraph>
        An account cannot be deleted while a sale is still waiting for payment
        or a voucher is not repaid. Contact us and we will help you settle it
        first. If you also use FoodBundles as a customer, that account stays.
      </Paragraph>
    </LegalPage>
  );
}
