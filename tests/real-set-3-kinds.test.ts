import { describe, expect, it } from "vitest";
import { check, PACKS } from "../src/core/index.js";

// Kinds of problem a fresh set of real regulator rulings showed the rules missed. Every line here is
// made up; the real ads stay out of the repo.

const run = (text: string, countries: string[] = ["GB"], packs?: string[]) =>
  check(text, packs ? PACKS.filter((p) => packs.includes(p.id)) : PACKS, {
    contentType: "ad",
    audience: "retail",
    countries,
    excludedCountries: [],
    channels: [],
  }).findings.map((f) => f.ruleId);

describe("real set 3 kinds", () => {
  it("flags borrowing sold as stress-free", () => {
    for (const t of [
      "Take the stress out of the holidays with a Brindle loan.",
      "A hassle-free Brindle loan, sorted in minutes.",
      "Borrow with Brindle and spend without fretting over your budget.",
      "Get a £300 Brindle loan and pay it off with ease!",
    ])
      expect(run(t), t).toContain("uk-fca-credit/plays-down-borrowing");
  });

  it("flags credit tied to Christmas or the sales, but not a warning against it", () => {
    expect(
      run("Black Friday is here. Borrow up to £500 with a Brindle loan."),
    ).toContain("uk-fca-credit/borrow-for-spending");
    expect(run("Christmas loans from Brindle, from £300.")).toContain(
      "uk-fca-credit/borrow-for-spending",
    );
    expect(
      run(
        "Please don't borrow for Christmas. Brindle loans are for planned costs.",
      ),
    ).not.toContain("uk-fca-credit/borrow-for-spending");
    expect(run("Christmas opening hours for our cafe.")).not.toContain(
      "uk-fca-credit/borrow-for-spending",
    );
  });

  it('reads "APR is 42.6%" as the APR, and does not ask a triggered APR for a full example', () => {
    const f = run("Instant loans from Brindle. Representative APR is 42.6%.");
    expect(f).not.toContain("uk-fca-credit/apr-trigger");
    expect(f).not.toContain("uk-fca-credit/representative-example");
    expect(
      run("Brindle loans at 12% a year. Representative APR is 42.6%."),
    ).toContain("uk-fca-credit/representative-example");
  });

  it("flags a share price told as was and now", () => {
    expect(
      run("Shares were 40p when I joined and now everything is times by six."),
    ).toContain("uk-fca/past-performance-warning");
  });

  it("flags adviser ratings with no date, and free claims under FINRA", () => {
    expect(run("Named a Top 25 Wealth Advisor.", ["US"], ["us-sec"])).toContain(
      "us-sec/third-party-ratings",
    );
    expect(run("Barron's Top Advisor.", ["US"], ["us-sec"])).toContain(
      "us-sec/third-party-ratings",
    );
    expect(
      run("Trade stocks for free with Pellmont.", ["US"], ["us-finra"]),
    ).toContain("us-finra/free-claims");
    expect(
      run(
        "Trade stocks for free with Pellmont. Other fees may apply, see our fee schedule.",
        ["US"],
        ["us-finra"],
      ),
    ).not.toContain("us-finra/free-claims");
  });
  it("accepts the February 2027 security wording", () => {
    expect(
      run("Secured loans from Hollin Finance. Security is likely to be required."),
    ).not.toContain("uk-fca-credit/security");
    expect(run("Secured loans from Hollin Finance, decided in minutes.")).toContain(
      "uk-fca-credit/security",
    );
  });
});
