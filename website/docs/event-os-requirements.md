# Event OS: full feature list

This is a complete list of features the event management system (Event OS) needs. It covers running events from first idea to final report. It also shows what the website CMS connects to.

Each module lists the fields and the actions. Priorities: **P1** = needed in the first version, **P2** = next, **P3** = later.

---

## 1. Events (the core record) — P1

One record for each event. Everything else links to it.

**Fields**
- Name, short code (stable public code), internal reference.
- Event type: conference, convening, workshop, activation, gala, training, other.
- Status: idea, planning, confirmed, live, done, cancelled, postponed.
- Start date and time, end date and time, time zone.
- Venue name, address, city, country, map link, room or hall.
- Format: in person, online, hybrid. Online link and passcode (private).
- Short summary, full description, theme, objectives.
- Expected attendance, capacity, minimum number.
- Lead staff member, team members.
- Budget total, currency.
- Cover image, logo, brand colours.
- Public flag: show this event on the website or keep it private.
- Tags and categories.
- Notes and attachments.

**Actions**
- Create, copy, archive, cancel, postpone.
- Set the event to public or private.
- Copy from an event template.
- View a one-page event dashboard: countdown, registrations, tasks due, budget used.

---

## 2. Programme and agenda — P1

**Fields**
- Sessions: title, description, start time, end time, room or stage, track, session type (talk, panel, workshop, break, networking).
- Session chair or host, speakers (linked to speaker records).
- Capacity per session, sign-up required (yes or no).
- Public flag for each session (show on the website or keep internal).
- Live notes or run of show for the stage manager.
- Materials and slide files per session.

**Actions**
- Drag sessions on a day view to change time and room.
- Check for clashes: same speaker, same room, same staff member.
- Publish the public programme to the website as a draft.
- Print the run of show for the day.

---

## 3. Speakers and special guests — P1

**Fields**
- Name, title or role, organisation, short bio, long bio.
- Photo, email, phone, country.
- Speaker type: speaker, panellist, host, moderator, guest of honour, performer.
- Topics, preferred name, pronouns.
- Travel needed, accommodation needed, requirements.
- Status: invited, confirmed, declined, cancelled.
- Sessions linked.
- Public profile flag (send to website).

**Actions**
- Send invitation and confirmation messages from templates.
- Track confirmation and missing details.
- Send speaker briefing pack: dates, venue, schedule, contacts.
- Copy speaker to another event.

---

## 4. Tickets and registration setup — P1

**Fields**
- Ticket types: name, price, currency, quantity available, sales start and end date.
- Free or paid. Payment method: online payment, bank transfer, cash, invoice.
- Discount codes: code, amount or percent, limit, expiry.
- Per-ticket questions (for example dietary needs, accessibility, session choices).
- Registration open or closed, with a close date.
- Capacity and waitlist on or off.
- Confirmation message (custom text).
- Payment instructions (for bank transfer).
- Refund and transfer policy text.

**Actions**
- Pause or reopen ticket sales.
- Copy ticket types to another event.
- See sales by ticket type: sold, remaining, revenue.
- Mark a ticket as sold out on the website by itself when confirmed reaches capacity.

---

## 5. Registrations and guest list — P1

**Fields**
- Attendee: full name, email, phone, organisation, job title, country.
- Ticket type, amount paid, balance, payment status (unpaid, paid, refunded, partial).
- Registration date and source (website, manual entry, import, partner list).
- Answers to custom questions.
- Status: confirmed, waitlisted, cancelled, transferred, no-show, attended.
- Notes, tags, group or delegation name.
- Badge name, guest of someone.
- Check-in time.

**Actions**
- Add a registration by hand or import from a spreadsheet file.
- Search and filter by any field; save filters.
- Move a person from the waitlist to confirmed.
- Transfer a ticket to another person.
- Cancel, refund or mark as no-show.
- Send a message to one person or a selected group.
- Export the list as a spreadsheet file, with chosen columns.
- See live totals: confirmed, waitlisted, checked in, revenue.

---

## 6. Check-in and attendance — P1

**Fields**
- Check-in status and time, checked in by.
- Badge number or QR code per attendee.
- Walk-in record (name, email, phone, ticket type, paid or unpaid).
- Session attendance for each attendee (optional).

