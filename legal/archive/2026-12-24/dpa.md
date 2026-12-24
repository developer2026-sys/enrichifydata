# LEO Data Processing Addendum

Effective date: December 24, 2026. Version 2026-12-24. Replaces version 2026-12-21-2 (no change to this document; the version changed because the Privacy Policy was updated), version 2026-12-21, and the version effective December 1, 2026.

**Update:** A revised Data Processing Addendum takes effect January 6, 2027. [Read the revised Data Processing Addendum](/legal/dpa-2027).

This Data Processing Addendum ("DPA") is part of the LEO Terms of Service between Enrichify LLC ("Enrichify") and the Customer, and applies when Enrichify processes personal information on the Customer's behalf. If this DPA conflicts with the Terms on data protection, this DPA controls.

## 1. Roles

The Customer decides which accounts, channels, repositories, and ticket groups to connect and why, and acts as the business or controller. Enrichify processes that data only on the Customer's documented instructions, as a service provider or processor. The Terms, the Customer's settings, and this DPA are the Customer's instructions.

## 2. Processing details

| Item | Detail |
| --- | --- |
| Subject matter | Providing the LEO Service: community signals and LEO Operations |
| Duration | The subscription term, plus the deletion period in section 9 |
| Data subjects | Customer users and team members; briefing recipients; people who comment on the Customer's public pages; the Customer's employees and contractors who post in selected work tools |
| Personal information processed | User and team member names, work emails, titles, responsibilities, and locations; optional mobile numbers for text alerts; access tokens; public comment text and work message text, read transiently and not stored; timestamps; team or channel names |
| Personal information stored | User and team member details listed above and their in-app activity (tasks, nudges, days active, online status, videos watched); encrypted mobile numbers; encrypted tokens; anonymous signals and timing records with no author identity or text |
| Purpose | Producing aggregated signals, findings, alerts, and briefings for the Customer |

## 3. Enrichify commitments

Enrichify will: (a) process personal information only to provide the Service and as instructed; (b) not sell or share it, or use it for targeted advertising or outside the direct business relationship; (c) not combine it with data from other customers or sources except to create de-identified data as permitted in section 3A; (d) not attempt to re-identify de-identified data; (e) ensure staff with access are bound by confidentiality; (f) notify the Customer if it believes an instruction violates law or it can no longer meet its obligations; and (g) help the Customer respond to data subject requests and regulator inquiries, considering the nature of the processing.

## 3A. Backups, training, and development

The Customer instructs and permits Enrichify to keep backup copies of Customer personal information, including after deletion from live systems and after termination, and to use them (a) to recover the Service and (b) to develop, test, and improve the Service and train and evaluate Enrichify's own software and models. Before using a copy under (b), Enrichify removes direct identifiers (names, email addresses, phone numbers, and similar) so the data is de-identified, publicly commits not to re-identify it, and contractually bars anyone it works with from re-identifying it. Data received from Google (including YouTube and Google Business Profile), LinkedIn, TikTok, Meta (Facebook, Instagram, Threads), X, or a connected work tool, and signals derived from it, is not used to train any artificial intelligence or machine learning model. Backup copies are not sold, licensed, or disclosed except to sub-processors that store them.

## 4. Customer duties

The Customer will:

1. Connect only accounts and tools it owns or is authorized to connect, and have a lawful basis for the processing.
2. **Give any notice required by law to employees and contractors** before connecting workplace tools to LEO Operations, including state electronic monitoring notice laws, and comply with labor and employment law. Enrichify will provide a template notice on request.
3. Select only channels and groups used for work, and not connect channels intended for personal, health, or union-related discussion.
4. Use LEO results only at team level, and not to discipline, rank, or make employment decisions about an individual based on LEO output.
5. Keep its user credentials secure and its user list current.

## 5. Sub-processors

The Customer authorizes these sub-processors: Vercel Inc. (hosting, application servers, and encrypted backup storage), MongoDB, Inc. (database), Resend (email delivery), Anthropic, PBC (AI classification of public social comment text, reply drafts, help answers and brand voice profiles; not used for LEO Operations data), ElevenLabs, Inc. (reading LEO Help answers aloud on request; receives the answer text only), and Twilio Inc. (delivery of text alerts to users who opt in; receives the mobile number and alert text). Enrichify will bind each sub-processor to data protection terms at least as protective as this DPA, remain responsible for their performance, and give at least 30 days' notice by email or in-product before adding or replacing a sub-processor. The Customer may object on reasonable data protection grounds; if the parties cannot resolve it, the Customer may terminate the affected service and receive a pro-rated refund.

## 6. Security measures

Enrichify maintains administrative, technical, and physical safeguards appropriate to the risk, including:

- Encryption in transit (TLS) and encryption of access tokens and mobile numbers at rest (AES-256-GCM)
- Hashed passwords and salted one-way hashing of platform item IDs
- Data minimization by design: no storage of comment or message text, author identity, direct messages, or private channels
- Team-level reporting with a minimum group size of 5 for LEO Operations
- Separate databases for each edition and per-customer data isolation in every query
- Role-based access for Customer users, with optional two-step sign-in; two-step sign-in required for the Enrichify administrative console
- Signed and verified webhooks, rate limiting, and abuse monitoring
- Logging of administrative and security events
- Encrypted backups, kept and used as described in section 3A and the Privacy Policy

## 7. Security incidents

Enrichify will notify the Customer without undue delay, and within 72 hours of confirming a breach of security that leads to unauthorized access to Customer personal information. The notice will describe what happened, the data affected, and the steps taken, and Enrichify will provide reasonable help with the Customer's own notification duties.

## 8. Audits

On written request no more than once a year, Enrichify will answer a reasonable security questionnaire and provide summaries of its security practices. Any on-site audit requires 30 days' notice, is at the Customer's cost, and is subject to confidentiality.

## 9. Deletion and return

Disconnecting a tool deletes its access token and, for LEO Operations, its stored timing data. On termination, the Customer may request an export within 30 days, after which Enrichify deletes Customer personal information from its live systems within 60 days, except acceptance records and data retained to comply with law. Backup copies are kept and used as described in section 3A; any restore deletes again, before the Service uses it, data that was deleted after the backup was made.

## 10. Location

Data is processed and stored in the United States.
