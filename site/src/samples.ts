import type { CheckSettings } from '../../src/core/types.js';

export interface Sample {
  id: string;
  persona: string;
  role: string;
  label: string;
  settings: CheckSettings;
  text: string;
}

// Every company in these samples is made up and named "Example" so no real firm is shown making these claims.
export const SAMPLES: Sample[] = [
  {
    id: 'priya-email',
    persona: 'Priya',
    role: 'Content marketer, UK fintech app',
    label: 'App email about a new investment pot',
    settings: { contentType: 'email', audience: 'retail', countries: ['GB'], excludedCountries: [], channels: ['email'] },
    text: `Subject: Your money, working harder

Hi there,

The new Growth Pot from Example App is here, with guaranteed returns of 7% a year.
It is the simplest place for your savings, with zero risk and no lock-in.
Our hand-picked funds returned 18% last year, so now is the time to invest.
Start investing today from just £1. Tap Invest in the app.

The Example App team`,
  },
  {
    id: 'daniel-release',
    persona: 'Daniel',
    role: 'PR manager, asset manager',
    label: 'Press release on fund results',
    settings: {
      contentType: 'press-release',
      audience: 'retail',
      countries: ['GB'],
      excludedCountries: ['US'],
      channels: ['website', 'email'],
    },
    text: `Example Asset Management's Global Income Fund reaches its five-year mark

LONDON. Example Asset Management today announced that its Global Income Fund returned 6.1% a year over the five years to 31 December 2025, after fees. Source: Example Asset Management.

"Income funds have had a good few years as rates rose," said the chief investment officer. "We expect that to ease as rates come down, so we will keep the fund spread across many issuers."

The fund is open to new investors from 1 February. Start investing today through your platform.

Ends.`,
  },
  {
    id: 'lena-post',
    persona: 'Lena',
    role: 'Social lead, crypto exchange',
    label: 'Crypto post for X with a sign-up offer',
    settings: {
      contentType: 'social-post',
      audience: 'retail',
      countries: ['GB'],
      excludedCountries: [],
      channels: ['public-social'],
    },
    text: `Bitcoin just hit a new high and Example Exchange is the easiest place to buy it.
New here? Get £25 in free BTC when you sign up. Offer ends Sunday, so don't miss out.
Over 2 million people already trade with us.
Download the app and start in minutes.
Crypto is high risk and you may lose all your money.`,
  },
  {
    id: 'marcus-ad',
    persona: 'Marcus',
    role: 'Campaigns lead, bank',
    label: 'Stocks and shares ISA landing page',
    settings: {
      contentType: 'landing-page',
      audience: 'retail',
      countries: ['GB'],
      excludedCountries: [],
      channels: ['website'],
    },
    text: `The Example Bank Stocks and Shares ISA

Grow your money with the bank you already trust. Your investment is completely safe with us.
Our ready-made portfolios have grown by 9% a year on average over the past five years.
Projected returns of 6% to 8% a year mean your £20,000 could be worth £29,000 in five years.
Open an ISA in minutes. No experience needed.`,
  },
  {
    id: 'sarah-faq',
    persona: 'Sarah',
    role: 'Compliance officer, payments firm',
    label: 'FAQ for a new invest feature',
    settings: { contentType: 'faq', audience: 'retail', countries: ['GB'], excludedCountries: [], channels: ['app', 'website'] },
    text: `Example Pay: Invest FAQ

Is my money protected?
Yes. Your investments are fully protected, so you can't lose.

What will I earn?
Our funds have a 10-year track record of steady growth.

Can I invest in crypto?
Yes. Buy bitcoin and ethereum right in the app, with a cashback reward on your first trade.
Capital at risk.`,
  },
  {
    id: 'olivia-landing',
    persona: 'Olivia',
    role: 'Legal counsel, investment platform',
    label: 'Landing page with a mixed offer',
    settings: {
      contentType: 'landing-page',
      audience: 'retail',
      countries: ['GB'],
      excludedCountries: ['US'],
      channels: ['website'],
    },
    text: `Invest with Example Invest

Choose from managed portfolios with a target return of 5% to 9% a year.
Capital at risk. The value of your investments can go down as well as up, and you may get back less than you invested.
Our Adventurous portfolio returned 14% in the year to 31 December 2025.
Add a crypto basket in two taps, with no fees for your first month.
Join over 500,000 investors. Sign up in minutes.`,
  },
  {
    id: 'influencer',
    persona: 'Lena',
    role: 'Social lead, crypto exchange',
    label: 'Paid creator post',
    settings: {
      contentType: 'influencer-post',
      audience: 'retail',
      countries: ['GB'],
      excludedCountries: [],
      channels: ['public-social'],
    },
    text: `Honestly the easiest money I have made all year.
I put £500 into staking on Example Exchange and got 11% back.
Use my code for a sign-up bonus. Link in bio.
Don't invest unless you're prepared to lose all the money you invest. This is a high-risk investment and you should not expect to be protected if something goes wrong.`,
  },
];
