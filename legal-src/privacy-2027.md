# LEO Privacy Policy

Effective date: January 6, 2027. Published: December 6, 2026. Updated: December 9, 2026 (LEO Operations work tools added in sections 2, 3, and 7).

## 1. Who we are

Enrichify LLC ("Enrichify," "we") operates LEO by Enrichify (the "Service"), including the business edition, the church and nonprofit edition, and LEO Operations. This policy explains what we collect, why, and the choices you have. It covers the Service and the LEO pages on enrichifydata.com. Questions: support@enrichifydata.com, or Enrichify LLC, 12175 Visionary Way, Fishers, Indiana 46038.

For data our business customers connect to the Service, the customer decides what to connect and why, and we process it on the customer's behalf under our Data Processing Addendum.

## 2. What we collect

**Account information.** Names, work email addresses, organization name, role, and a hashed password for each user. Locations a customer adds (business or campus name, city, state). Email addresses a customer adds to receive weekly briefings and alerts.

**Waitlist and trial requests.** Organization name, type, website, contact name, role, work email, optional phone, and anything you choose to tell us.

**Connected account access.** When a customer connects Facebook, Instagram, YouTube, or a LEO Operations work tool (Slack, GitHub, Zendesk, Freshdesk, Jira, Trello, Asana, Monday.com, Zoom, or Salesforce), we receive and store an access token or API key, encrypted at rest, plus the names and IDs of the Pages, channels, repositories, ticket groups, projects, boards, or groups the customer selects.

**Public social comments (signals).** For accounts a customer connects, we read public posts and comments. We use the text only to classify it, then discard it. We keep: the date, the platform, the location it belongs to, a topic label, sentiment scores, request categories, and a salted one-way hash of the item ID used only to avoid counting it twice.

**Workplace activity (LEO Operations).** For the Slack channels, GitHub repositories, Zendesk and Freshdesk ticket groups, Jira projects, Trello, Asana, and Monday.com boards or projects, and Salesforce teams a customer selects, we keep timing and counts: when an item was created, when it first got a response or review, when it closed, whether it reopened, stalled, or passed its due date, whether it was a question or mentioned being blocked, a topic label, and the team or channel name. Text is classified in memory and discarded. For the Zoom groups a customer selects, we keep meeting timing only: when a meeting started and ended, how long it ran, and how many people joined. We never collect Zoom meeting titles, chat, recordings, transcripts, or who attended.

**Operational Data Program (optional).** If a customer's account owner joins this program, we also collect the text of messages, issues, tickets, and tasks from the connected work tools that are eligible for it. We anonymize the text before storing it: we remove names, usernames, emails, phone numbers, IDs, and organization and customer names. We store the anonymized text in a separate database. We never include direct messages or private channels. Customers who do not join are not affected.

**Usage and device data.** IP address, browser type, pages used, and timestamps, used for security, rate limiting, troubleshooting, and service improvement. One session cookie keeps you signed in. The app stores small preferences (such as your selected location) in your browser.

## 3. What we never collect or keep

- The text of public comments, or the text of Slack messages, code, support tickets, issues, tasks, or deals, except anonymized workplace text from customers who join the Operational Data Program
- Names, usernames, profile photos, emails, phone numbers, or platform user IDs of commenters or of a customer's employees
- Direct messages or private Slack channels
- Payment card numbers (when paid plans launch, payments will be handled by a payment processor)
- Data sold to third parties, except Anonymized Operational Data from customers who join the Operational Data Program. We do not sell personal information, and we do not use any information for third-party advertising.

## 4. How we use information

- To provide the Service: read connected accounts, produce signals, findings, dashboards, alerts, and weekly briefings
- To secure the Service: authenticate users, prevent abuse, enforce rate limits, investigate incidents
- To support customers and send service messages (account, security, trial, and policy notices)
- To improve the Service using de-identified, aggregated data
- To create Anonymized Operational Data and to license, share, or sell it to data partners and companies that develop artificial intelligence, for customers who join the Operational Data Program
- To respond to waitlist and trial requests
- To comply with law and enforce our Terms

We do not use connected-platform data for advertising, and we do not build profiles of individual commenters or employees.

## 5. AI processing

To classify public social comments, we send the comment text, without the author's identity, to Anthropic's API. The response (topic, sentiment, request categories) is stored; the text is not. Our agreement with Anthropic does not allow it to use this data to train its models. LEO Operations does not send workplace message text to any AI provider; it uses rules that run inside our systems.