**Actions**
- Scan a QR code with a phone camera to check someone in.
- Search the guest list by name and check in by hand.
- Add a walk-in on the day.
- Print badges or name tags, single or in a batch.
- See live counts per room or entrance.
- Undo a check-in by mistake.

---

## 7. Seating and floor plan — P2

**Fields**
- Rooms and zones, tables with numbers and seat counts.
- Seat assignment per attendee, table host.
- Layout file or image per room.

**Actions**
- Assign seats by hand, drag and drop.
- Auto-assign by group, organisation or ticket type.
- Add or remove seats for a table.
- Print seating lists per table and place cards.

---

## 8. Communications — P1

**Fields**
- Message templates: name, subject, body with merge fields (name, event, date, venue, ticket, link).
- Scheduled messages: send time, audience (all, ticket type, confirmed only, waitlisted, speakers, staff).
- Log of every message sent: who, when, status, error.

**Actions**
- Send confirmation right after registration.
- Schedule reminders: one week before, one day before, joining details, thank-you after.
- Send to a filtered group.
- Preview a message before sending.
- Resend to people who failed.

**Rule to set once:** one system sends guest emails. If the Event OS sends reminders and joining details, the website sends only the instant confirmation.

---

## 9. Tasks and timelines — P1

**Fields**
- Task: title, description, owner, due date, priority, status (to do, doing, done, blocked).
- Checklist items inside a task.
- Linked area: venue, programme, speakers, sponsors, budget, comms, logistics.
- Templates per event type.

**Actions**
- Create tasks by hand or apply a task template.
- Assign an owner and due date; see overdue tasks first.
- List view and calendar view.
- Comments or activity notes on a task.
- Mark done and record who and when.

---

## 10. Team and roles — P1

**Fields**
- Staff members: name, email, role, phone.
- Event roles: event lead, programme, production, registration desk, finance, comms, volunteer.
- Shifts for event day: person, start, end, station.

**Actions**
- Add staff to an event and assign a role.
- Invite a staff member by email.
- Limit what each role can see and do (for example finance only for finance).

---

## 11. Suppliers and vendors — P2

**Fields**
- Supplier: name, category (venue, catering, sound, lighting, decor, transport, photography, security, printing, hotel), contact person, phone, email.
- Scope of work, agreed amount, deposit, balance, payment status.
- Key dates: order date, delivery date, arrival time, pick-up time.
- Contract or quote file.
- On-site contact and location.

**Actions**
- Add suppliers from a list or create new.
- Track delivery and payment status.
- Print supplier call sheet for the day.

---

## 12. Budget and costs — P2

**Fields**
- Line items: category, description, supplier (optional), planned amount, actual amount, paid amount, date.
- Income lines: ticket sales (from registrations), sponsor income, partner income, other.
- Currency per event.

**Actions**
- Show planned vs actual vs paid.
- Show profit or loss: income minus costs.
- Link sponsor income to sponsors, and ticket income to registrations.
- Export the budget as a spreadsheet file.
- Warn when actual spending passes the planned amount.

---

## 13. Sponsors and partners — P2

**Fields**
- Sponsor or partner: name, logo, level or package (title, gold, partner, media, in-kind), contact, phone, email.
- Agreed amount, paid amount, invoice number, payment status.
- Benefits promised: logo on backdrop, booth, speaking slot, social posts, banner, tickets.
- Host name, website link, public description.
- Deliverables status: to do, in progress, done.

**Actions**
- Track which promised benefits are delivered.
- Create a list of sponsors to show on the website and in print materials.

---

## 14. Venue and logistics — P2

**Fields**
- Rooms needed, layout style (theatre, rounds, boardroom), capacities.
- Equipment: projector, screens, sound, microphones, lighting, staging, internet.
- Furniture, power, accessibility needs.
- Transport: dates, times, vehicles, pickup points, passengers.
- Accommodation: hotel, room list, nights, booking status.
- Permits and approvals, insurance.
- Food and drink requirements from the registration answers.

**Actions**
- Attach quotes, layouts and permits.
- Prepare a venue checklist for setup and breakdown.
- Share a single call sheet for the day with all times and contacts.

---

## 15. Forms and documents — P2

