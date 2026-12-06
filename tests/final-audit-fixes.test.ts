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

// Added after the fifth recheck on 6 December 2026: a monthly price is read sentence by sentence.
describe("recheck 5: monthly prices read in their own sentence", () => {
  for (const line of [
    "Fix your gas and electricity for £112 a month. Struggling with debt or repayments? We can help.",
    "Water bill too high? Our average customer pays £36 a month. If you are behind on repayments, ask about our support scheme.",
    "Brindle Easy Saver. Put away £25 a month. Mortgages, loans and credit cards also available in branch.",
    "Brindle Money app: track your spending, loans and credit cards in one place. Premium is £3.99 a month.",
    "Travel insurance and airport lounge access with our Premier account. £18 a month. Overdraft and loans subject to status.",
    "Income protection from £12 a month. Covers your mortgage or loan repayments if you cannot work.",
    "Roadside rescue for £5.50 a month. Members can also get discounted car loans.",
    "Help to Save: put in up to £50 a month and get a 50% bonus. Not available if you only have a loan.",
    "TV licence: £14.54 a month by Direct Debit. Spread the cost over 12 months.",
  ])
    it(`stays quiet: ${JSON.stringify(line)}`, () => expect(ids(line).filter((i) => i.startsWith("uk-fca-credit/"))).toEqual([]));
  for (const line of ["SIM only deals from £8 a month. No credit check, no contract.", "Gym membership £24.99 a month. No contract, no joining fee, no credit check."])
    it(`no credit promise: ${JSON.stringify(line)}`, () => expect(ids(line)).not.toContain("uk-fca-credit/regardless-of-status"));
  for (const line of [
    "Drive away the new Corsa from £199 a month with Brindle Finance. T&Cs apply.",
    "Sofas from £25 a month with Brindle Finance.",
    "Spread the cost of Christmas. Pay from £5 a week with a Brindle catalogue account.",
    "Toyota Yaris from £229 a month on PCP with £2,500 deposit.",
    "Get the keys today. Hire Purchase from £219 a month, no deposit.",
    "Nissan Qashqai Acenta Premium\n£289 per month\n£3,499 customer deposit. 48 month PCP.",
    "Pay in 3 with Brindle. £33 a month, no interest.",
    "Mattress on credit: only £12 a week.",
    "Washing machines from £4 a week. Pay weekly, no deposit, credit subject to status.",
  ])
    it(`asks for the example: ${JSON.stringify(line)}`, () => expect(ids(line).some((i) => i.startsWith("uk-fca-credit/representative-example"))).toBe(true));
  it("a car deposit is not savings", () => expect(run("Toyota Yaris from £229 a month on PCP with £2,500 deposit.").notCovered.join(" ")).not.toMatch(/savings/));
});

describe("recheck 5: the US card note on named cards and perks", () => {
  for (const line of [
    "Juniper Cash Rewards Visa Signature. Unlimited 2% cash rewards on purchases. $0 annual fee.",
    "Build your credit with the Juniper Secured Mastercard. No credit check to apply.",
    "Juniper Rewards Mastercard\n3% back at restaurants\n2% back at gas stations\nApply today",
    "Earn 60,000 bonus points after you spend $4,000 in the first 3 months with the Juniper Preferred Card.",
    "New cardmembers: get a $200 statement credit after your first purchase with the Juniper Blue Card.",
    "Juniper Business Platinum\nEarn 5x on flights\n$695 annual fee. See rates and fees.",
  ])
    it(`speaks up: ${JSON.stringify(line)}`, () => expect(run(line, "US").notCovered.join(" ")).toMatch(/credit card/));
  for (const line of [
    "Juniper Budget app: link your bank accounts and credit cards to see all your spending in one place.",
    "High-yield savings at 4.40% APY. Get your Juniper ATM card in 5 to 7 business days.",
    "Juniper Checking: no annual fee, 1% cash back on debit purchases.",
    "Earn 2% cash back with the Juniper Visa Debit card.",
    "Pay with Visa, Mastercard or PayPal. Free returns.",
  ])
    it(`stays quiet: ${JSON.stringify(line)}`, () => expect(run(line, "US").notCovered.join(" ")).not.toMatch(/credit card/));
});

