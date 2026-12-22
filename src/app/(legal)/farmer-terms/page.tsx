import { LegalPage, LegalContent } from "@/components/legal-page";
import type { LegalLanguage } from "@/components/legal-text";

const { SectionHeading, Paragraph, List } = LegalContent;

export const metadata = {
  title: "Farmer Terms",
};

const LINKS: Record<LegalLanguage, string> = {
  en: "/farmer-terms",
  rw: "/farmer-terms?lang=rw",
};

function English() {
  return (
    <>
      <SectionHeading>Introduction</SectionHeading>
      <Paragraph>
        These terms apply to farmers who sell produce through the Food Bundles
        marketplace. By registering and accepting these terms, you confirm that
        you have read and understood them.
      </Paragraph>

      <SectionHeading>1. Getting your produce to the collection point</SectionHeading>
      <Paragraph>
        Farmers cover the cost of reaching the aggregation point shown in the
        offer. Aggregation points are chosen to be easy to reach and are part of
        the Food Bundles marketplace.
      </Paragraph>

      <SectionHeading>2. Quality rules and refused produce</SectionHeading>
      <Paragraph>Produce you deliver must be:</Paragraph>
      <List
        items={[
          "Fresh and not rotten.",
          "Free of pests and damage.",
          "Sorted and clean.",
          "The right size or ripeness for the offer.",
        ]}
      />
      <Paragraph>
        You can call the designated aggregator to discuss the quality rules
        before you deliver. Produce that does not meet the rules is refused. It
        stays your property and you take it back.
      </Paragraph>

      <SectionHeading>3. When produce becomes Food Bundles&apos; property</SectionHeading>
      <Paragraph>
        Produce becomes the property of Food Bundles once the aggregator has
        received the quantity and you have been paid the agreed price for it.
      </Paragraph>

      <SectionHeading>4. Payment</SectionHeading>
      <List
        items={[
          "You are paid immediately after your produce is received, in cash or by MoMo.",
          "Food Bundles does not deduct any fees. You receive the exact agreed amount.",
          "The only charges are those of the payment method you choose, such as MoMo transfer charges.",
        ]}
      />

      <SectionHeading>5. Vouchers</SectionHeading>
      <Paragraph>
        Vouchers follow the terms you accepted when you applied for them,
        including how they are repaid and any penalties.
      </Paragraph>

      <SectionHeading>6. Wrong payments</SectionHeading>
      <Paragraph>
        Report a wrong payment immediately to the aggregator or to Food Bundles.
        Food Bundles resolves wrong payments within 7 days.
      </Paragraph>
    </>
  );
}

function Kinyarwanda() {
  return (
    <>
      <SectionHeading>Intangiriro</SectionHeading>
      <Paragraph>
        Aya mabwiriza agenga abahinzi bagurisha umusaruro wabo ku isoko rya
        Food Bundles. Iyo wiyandikishije kandi ukemera aya mabwiriza, uba
        wemeje ko wayasomye kandi wayumvise.
      </Paragraph>

      <SectionHeading>1. Kugeza umusaruro ku ikusanyirizo</SectionHeading>
      <Paragraph>
        Umuhinzi yiyishyurira urugendo rugana ku ikusanyirizo ryagaragajwe mu
        cyifuzo. Amakusanyirizo atoranywa ahantu byoroshye kugera kandi ni ay&apos;isoko
        rya Food Bundles.
      </Paragraph>

      <SectionHeading>2. Ubuziranenge n&apos;umusaruro wanzwe</SectionHeading>
      <Paragraph>Umusaruro uzana ugomba kuba:</Paragraph>
      <List
        items={[
          "Mushya kandi utabora.",
          "Udafite udukoko cyangwa ibyangiritse.",
          "Watoranyijwe kandi usukuye.",
          "Ufite ubunini cyangwa ukuze ku rugero rusabwa mu cyifuzo.",
        ]}
      />
      <Paragraph>
        Ushobora guhamagara ukusanya wagenwe ukamubaza ibijyanye n&apos;ubuziranenge
        mbere yo kuzana umusaruro. Umusaruro utujuje ibisabwa ntiwemerwa. Ukomeza
        kuba uwawe, kandi uwusubirana.
      </Paragraph>

      <SectionHeading>3. Igihe umusaruro uba uwa Food Bundles</SectionHeading>
      <Paragraph>
        Umusaruro uba uwa Food Bundles ukusanya amaze kwakira ingano yawo, kandi
        wamaze kwishyurwa igiciro mwumvikanyeho.
      </Paragraph>

      <SectionHeading>4. Ubwishyu</SectionHeading>
      <List
        items={[
          "Wishyurwa ako kanya nyuma y'uko umusaruro wawe wakiriwe, mu ntoki cyangwa kuri MoMo.",
          "Food Bundles nta mafaranga ikata. Wishyurwa amafaranga nyayo mwumvikanyeho.",
          "Amafaranga yonyine yishyurwa ni ay'uburyo bwo kwishyura wahisemo, nk'ay'ikoherezwa rya MoMo.",
        ]}
      />

      <SectionHeading>5. Voucher</SectionHeading>
      <Paragraph>
        Voucher zikurikiza amabwiriza wemeye igihe wazisabaga, harimo uko
        zishyurwa n&apos;ibihano byose bishobora kubaho.
      </Paragraph>

      <SectionHeading>6. Ubwishyu bwakozwe nabi</SectionHeading>
      <Paragraph>
        Ubwishyu bwakozwe nabi bumenyeshwa ako kanya ukusanya cyangwa Food
        Bundles. Food Bundles ibukemura mu minsi 7.
      </Paragraph>
    </>
  );
}

export default async function FarmerTermsPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  const { lang } = await searchParams;
  const language: LegalLanguage = lang === "rw" ? "rw" : "en";

  return (
    <LegalPage
      title={language === "rw" ? "Amabwiriza y'Umuhinzi" : "Farmer Terms"}
      description={
        language === "rw"
          ? "Uko kugurisha umusaruro wawe kuri Food Bundles bikorwa: kuwugeza ku ikusanyirizo, ubuziranenge, nyirawo n'ubwishyu."
          : "How selling your produce to Food Bundles works: delivery, quality, ownership and payment."
      }
      lastUpdated={language === "rw" ? "21 Ukuboza 2026" : "December 21, 2026"}
      language={language}
      languageLinks={LINKS}
    >
      {language === "rw" ? <Kinyarwanda /> : <English />}
    </LegalPage>
  );
}
