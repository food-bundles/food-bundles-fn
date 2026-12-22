import { LegalPage, LegalContent } from "@/components/legal-page";
import type { LegalLanguage } from "@/components/legal-text";

const { SectionHeading, SubHeading, Paragraph, List } = LegalContent;

export const metadata = {
  title: "Farmer App Privacy",
};

const LINKS: Record<LegalLanguage, string> = {
  en: "/farmer-privacy",
  rw: "/farmer-privacy?lang=rw",
};

function English() {
  return (
    <>
      <SectionHeading>In short</SectionHeading>
      <List
        variant="bullets"
        items={[
          "We collect only what we need to register you, collect your produce and pay you.",
          "We never sell your personal data.",
          "Your location is read only while the app is open, and only when you ask for it.",
          "You can delete your account and your data inside the app, at any time.",
        ]}
      />

      <SectionHeading>1. What we collect</SectionHeading>
      <SubHeading>What you give us</SubHeading>
      <List
        variant="bullets"
        items={[
          "Your name, and your phone number or email address.",
          "Your password. We store it in protected form, never as plain text.",
          "Your province, district and sector.",
          "Your farm profile and the crops you grow.",
          "Messages you send to our support team.",
        ]}
      />
      <SubHeading>What the app records</SubHeading>
      <List
        variant="bullets"
        items={[
          "Your sales, the payments made to you and the phone number a payment was sent to.",
          "Your vouchers and their repayments, if you apply for one.",
          "Your sign-in history, for the security of your account.",
        ]}
      />

      <SectionHeading>2. Your location</SectionHeading>
      <Paragraph>
        The app asks for permission to use your location. It is used only to
        find the collection site nearest to your farm and to save your farm
        location. The app reads your location only while it is open and only
        when you use those features. It does not track you in the background.
        If you say no, you can still use the app and choose your area by hand.
      </Paragraph>

      <SectionHeading>3. Why we use your information</SectionHeading>
      <List
        variant="bullets"
        items={[
          "To create your account and keep it secure.",
          "To match your produce with offers and collection sites.",
          "To pay you, by cash or MoMo, and to keep a record of it.",
          "To manage vouchers and their repayment.",
          "To answer your questions and give you support.",
          "To meet accounting, tax and anti-fraud laws.",
        ]}
      />

      <SectionHeading>4. Who can see it</SectionHeading>
      <Paragraph>We do not sell your personal data. It is shared only where needed:</Paragraph>
      <List
        variant="bullets"
        items={[
          "The aggregator who receives your produce sees your name and what you delivered.",
          "Payment providers, such as the mobile money service that sends you your payment.",
          "Government or regulators, when the law requires it.",
        ]}
      />
      <Paragraph>
        Customers who buy produce see where it comes from in general terms.
        They do not see your name or contact details.
      </Paragraph>

      <SectionHeading>5. How we protect it</SectionHeading>
      <Paragraph>
        Your sign-in is kept in the secure storage of your phone. Our staff
        open your data only when their work needs it. No system is completely
        safe, so keep your password private and tell us at once if you think
        someone else is using your account.
      </Paragraph>

      <SectionHeading>6. How long we keep it</SectionHeading>
      <Paragraph>
        We keep your data while your account is open. Records of sales,
        payments and vouchers are kept for as long as accounting and tax law
        requires, even after you delete your account.
      </Paragraph>

      <SectionHeading>7. Your choices</SectionHeading>
      <List
        variant="bullets"
        items={[
          "See and correct your details in the app.",
          "Turn off location permission in your phone settings at any time.",
          "Delete your account and personal data yourself in the app.",
          "Ask us what we hold about you, or ask us to delete it.",
        ]}
      />
      <Paragraph>
        To delete your account, see{" "}
        <a href="/delete-account" className="underline">
          how to delete your account
        </a>
        . For anything else, contact us below. We may ask you to prove the
        account is yours first.
      </Paragraph>

      <SectionHeading>8. Age</SectionHeading>
      <Paragraph>
        The Farmer App is for people aged 18 and over. We do not knowingly
        collect data from children.
      </Paragraph>

      <SectionHeading>9. Changes</SectionHeading>
      <Paragraph>
        If we change this policy we will update the date at the top of this
        page. If the change matters to you, we will also tell you in the app.
      </Paragraph>

      <SectionHeading>10. Contact us</SectionHeading>
      <List
        variant="bullets"
        items={[
          "Email: info@food.rw",
          "Phone: +250 788 963 267",
          "Address: KG 5 Ave, Kigali, Rwanda",
        ]}
      />
    </>
  );
}