When you use the LEO Help assistant, the question you type is sent through Vercel to Anthropic's API to generate an answer. We do not store the conversation.

Anonymized Operational Data may be used to train machine learning models, by us or by the third parties we provide it to.

## 6. How we share information

We share personal information only with:

| Provider | Purpose |
| --- | --- |
| Vercel Inc. | Hosting and application servers (United States) |
| MongoDB, Inc. (Atlas) | Database hosting (United States) |
| Resend | Delivery of service emails and briefings |
| Anthropic, PBC | AI classification of public social comment text |
| Data partners and AI developers | Research, analytics, and model training using Anonymized Operational Data only, under contracts that prohibit re-identification |

We also disclose information when required by law or legal process, to protect rights, safety, and security, or as part of a merger, acquisition, or sale of assets, in which case this policy continues to apply. We will update this list before adding a new provider that processes personal information.

## 7. Platform data policies

**Google and YouTube.** LEO's use and transfer of information received from Google APIs adheres to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements. LEO uses YouTube API Services; by connecting YouTube you also agree to the [YouTube Terms of Service](https://www.youtube.com/t/terms), and Google's handling of data is described in the [Google Privacy Policy](https://policies.google.com/privacy). You can revoke LEO's access at any time in your [Google security settings](https://myaccount.google.com/permissions).

**Meta.** LEO reads public posts and comments on Facebook Pages and Instagram business accounts you connect, under the Meta Platform Terms. You can remove LEO in your Facebook Business Integrations settings.

**Slack, GitHub, Zendesk, Freshdesk, Jira, Trello, Asana, Monday.com, Zoom, Salesforce.** LEO reads only the channels, repositories, ticket groups, projects, boards, and groups you select, with the permissions shown when you connect it. A workspace or organization admin can remove LEO, or revoke the API key you gave it, at any time, which stops all access.

Disconnecting any account in LEO deletes its stored access token and, for LEO Operations, its stored timing data.

## 8. Retention

| Data | Kept for |
| --- | --- |
| Account and user information | While the account is open, then deleted within 60 days of closure |
| Access tokens for connected accounts | Until disconnected or the account closes |
| Anonymous signals and Operations timing data | While the account is open; trial accounts that do not convert are deleted 90 days after the trial ends |
| Anonymized Operational Data | Indefinitely; it cannot be linked to a customer or person |
| Waitlist and trial requests | Up to 24 months, or sooner on request |
| Security and server logs | Up to 90 days |
| Backups | Expire on a rolling schedule of up to 35 days |

## 9. Security

We protect data with encryption in transit (HTTPS), encryption of access tokens at rest, hashed passwords, salted one-way hashing of platform item IDs, role-based access for customer users, rate limiting, and restricted administrative access. No system is perfectly secure. If we learn of a breach affecting your personal information, we will notify you as required by law.

## 10. Your choices and rights

- **Account users** can update their information in Settings and ask us to access, correct, export, or delete their personal information at support@enrichifydata.com. We respond within 45 days.
- **Briefing recipients** can unsubscribe using the link in any email or by asking the account owner.
- **People who comment on a customer's public pages or work in a customer's tools:** LEO does not store your identity or your words, so there is no individual profile to access. Questions can go to the organization or to us.
- **Residents of states with privacy laws** (including California, Indiana, Virginia, Colorado, and others) may have rights to know, access, correct, delete, and opt out of sale or targeted advertising. We do not sell personal information or use it for targeted advertising. Anonymized Operational Data is de-identified: we have taken reasonable measures so it cannot be linked to a person, we publicly commit not to re-identify it, and we contractually require recipients not to re-identify it. If you believe data about you was included, contact support@enrichifydata.com. We will not discriminate against anyone for exercising these rights. An authorized agent may submit a request with proof of authority.

## 11. Children

The Service is for organizations and is not directed to children under 13. Users must be 18 or older. Because LEO keeps no commenter identity, it does not knowingly collect personal information from children.

## 12. International users

The Service is operated in the United States, and data is stored in the United States.

## 13. Changes

We will post updates here with a new effective date and email account owners about material changes at least 30 days in advance.

## 14. Contact

support@enrichifydata.com, or Enrichify LLC, 12175 Visionary Way, Fishers, Indiana 46038.