**Fields**
- Custom form builder: questions (text, email, phone, choice, file upload, yes/no, number), required or optional, order.
- Forms needed: registration, call for abstracts, speaker request, volunteer sign-up, supplier quote, feedback, certificate request.
- Document files: waivers, invoices, receipts, certificates.
- Saved answers per person, linked to the attendee or supplier.

**Actions**
- Build a form once and reuse it.
- See submissions in one list and export them.
- Add a form to the public registration page.
- Mark a form open or closed.

---

## 16. Files and media — P2

**Fields**
- Folders per event: contracts, quotes, photos, slides, branding, permits, reports.
- File name, size, type, who uploaded, date, tags.
- Mark a photo or file as public (allowed to be used on the website).

**Actions**
- Upload many files at once.
- Preview images and documents.
- Share public photos and logos with the website CMS.

---

## 17. Calendar and reminders — P2

**Fields**
- All events, tasks, supplier deliveries, sessions and shifts on one calendar.
- Reminders per item: date and time, who receives them.

**Actions**
- Day, week and month views.
- See clashes across the team.
- Get a reminder by email for tasks due and deadlines.

---

## 18. Reports and analytics — P1 (simple) to P2 (full)

**Reports**
- Attendance: registered, confirmed, checked in, no-show rate.
- Registration funnel and source: website, import, partner, manual.
- Revenue: by ticket type, ticket sales vs sponsors, budget profit or loss.
- Ticket sales over time.
- Sponsors: promised vs paid.
- Suppliers: booked, delivered, paid.
- Post-event report: totals, attendance, countries, notes and links, for the website recap.

**Actions**
- Choose a date range.
- Export any report as a spreadsheet file or PDF.
- One click to send the public totals and recap text to the website as a draft.

---

## 19. Templates — P2

- Event templates: task list, budget categories, programme shape, ticket types, message schedule, supplier list for a given event type.
- Create a new event from a template in one step.
- Edit templates without changing past events.

---

## 20. Website CMS connection — P1

The Event OS is the owner of operations. The website CMS is the owner of public text. Set these rules and data links:

**Event OS owns (and sends to the website as draft or pending change)**
- Event name, dates, venue, city, status (including cancelled), format.
- Capacity, confirmed, waitlisted, checked in, tickets sold, registration open or closed.
- Public event page link and public booking page link.
- Public programme sessions and speakers (optional).
- After the event: public totals, outcome sentence, report link, video link (as a recap draft).
- Logo and public photos.

**Website CMS owns (and does not need back in the Event OS)**
- Public summary, description, notes, contacts, FAQs, host and sponsor strip, recap text publishing.
- Website photos and gallery.
- Homepage placement, SEO, forms not tied to an event, newsletter.

**Shared**
- Registrations created on the website arrive in the Event OS in real time (name, email, phone, organisation, ticket).
- Enquiries and applications can become leads or applicants in the Event OS.
- Sponsors: one list, shown on the website.

**Never sent to the website**
- Guest names and contact details, private joining links, passcodes, budgets, tasks, staff shifts, internal notes.

**Links between the two systems**
- Each event has a stable public code, so both systems point to the same event.
- The website shows an "Open in Event OS" button on each linked event.
- Each event has a live status label in the website: linked, not linked, changed in Event OS.
- The website can create an event in the Event OS as a draft, and pick an existing Event OS event to link to.

---

## 21. Access, security and data — P1

- User accounts: owner, manager, staff, volunteer, finance, read-only viewer.
- Each role sees only the modules it needs.
- Activity log: who changed what and when.
- Data export for events, registrations and guests.
- Restore a deleted record within a short period.
- Privacy: keep guest data only as long as needed, and let a person be removed on request.
- Connection keys and email keys stored as secrets, never shown in lists.

---

## 22. Settings — P1

- Organisation details: name, logo, address, registration number.
- Time zone, date format, currency.
- Email sender name and reply address.
- Connection to the website CMS (address and shared key, with a test button).
- Statuses, ticket types, task categories, supplier categories that follow the organisation's own words.
- Users and roles.

---

## Suggested build order

1. **First version (core):** events, programme, speakers, tickets and registration, guest list, check-in, simple tasks, simple reports, email confirmations, settings, website link basics. (P1)
2. **Second round:** seating, suppliers, budget, sponsors, logistics, forms, files, full reports, templates, calendar. (P2)
3. **Later:** session attendance, certificates, advanced analytics, mobile app or offline check-in. (P3)