// Added after the sixth recheck on 6 December 2026: three answers for a price, and the price's own words first.
describe("recheck 6: monthly prices, credit first, unclear ones handed back", () => {
  const creditIds = (t: string) => ids(t).filter((i) => i.startsWith("uk-fca-credit/"));
  for (const line of [
    "New gas boiler fitted from £17.99 a month. Finance available, subject to status.",
    "Energy-efficient windows and doors from £49 a month. Finance available subject to status.",
    "Car finance from £159 a month. Insurance not included.",
    "From £199 a month on PCP.\nFree servicing and breakdown cover for 3 years.",
    "Corsa from £199pm on PCP. £1,500 deposit.",
    "New Corsa from £199 p/m with Brindle Finance.",
    "Need a loan? Our customers typically pay £120 a month.",
    "Now also available on finance from £99 a month. Visit your local Brindle Kitchens showroom.",
  ])
    it(`asks for the example: ${JSON.stringify(line)}`, () => expect(creditIds(line).some((i) => i.startsWith("uk-fca-credit/representative-example"))).toBe(true));
  for (const line of [
    "Nursery places from £65 a week. Tax-Free Childcare and Universal Credit accepted.",
    "Bus travel for £10 a week if you claim Universal Credit. Apply for your pass online.",
    "Over 50s funeral plan from £20 a month. Brindle Financial Services Ltd is authorised and regulated by the Financial Conduct Authority.",
    "Brindle Credit Score. Free for 30 days, then £14.99 a month.",
    "HP Instant Ink plans from £1.49 a month. Never run out of ink again.",
    "HP Pavilion laptops in stock now. Add Microsoft 365 for £5.99 a month.",
    "Student account with a £1,500 interest-free overdraft. Add phone insurance for £7 a month.",
  ])
    it(`no credit finding: ${JSON.stringify(line)}`, () => expect(creditIds(line).filter((i) => i.startsWith("uk-fca-credit/representative-example"))).toEqual([]));
  for (const line of [
    "Gym membership £24.99 a month. No contract, no joining fee, no credit check.",
    "SIM only deals from £8 a month. No credit check, no contract.",
    "Rent this 2 bed flat for £950 per month. Deposit £1,095. No credit check required for guarantor lets.",
    "Company cars through salary sacrifice from £299 a month. No deposit, no credit check.",
  ])
    it(`no credit promise: ${JSON.stringify(line)}`, () => {
      expect(ids(line)).not.toContain("uk-fca-credit/regardless-of-status");
      expect(ids(line)).not.toContain("ai-and-advertising-claims/approval-promise");
    });
  it("hands back a gym price in copy that also sells credit", () => {
    const r = run("Join Brindle Fitness today and pay nothing until January. Then just £19.99 a month.");
    expect(r.findings.map((f) => f.ruleId)).not.toContain("uk-fca-credit/representative-example-monthly");
    expect((r.unread ?? []).length).toBeGreaterThan(0);
  });
});

describe("recheck 6: the US card note", () => {
  for (const line of [
    "Add an authorized user to your new Juniper credit card and earn 5,000 bonus points.",
    "Juniper Store Card: save 5% every day at Juniper. Apply at checkout. Subject to credit approval.",
    "Earn 75,000 bonus miles when you spend $4,000 in the first 3 months. $95 annual fee.",
    "Students: start building credit with the Juniper Student Visa. Earn 1% cash back on all purchases.",
  ])
    it(`speaks up: ${line}`, () => expect(run(line, "US").notCovered.join(" ")).toMatch(/credit card/));
  for (const line of [
    "Juniper HSA: pay for care with your HSA card. No annual fee and no minimum balance.",
    "Juniper Credit Builder Loan: build credit while you save. No annual fee, no hard pull.",
    "Auto insurance from $29 a month. Pay by credit card or bank transfer. Get your insurance card instantly.",
  ])
    it(`stays quiet: ${line}`, () => expect(run(line, "US").notCovered.join(" ")).not.toMatch(/credit card/));
});

