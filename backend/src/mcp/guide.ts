/** What Claude reads to learn the API behind the office_api tool. */
export const API_GUIDE = `THE OFFICE API (paths for the office_api tool; JSON bodies; ids are UUIDs; dates YYYY-MM-DD; times are ISO 8601; the owner's time zone is Africa/Lagos)

DASHBOARD & SEARCH
GET /search?q=text                      Search everything (2+ characters)
GET /log/summary                        Streak and activity heatmap
GET /export                             Full backup of everything (large)

TASKS & CALENDAR (kind: task | event)
GET /tasks                              Open tasks + tasks done in the last week
GET /tasks?from=ISO&to=ISO              Calendar range (repeating items are returned once; their dates repeat)
POST /tasks      {title, kind?, description?, priority? low|medium|high, status? todo|active|done, startAt?, endAt?, allDay?, repeat? none|daily|weekdays|weekly|monthly, repeatUntil?, remindMinutes?, personId?, spaceId?, goalId?}
PATCH /tasks/:id {any of the above}      Mark done with {status:"done"}
DELETE /tasks/:id
GET /people | POST /people {name, color?} | PATCH /people/:id | DELETE /people/:id      People tasks and expenses are for ("isSelf" = the owner)

GOALS
GET /goals?year=2027                    Goals with progress, milestones, linked tasks and learning
GET /goals/:id
POST /goals      {title, year, description?, priority?, status? active|achieved|dropped, progress? 0-100, targetDate?, spaceId?}
PATCH /goals/:id | DELETE /goals/:id
POST /goals/:id/milestones {title} | PATCH /milestones/:id {title?, done?} | DELETE /milestones/:id

DAILY LOG
GET /log?from=YYYY-MM-DD&to=YYYY-MM-DD   Days with activity, entries, mood and reflection (max 93 days)
PUT /log/days/:day {reflection?, mood? 1-5}
POST /log/days/:day/entries {text} | DELETE /log/entries/:id

NOTES (content is HTML; text is the same as plain text)
GET /notes?spaceId=&folderId=  | GET /notes/:id
POST /notes      {title, content, text, spaceId?, folderId?, pinned?}
PATCH /notes/:id | DELETE /notes/:id
GET /notes/notepad | PUT /notes/notepad {content}

SPACES & FOLDERS
GET /spaces | GET /spaces/:id (with folders)
POST /spaces {name, description?, icon?, color?} | PATCH /spaces/:id | DELETE /spaces/:id
POST /spaces/:id/folders {name, parentId?} | PATCH /folders/:id | DELETE /folders/:id

LIBRARY (learning: kind article|video|course|book|document|link; status want|active|done)
GET /resources | GET /resources/preview?url=  (link preview)
POST /resources {title, kind?, url?, description?, author?, status?, progress? 0-100, notes?, spaceId?, folderId?, goalId?}
PATCH /resources/:id | DELETE /resources/:id

SHOPPING LIST
GET /shopping
POST /shopping {name, category?, quantity?, price?, currency?, size?, url?, notes?, priority?}
PATCH /shopping/:id | POST /shopping/:id/buy {count: 1 or -1} | DELETE /shopping/:id

EXPENSES (amounts in major units, e.g. 500 = ₦500; currency NGN|AED|USD|CNY|EUR|GBP)
GET /expenses?from=YYYY-MM-DD&to=YYYY-MM-DD   (max ~1 year)
GET /expenses/summary                   Totals per month and currency
POST /expenses {item, amount, day, currency?, categoryId?, personId?, note?}
PATCH /expenses/:id | DELETE /expenses/:id
GET /expense-categories | POST /expense-categories {name, color?} | PATCH /expense-categories/:id | DELETE /expense-categories/:id

VENTURES (Franklyn Group and its companies; kind group|company|product|brand; status idea|planning|building|launched)
GET /ventures
POST /ventures {name, parentId?, nameTbd?, kind?, tagline?, description?, status?, color?, icon?, services?: string[], spaceId?}
PATCH /ventures/:id | DELETE /ventures/:id

OPPORTUNITIES (events, scholarships, grants & pitches, fellowships, hackathons; dates YYYY-MM-DD, any may be null)
GET /opportunities
POST /opportunities {name, category?, type?, organiser?, location?, startDate?, endDate?, deadline?, dateStatus? confirmed|expected|tbc|rolling, description?, benefit?, cost?, eligibility?, students?, graduates?, region?, fit? very_high|high|medium|low, fitNote?, projectIdeas?, nextAction?, link?, status?, notes?}
PATCH /opportunities/:id   status: not_started|interested|preparing|applied|registered|attended|won|unsuccessful|skipped
POST /opportunities/import {rows: [...same fields]}   Adds or updates (keeps your status and notes)
POST /opportunities/:id/next-year   Copies it for next year's edition
DELETE /opportunities/:id

INBOX (contact-form messages)
GET /messages | PATCH /messages/:id {read} | DELETE /messages/:id
`;