function Kinyarwanda() {
  return (
    <>
      <SectionHeading>Muri make</SectionHeading>
      <List
        variant="bullets"
        items={[
          "Dukusanya gusa ibyo dukeneye kugira ngo tukwandike, dukusanye umusaruro wawe kandi tukwishyure.",
          "Ntituzigera tugurisha amakuru yawe bwite.",
          "Aho uri hasomwa gusa mu gihe porogaramu ifunguye, kandi ari uko wabisabye.",
          "Ushobora gusiba konti yawe n'amakuru yawe muri porogaramu, igihe icyo ari cyo cyose.",
        ]}
      />

      <SectionHeading>1. Ibyo dukusanya</SectionHeading>
      <SubHeading>Ibyo utwiha</SubHeading>
      <List
        variant="bullets"
        items={[
          "Izina ryawe, na nimero yawe ya telefone cyangwa imeyili.",
          "Ijambo ryawe ry'ibanga. Ribikwa mu buryo burinzwe, ntiribikwa uko ryanditse.",
          "Intara, akarere n'umurenge.",
          "Umwirondoro w'umurima wawe n'ibihingwa ukura.",
          "Ubutumwa wohereje ku itsinda ry'ubufasha.",
        ]}
      />
      <SubHeading>Ibyo porogaramu yandika</SubHeading>
      <List
        variant="bullets"
        items={[
          "Ibyo wagurishije, ubwishyu wahawe, na nimero ya telefone ubwishyu bwoherejweho.",
          "Voucher zawe n'uko zishyurwa, niba wazisabye.",
          "Amateka y'uko winjiye, kugira ngo konti yawe irindwe.",
        ]}
      />

      <SectionHeading>2. Aho uri</SectionHeading>
      <Paragraph>
        Porogaramu iragusaba uruhushya rwo gukoresha aho uri. Rukoreshwa gusa mu
        gushaka ikusanyirizo riri hafi y&apos;umurima wawe no kubika aho umurima wawe
        uri. Porogaramu isoma aho uri gusa mu gihe ifunguye kandi ukoresha ibyo
        bikorwa. Ntikukurikirana inyuma. Niba ubyanze, ushobora gukomeza gukoresha
        porogaramu ukihitiramo aho uherereye.
      </Paragraph>

      <SectionHeading>3. Impamvu dukoresha amakuru yawe</SectionHeading>
      <List
        variant="bullets"
        items={[
          "Kugufungurira konti no kuyirinda.",
          "Guhuza umusaruro wawe n'ibyifuzo n'amakusanyirizo.",
          "Kukwishyura, mu ntoki cyangwa kuri MoMo, no kubika inyandiko y'ubwishyu.",
          "Gucunga voucher n'uko zishyurwa.",
          "Gusubiza ibibazo byawe no kuguha ubufasha.",
          "Kubahiriza amategeko y'ibaruramari, imisoro no kurwanya uburiganya.",
        ]}
      />

      <SectionHeading>4. Ababibona</SectionHeading>
      <Paragraph>Ntitugurisha amakuru yawe bwite. Asangizwa gusa aho bikenewe:</Paragraph>
      <List
        variant="bullets"
        items={[
          "Ukusanya wakira umusaruro wawe abona izina ryawe n'ibyo wazanye.",
          "Abatanga serivisi zo kwishyura, nka serivisi ya mobile money igutumaho ubwishyu.",
          "Leta cyangwa inzego zibishinzwe, igihe itegeko ribisaba.",
        ]}
      />
      <Paragraph>
        Abakiriya bagura umusaruro babona aho waturutse mu magambo rusange gusa.
        Ntibabona izina ryawe cyangwa uko bakuvugisha.
      </Paragraph>

      <SectionHeading>5. Uko tuyarinda</SectionHeading>
      <Paragraph>
        Ibyo winjiriyeho bibikwa mu bubiko bwizewe bwa telefone yawe. Abakozi
        bacu bafungura amakuru yawe gusa igihe akazi kabo kabikeneye. Nta buryo
        burinda byose neza, bityo ujye ubika ijambo ryawe ry&apos;ibanga kandi
        utumenyeshe vuba niba ukeka ko hari undi ukoresha konti yawe.
      </Paragraph>

      <SectionHeading>6. Igihe tuyabika</SectionHeading>
      <Paragraph>
        Tubika amakuru yawe igihe cyose konti yawe ifunguye. Inyandiko z&apos;ibyagurishijwe,
        ubwishyu na voucher zibikwa igihe cyose amategeko y&apos;ibaruramari n&apos;imisoro
        abisaba, ndetse na nyuma yo gusiba konti yawe.
      </Paragraph>

      <SectionHeading>7. Ibyo wihitiramo</SectionHeading>
      <List
        variant="bullets"
        items={[
          "Kureba no gukosora amakuru yawe muri porogaramu.",
          "Kuzimya uruhushya rwo gukoresha aho uri mu igenamiterere rya telefone yawe igihe icyo ari cyo cyose.",
          "Gusiba konti yawe n'amakuru yawe bwite ubwawe muri porogaramu.",
          "Kutubaza amakuru dufite kuri wowe, cyangwa kudusaba kuyasiba.",
        ]}
      />
      <Paragraph>
        Kugira ngo usibe konti yawe, reba{" "}
        <a href="/delete-account" className="underline">
          uko usiba konti yawe
        </a>
        . Ku bindi byose, tuvugishe hepfo. Dushobora kubanza kugusaba kwemeza ko
        konti ari iyawe.
      </Paragraph>

      <SectionHeading>8. Imyaka</SectionHeading>
      <Paragraph>
        Farmer App ni iy&apos;abantu bafite imyaka 18 no hejuru. Ntitwakusanya ku
        bushake amakuru y&apos;abana.
      </Paragraph>

      <SectionHeading>9. Impinduka</SectionHeading>
      <Paragraph>
        Nitugira icyo duhindura kuri iyi politiki, tuzavugurura itariki iri hejuru
        y&apos;uru rupapuro. Niba impinduka ikureba cyane, tuzakubwira kandi muri
        porogaramu.
      </Paragraph>

      <SectionHeading>10. Tuvugishe</SectionHeading>
      <List
        variant="bullets"
        items={[
          "Imeyili: info@food.rw",
          "Telefone: +250 788 963 267",
          "Aderesi: KG 5 Ave, Kigali, u Rwanda",
        ]}
      />
    </>
  );
}

export default async function FarmerPrivacyPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  const { lang } = await searchParams;
  const language: LegalLanguage = lang === "rw" ? "rw" : "en";

  return (
    <LegalPage
      title={language === "rw" ? "Ibanga ry'Umuhinzi" : "Farmer App Privacy"}
      description={
        language === "rw"
          ? "Ibyo Farmer App izi kuri wowe, impamvu, ababibona, n'uburyo ubigenzura."
          : "What the Farmer App knows about you, why, who sees it, and how you stay in control."
      }
      lastUpdated={language === "rw" ? "21 Ukuboza 2026" : "December 21, 2026"}
      language={language}
      languageLinks={LINKS}
    >
      {language === "rw" ? <Kinyarwanda /> : <English />}
    </LegalPage>
  );
}