// Added after the seventh recheck on 6 December 2026: only clear borrowing flags a price; a price with vaguer
// borrowing words, or with a bill or cover word beside clear ones, is handed back for a person to read.
describe("recheck 7: prices with vaguer borrowing words are flagged or handed back, never silent", () => {
  const flaggedOrBack = (t: string) =>
    ids(t).some((i) => i.startsWith("uk-fca-credit/representative-example")) || (run(t).unread ?? []).length > 0;
  for (const line of [
    "Spread the cost from £29/month.",
    "Spread the cost. £29 a month.",
    "Spread the cost of your sofa over 24 months. £35 a month.",
    "New Brindle Sportage from £299 a month. Brindle Finance. Subject to status. 18s and over.",
    "New kitchen? Pay in instalments.\nFrom £45 a month",
    "Debt consolidation loans. Roll your cards and bills into one repayment from £150 a month.",
    "Brindle Sportage from £299 a month on PCP, including 7 year warranty and 12 months breakdown cover.",
    "Brindle Sportage from £299 a month. Brindle Finance. Subject to status.",
  ])
    it(`flags or hands back: ${JSON.stringify(line)}`, () => expect(flaggedOrBack(line)).toBe(true));
  for (const line of ["Shop now with instant credit. Pay from £5 a week.", "Open a Brindle credit account today and spread your payments from £10 a month."])
    it(`asks for the example: ${JSON.stringify(line)}`, () => expect(ids(line)).toContain("uk-fca-credit/representative-example-monthly"));
  for (const line of [
    "Sky TV from £15 a month. Subject to status.",
    "Full Fibre 900 for £35 a month. 24 month contract. Subject to status.",
    "iPhone 16 with 100GB data for £45 a month. Subject to status.",
    "Never run out with HP Instant Ink, from £1.49 a month.",
    "Print smarter with HP. Instant Ink from £1.49 a month.",
    "Student rooms from £145 a week. Student Finance instalment dates accepted.",
    "Free Credit Monitoring for 30 days, then £9.99 a month.",
    "Pay monthly with Direct Debit: contact lenses from £12 a month.",
    "Fresh flowers from £25 a month, pay by credit card or Direct Debit.",
    "Spread the cost of your energy with a fixed Direct Debit of £95 a month.",
    "Read and borrow thousands of titles for £9.49 a month with Kindle Unlimited.",
  ])
    it(`no credit finding: ${JSON.stringify(line)}`, () => expect(ids(line).filter((i) => /credit|representative/.test(i))).toEqual([]));
  for (const line of ["Family mobile plan: 4 SIMs for £40 a month. No credit check on pay as you go.", "Basic bank account for £4.97 a month. No credit check."])
    it(`no credit promise: ${JSON.stringify(line)}`, () => {
      expect(ids(line)).not.toContain("uk-fca-credit/regardless-of-status");
      expect(ids(line)).not.toContain("ai-and-advertising-claims/approval-promise");
    });
  for (const line of [
    "Juniper Business Card: unlimited 1.5% cash back on every business purchase. No annual fee.",
    "Earn 2% cash back on everything with the Juniper Business Card.",
    "Free first checked bag and priority boarding with the Juniper Airlines Mileage card.",
  ])
    it(`US card note: ${line}`, () => expect(run(line, "US").notCovered.join(" ")).toMatch(/credit card/));
  it("a business card order is not a credit card", () => expect(run("Order 500 business cards for $19.99.", "US").notCovered.join(" ")).not.toMatch(/credit card/));
});

// Added after the eighth recheck on 6 December 2026: free trials, holiday lets, courtesy cars and finance as a subject.
describe("recheck 8: everyday prices beside borrowing-like words", () => {
  const creditIds = (t: string) => ids(t).filter((i) => /credit|representative|approval/.test(i));
  for (const line of [
    "Start your free trial. Pay nothing today, then £9.99 a month. Cancel anytime.",
    "Try Brindle Audio: pay nothing for 30 days, then £7.99 a month.",
    "Cottages from £399 a week. Book now, pay later with a low deposit.",
    "Holiday parks: lodges from £299 a week. Pay later with a £30 deposit.",
    "Car hire from £99 a week. Book now, pay later.",
    "Service plans from £15 a month. Courtesy loan car included.",
    "Bookkeeping from £99 a month. We help small businesses with finance, payroll and tax.",
    "Study accounting and finance from £49 a month with Brindle Online.",
    "Learn personal finance from £5 a month.",
  ])
    it(`no credit finding: ${JSON.stringify(line)}`, () => expect(creditIds(line)).toEqual([]));
  for (const line of ["Motorbike finance for all credit histories. Payments from £25 a week.", "Caravan finance made easy. Payments from £30 a week."])
    it(`asks for the example: ${JSON.stringify(line)}`, () => expect(ids(line)).toContain("uk-fca-credit/representative-example-monthly"));
  for (const line of [
    "Juniper Gold status: free checked bags, lounge access and 2x miles on every flight.",
    "Juniper Hotels: earn 3x points on every stay and enjoy airport lounge access.",
    "Juniper Checking: no annual fee and no foreign transaction fees.",
  ])
    it(`no US card note: ${line}`, () => expect(run(line, "US").notCovered.join(" ")).not.toMatch(/credit card/));
});

