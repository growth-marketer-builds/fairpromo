import { describe, expect, it } from "vitest";
import { check, guessMarkets, PACKS } from "../src/core/index.js";

// Added after the final audit on 6 December 2026. Each line here was missed, or wrongly handed back, before.
const run = (text: string, country = "GB", contentType = "social") =>
  check(text, PACKS, { contentType, audience: "retail", countries: [country], excludedCountries: [], channels: ["social"] } as never);
const ids = (text: string, country = "GB") => run(text, country).findings.map((f) => f.ruleId);

describe("Markdown emphasis with underscores", () => {
  it("reads _guaranteed_ and __risk-free__ as the words", () => {
    const r = ids("# Corvane Bond\n\nReturns are _guaranteed_. This fund is __risk-free__.\n\nCapital at risk.");
    expect(r).toContain("uk-fca/guaranteed-protected-secure");
    expect(r).toContain("uk-fca/risk-free-language");
    expect(ids("Corvane Fund: _100% safe_ for your savings.")).not.toEqual([]);
  });
  it("leaves an underscore inside a name alone", () => {
    expect(ids("Our new_product_name launches today.")).toEqual([]);
  });
});

describe("UK credit ads", () => {
  for (const line of [
    "Loans from 5.9%. Apply today at Brindle Loans.",
    "Loans at 5.9%. Apply now.",
    "Brindle car finance from £199 a month.",
  ])
    it(`asks for the representative example: ${line}`, () => expect(ids(line).some((i) => i.startsWith("uk-fca-credit/representative-example"))).toBe(true));
  it("reads money in the account within minutes as a trigger for the APR", () => {
    expect(ids("Brindle Loans. Money in your account in 10 minutes.")).toContain("uk-fca-credit/apr-trigger");
  });
  it("uses the UK credit pack, not the general check, for a payday ad", () => {
    const r = ids("Brindle Quick Cash: no credit check. Everyone is approved. Money in your account in 10 minutes. Just £29 a month.");
    expect(r).toContain("uk-fca-credit/apr-trigger");
    expect(r).not.toContain("ai-and-advertising-claims/credit-cost-missing");
  });
});

describe("a line a rule asked about", () => {
  it("is handed back as asked, never as a line no rule matched", () => {
    const r = run("Get a Brindle loan at 5.9% APR.");
    expect(r.findings.length).toBeGreaterThan(0);
    for (const u of r.unread ?? []) expect(u.asked).toBe(true);
  });
});

describe("standard warnings", () => {
  it("counts the US risk statement as a warning", () => {
    const r = run("Join our webinar on how bond ladders work.\nAll investing involves risk, including the possible loss of the money you invest.", "US");
    expect(r.unread ?? []).toEqual([]);
    const r2 = run("Investing involves risk, including the possible loss of principal.\nRegistration does not imply a certain level of skill or training.", "US");
    expect(r2.unread ?? []).toEqual([]);
  });
  it("counts every warning a pack inserts as a warning line", () => {
    for (const p of PACKS)
      for (const rule of p.rules) {
        if (!rule.insert || /\[/.test(rule.insert)) continue;
        const r = run(`Corvane runs a webinar on Thursday.\n${rule.insert}`, "US");
        expect(r.unread?.map((u) => u.text) ?? [], `${rule.id}`).not.toContain(rule.insert.trim());
      }
  });
});

describe("service notices", () => {
  it("lets a maintenance notice through", () => {
    const r = run("Our app will be down for maintenance on Sunday from 1am to 5am.\nYou will not be able to log in or make payments during this time.\nWe are sorry for any trouble this causes.");
    expect(r.unread ?? []).toEqual([]);
  });
});

describe("US credit cards", () => {
  it("says US credit card rules were not checked", () => {
    expect(run("Halvorsen Platinum credit card: 19.99% APR. No annual fee. Apply today.", "US").notCovered.join(" ")).toMatch(/no rules for US credit card ads/);
  });
});

describe("plain claims", () => {
  it("names most trusted and a never-losing period in Singapore", () => {
    const r = run("Trade crypto with Pelantra, Singapore's most trusted exchange.\nBitcoin has never had a losing four-year period.", "SG");
    expect(r.findings.filter((f) => f.ruleId === "sg-mas/unjustified-claims").map((f) => f.line).sort()).toEqual([0, 1]);
  });
  it("names watch your money multiply in the UK", () => {
    expect(ids("Buy QLM today and watch your money multiply.")).toContain("uk-fca/promised-returns");
  });
});

describe("press release furniture", () => {
  it("lets 'Notes to editors' and the firm's about-us line through", () => {
    const r = run("Ends.\n\nNotes to editors\nRavensholt Asset Management is an independent investment manager based in London, looking after £4.2 billion for 60,000 clients.", "GB", "press-release");
    expect(r.unread ?? []).toEqual([]);
  });
  it("still reads an about-us line that promises something", () => {
    const r = run("Ravensholt Asset Management is an independent investment manager that grows your money every year.", "GB", "press-release");
    expect((r.unread ?? []).length + r.findings.filter((f) => !f.missing).length).toBeGreaterThan(0);
  });
});

describe("Australia: a one-word guarantee next to a return", () => {
  it("reads 'Guaranteed.' beside a return figure", () => {
    expect(ids("Free brokerage. Guaranteed. Returns of up to 14% a year.", "AU")).toContain("au-asic/safety-guarantee");
    expect(ids("Returns of up to 14% a year. Guaranteed.", "AU")).toContain("au-asic/safety-guarantee");
  });
  it("leaves a guarantee about delivery alone", () => {
    expect(ids("Guaranteed. Your card arrives in five days.", "AU")).not.toContain("au-asic/safety-guarantee");
  });
});

describe("Guessing the market from a regulator's full name", () => {
  it("reads the FCA, SEC and MAS spelled out", () => {
    expect(guessMarkets("Tarnwick Asset Management Ltd is authorised and regulated by the Financial Conduct Authority.")).toEqual(["GB"]);
    expect(guessMarkets("Registered with the Securities and Exchange Commission.")).toEqual(["US"]);
    expect(guessMarkets("Regulated by the Monetary Authority of Singapore.")).toEqual(["SG"]);
  });
});

// Added after the recheck on 6 December 2026.
describe("recheck: firm lines and card notes", () => {
  it("still hands back a claim that follows the firm's description", () => {
    const r = run("Halvorsen is an investment platform. Wall Street insiders use it to get in before everyone else.", "US");
    expect((r.unread ?? []).length + r.findings.filter((f) => !f.missing).length).toBeGreaterThan(0);
    const r2 = run("Brindle is an investment platform where your money works harder than at any high street bank.");
    expect((r2.unread ?? []).length + r2.findings.filter((f) => !f.missing).length).toBeGreaterThan(0);
  });
  it("does not raise the US card note for 'no credit card needed'", () => {
    const r = run("Halvorsen Invest. Try our research tools free for 30 days, no credit card needed. Investing involves risk, including the possible loss of principal.", "US");
    expect(r.notCovered.join(" ")).not.toMatch(/credit card/);
  });
});

describe("recheck: UK credit triggers stay with credit", () => {
  it("leaves a monthly price alone when the credit word is in another sentence", () => {
    expect(ids("All major credit cards accepted. Brindle breakdown cover from £6 a month.")).not.toContain("uk-fca-credit/representative-example-monthly");
  });
  it("does not read a bank transfer as a fast loan", () => {
    expect(ids("Brindle Bank: loans, savings and transfers. Faster Payments put money in your account in 2 hours.")).not.toContain("uk-fca-credit/apr-trigger");
  });
});

describe("recheck: pattern slack", () => {
  it("leaves ordinary lines alone", () => {
    expect(ids("The most trusted source for fund prices is the manager's own factsheet.", "SG")).not.toContain("sg-mas/unjustified-claims");
    expect(ids("Watch your pot grow or shrink in the app.")).not.toContain("uk-fca/promised-returns");
    expect(guessMarkets("Registered with the Securities and Exchange Commission of Pakistan.")).toEqual([]);
  });
  it("lets the back of your card through as a service line", () => {
    const r = run("We are sorry for any trouble this causes. Call us on the number on the back of your card if you need help.");
    expect(r.unread ?? []).toEqual([]);
  });
});

// Added after the second recheck on 6 December 2026.
describe("recheck 2: UK monthly prices in credit copy", () => {
  for (const line of [
    "Brindle Car Finance\nFrom £199 a month\nApply online today.",
    "Drive away today. £199 a month. Finance subject to status.",
    "Loans. From £89 a month.",
    "Lease the new Corsa for £199 a month. Finance provided by Brindle Motor Finance.",
  ])
    it(`asks for the representative example: ${JSON.stringify(line)}`, () => expect(ids(line).some((i) => i.startsWith("uk-fca-credit/representative-example"))).toBe(true));
  it("leaves cover and memberships alone", () => {
    expect(ids("All major credit cards accepted. Brindle breakdown cover from £6 a month.")).not.toContain("uk-fca-credit/representative-example-monthly");
    expect(ids("Brindle gym membership £30 a month. Finance team hiring now.")).not.toContain("uk-fca-credit/representative-example-monthly");
  });
});

describe("recheck 2: a claim inside the firm's description", () => {
  for (const line of [
    "Halvorsen is an investment manager based in Boston, where money works harder than at any bank.",
    "Brindle is an investment platform where customers' money works harder than at any high street bank.",
    "Brindle is an investment platform where clients get in before the crowd.",
  ])
    it(`is handed back: ${line}`, () => expect((run(line, "US").unread ?? []).length).toBe(1));
  it("still lets a plain about-us line and its founding year through", () => {
    expect(run("Ravensholt Asset Management is an independent investment manager based in London. It was founded in 1998.", "GB", "press-release").unread ?? []).toEqual([]);
  });
});

describe("recheck 2: the US card note", () => {
  for (const line of ["Halvorsen Invest. Credit card not required.", "We do not accept credit cards.", "We don't take credit cards.", "No need for a credit card.", "You cannot fund a Halvorsen IRA with a credit card."])
    it(`stays quiet: ${line}`, () => expect(run(line, "US").notCovered.join(" ")).not.toMatch(/credit card/));
  for (const line of ["Get a loan or credit card in minutes.", "Halvorsen Cash Back Card: 19.99% to 27.99% variable APR."])
    it(`speaks up: ${line}`, () => expect(run(line, "US").notCovered.join(" ")).toMatch(/credit card/));
  it("does not read other countries' securities commissions as the US", () => {
    expect(guessMarkets("Licensed by the Securities and Exchange Commission, Nigeria.")).toEqual([]);
    expect(guessMarkets("Regulated by the (SEC) of Thailand.")).toEqual([]);
    expect(guessMarkets("Halvorsen is registered with the SEC.")).toEqual(["US"]);
  });
});

// Added after the third recheck on 6 December 2026: everyday bills and accounts are not credit.
describe("recheck 3: monthly prices that are not credit", () => {
  for (const line of [
    "Switch to Brindle Energy. £89 a month fixed for 12 months. £50 account credit for new customers.",
    "Brindle Bank. Loans, savings and current accounts. Our Plus account costs £9 a month.",
    "Regular Saver: pay in up to £300 a month and earn 6% AER. No credit card needed.",
    "Our pension costs 0.45% a year. Pay in £100 a month and we add tax relief. Finance your future.",
    "Brindle Mobile SIM only\n£10 a month\n20GB, unlimited calls and texts. No credit check.",
    "Help to Save: save up to £50 a month and get a 50% bonus if you get Universal Credit.",
  ])
    it(`stays quiet: ${JSON.stringify(line)}`, () => expect(ids(line).filter((i) => i.startsWith("uk-fca-credit/representative-example"))).toEqual([]));
  for (const line of ["Spread the cost of your new boiler. £29 a month.\nCredit provided by Brindle Finance Ltd.", "Sofas on finance. Pay nothing today. Then just £25 a month.", "Buy now, pay later. £15 a week."])
    it(`asks for the example: ${JSON.stringify(line)}`, () => expect(ids(line).some((i) => i.startsWith("uk-fca-credit/representative-example"))).toBe(true));
});

describe("recheck 3: the US card note on everyday card ads", () => {
  for (const line of ["Need a credit card with no annual fee? Meet Halvorsen Blue.", "Don't settle. The Halvorsen Platinum credit card has no annual fee and no foreign transaction fees.", "Open a Halvorsen credit card today.", "Introducing the Halvorsen Card. 1.5% cash back. 24.99% variable APR applies."])
    it(`speaks up: ${line}`, () => expect(run(line, "US").notCovered.join(" ")).toMatch(/credit card/));
  for (const line of ["Link your credit card to track rewards and spending in the Halvorsen app.", "Credit cards are not accepted for deposits.", "Try it free for 30 days, no credit card, no commitment."])
    it(`stays quiet: ${line}`, () => expect(run(line, "US").notCovered.join(" ")).not.toMatch(/credit card/));
});

// Added after the fourth recheck on 6 December 2026: the line next to a price decides what it is.
describe("recheck 4: monthly prices next to bills, savings and cover", () => {
  for (const line of [
    "Pet insurance\n£8 a month\nBrindle also offers loans.",
    "Brindle Bank\nLoans | Savings | Insurance\nHome insurance\n£11 a month",
    "Brindle Bank Regular Saver\n£50 a month\nLoans and mortgages also available.",
    "Gym membership\n£22 a month\nNo loans, no contracts.",
    "Broadband\n£27 a month\nRepayments? None. Cancel anytime.",
    "Streaming\n£7.99 a month\nWatch finance documentaries and more.",
    "Save £25 a month with Brindle. We also offer personal loans.",
    "Brindle Credit Union. Save £10 a month. Loans available to members.",
    "Brindle Finance Tracker app. Budget better for £2.99 a month.",
    "Magazine: £3.99 a month. Finance news every week.",
    "Student loan repayments? Our budgeting course is £5 a month.",
  ])
    it(`stays quiet: ${JSON.stringify(line)}`, () => expect(ids(line).filter((i) => i.startsWith("uk-fca-credit/representative-example"))).toEqual([]));
  for (const line of [
    "Spread the cost from £29/month.",
    "Spread the cost. £29 a month.",
    "Spread the cost of your sofa over 24 months. £35 a month.",
    "Dental treatment from £30 per month with our payment plan. Finance subject to status.",
    "Solar panels fitted for £75 a month. Pay monthly with Brindle Finance.",
    "Catalogue credit. Pay just £5 a week.",
    "Car finance on the new Brindle Hatch\nFrom £199 a month",
  ])
    it(`asks for the example: ${JSON.stringify(line)}`, () => expect(ids(line).some((i) => i.startsWith("uk-fca-credit/representative-example"))).toBe(true));
});

describe("recheck 4: the US card note follows what is sold", () => {
  for (const line of [
    "Apply for the Halvorsen Rewards Visa today.",
    "Apply now for the Halvorsen Cash Rewards Mastercard and earn a $200 bonus.",
    "0% intro APR on purchases for 15 months.",
    "Get the Halvorsen card. 0% intro APR for 15 months on purchases and balance transfers.",
    "Get the card that rewards you. 0% intro APR for 15 months.",
    "Halvorsen Business Credit Cards. Higher limits, 2x points.",
    "Personal loans and credit cards from Halvorsen.",
  ])
    it(`speaks up: ${line}`, () => expect(run(line, "US").notCovered.join(" ")).toMatch(/credit card/));
  for (const line of [
    "Pay off your credit card debt with a personal loan from 8.99% APR.",
    "Consolidate your credit cards into one low monthly payment. Loans from 7.49% APR.",
    "Personal loans to pay down credit cards. 8.99% - 23.99% APR.",
    "Tired of high credit card interest? Refinance with a Halvorsen personal loan at 9.99% APR.",
    "We accept Visa and Mastercard. Personal loans from 8.99% APR.",
    "We don't need your credit card.",
    "Your credit card is never charged during the free trial.",
    "Add a credit card on file to book your appointment.",
    "Credit cards charge 24% on average. Our personal loan is 11.99% APR.",
    "Get a Halvorsen gift card for $50.",
  ])
    it(`stays quiet: ${line}`, () => expect(run(line, "US").notCovered.join(" ")).not.toMatch(/credit card/));
  it("never adds the note for UK copy", () => expect(run("Apply for the Halvorsen Rewards Visa today. 0% intro APR.", "GB").notCovered.join(" ")).not.toMatch(/US credit card/));
});