// Added after the ninth recheck on 6 December 2026: a loan of money says what kind or how much; things on loan are not credit.
describe("recheck 9: loans of things, libraries and credit reports", () => {
  const creditIds = (t: string) => ids(t).filter((i) => /credit|representative|approval|hcstc/.test(i));
  for (const line of [
    "Credit report and score for £14.99 a month. See what lenders see.",
    "Know where you stand with lenders. Brindle Credit Reports, £9.99 a month.",
    "Borrow from our tool library for just £5 a month. Drills, sanders and more.",
    "Join the toy library: borrow up to 4 toys at a time for £3 a month.",
    "Borrow any e-book for £7.99 a month.",
    "Piano lessons £30 a week. Instrument loan included.",
    "Football coaching for kids, £8 a week. Kit on loan for the first month.",
    "Violin hire £12 a month. Loan instruments available for beginners.",
    "Wheelchair hire from £15 a week. Short term loan equipment is also available from the Red Cross.",
  ])
    it(`no credit finding: ${JSON.stringify(line)}`, () => expect(creditIds(line)).toEqual([]));
  for (const line of ["Laptops from £7 a week at our pay weekly store. Instant decision.", "Pay weekly washing machines from £4 a week. Free delivery and installation."])
    it(`flags or hands back: ${JSON.stringify(line)}`, () =>
      expect(ids(line).some((i) => i.startsWith("uk-fca-credit/representative-example")) || (run(line).unread ?? []).length > 0).toBe(true));
  for (const line of ["Loans. From £89 a month.", "Need a loan? Our customers typically pay £120 a month.", "Get the keys today. Hire Purchase from £219 a month, no deposit."])
    it(`asks for the example: ${JSON.stringify(line)}`, () => expect(ids(line).some((i) => i.startsWith("uk-fca-credit/representative-example"))).toBe(true));
  for (const line of ["New cardmembers earn a $200 statement credit after spending $500.", "Cardmembers get 20% off at Juniper Outlet this weekend."])
    it(`US card note: ${line}`, () => expect(run(line, "US").notCovered.join(" ")).toMatch(/credit card/));
});

// Added after the tenth recheck on 6 December 2026: switch bonuses, pre-approval checks and reward accounts.
describe("recheck 10: switch bonuses, pre-approval checks and reward accounts", () => {
  for (const [line, c] of [
    ["Earn £175 when you switch to a Larkfield current account and pay in £1,500 a month.", "GB"],
    ["Get $300 when you open a new checking account and receive $2,000 a month in direct deposits.", "US"],
  ] as const)
    it(`a switch bonus is not money that grows: ${line}`, () => expect(ids(line, c)).not.toContain("ai-and-advertising-claims/money-shape-promise"));
  for (const line of ["Your £100 deposit grows into £10,000 in a year.", "Put £100 in and watch it grow into £10,000 by next year."])
    it(`money that grows is still flagged: ${line}`, () => expect(ids(line)).toContain("ai-and-advertising-claims/money-shape-promise"));
  for (const line of [
    "See if you are pre-approved for the Beacon Mastercard in 60 seconds with no impact on your credit score.",
    "Prequalify for the Beacon Rewards Visa today.",
    "Accept your pre-approved offer for the Beacon Platinum Mastercard today.",
  ])
    it(`US card note: ${line}`, () => expect(run(line, "US").notCovered.join(" ")).toMatch(/credit card/));
  for (const line of ["See if you're pre-approved in minutes. No impact to your credit score.", "Find out if you're pre-approved for a Harbor auto loan today."])
    it(`checking for pre-approval is not a promise: ${line}`, () =>
      expect(ids(line, "US").filter((i) => /everyone-qualifies|approval/.test(i))).toEqual([]));
  it("a pre-approval said as a fact is still flagged", () => expect(ids("You're pre-approved! Claim your loan today.", "US")).toContain("us-credit/everyone-qualifies"));
  for (const line of ["Earn £5 a month cashback when you pay in £1,000 a month and stay in credit.", "Earn £5 a month cashback when you pay in £1,000 a month."])
    it(`a reward account is not credit or a promised return: ${line}`, () =>
      expect(ids(line).filter((i) => /credit|promised-returns/.test(i))).toEqual([]));
  it("cashback on a loan still asks for the APR", () => expect(ids("Get £50 cashback when you take out a loan with Fernhill.")).toContain("uk-fca-credit/apr-trigger"));
});

// Added after the eleventh recheck on 6 December 2026: the UK twin of "see if you're pre-approved".
describe("recheck 11: UK pre-approval checks", () => {
  for (const line of ["We'll tell you if you're pre-approved before you apply, with no impact on your credit score.", "See if you're pre-approved for a Fernhill credit card without affecting your credit score."])
    it(`checking is not a promise: ${line}`, () => expect(ids(line)).not.toContain("uk-fca-credit/regardless-of-status"));
  for (const line of ["You're pre-approved for a Fernhill loan of £5,000.", "Pre-approved loans for everyone, whatever your credit history."])
    it(`still flagged: ${line}`, () => expect(ids(line)).toContain("uk-fca-credit/regardless-of-status"));
});
