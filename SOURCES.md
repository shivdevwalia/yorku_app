# YorkU scrape sources

Official York University sources for the app, collected from the previous build (2026–2027 academic year).

## Scraped by the previous ingester

### Academic calendar (Kuali backend)

- Calendar front end: https://2026-2027.calendars.students.yorku.ca/academic-calendar
- Catalogue metadata: https://york.kuali.co/api/v1/catalog/public/catalogs/691dc968c6306e23358308fc
- Course index: https://york.kuali.co/api/v1/catalog/courses/691dc968c6306e23358308fc
- Lassonde-filtered index: https://york.kuali.co/api/v1/catalog/courses/691dc968c6306e23358308fc?q=LE%2F
- Course detail (per course): `https://york.kuali.co/api/v1/catalog/course/{catalogId}/{pid}`. Descriptions contain the prerequisite text.
- Program index (all faculties, 155 programs): `https://york.kuali.co/api/v1/catalog/programs/691dc968c6306e23358308fc`
- Program detail (per program, includes nested degree variants with requirement text): `https://york.kuali.co/api/v1/catalog/program/{catalogId}/{pid}`
- 2026–2027 catalog ID: `691dc968c6306e23358308fc` (changes each academic year)

### Lassonde program checklists

- Hub page (discover the file links from here): https://lassonde.yorku.ca/student-life/2026-2027-program-checklists

Files linked from the hub (35 at last scrape: 33 XLSX, 2 PDF):

| Program | File |
| --- | --- |
| BA Honours Computer Science | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BA-Hons-Computer-Science.xlsx |
| BA Ordinary Computer Science | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BA-Ordinary-Computer-Science.xlsx |
| BA Ordinary Digital Media | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BA-Digital-Media.xlsx |
| BA Spec. Hons Computer Science | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BA-Spec-Hons-Computer-Science.xlsx |
| BA Spec. Hons Computer Science (Software Development) | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BA-Spec-Hons-Computer-Science-SD.xlsx |
| BA Spec. Hons Cybersecurity | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BA-Spec-Hons-Cybersecurity.xlsx |
| BA Spec. Hons Digital Media (Arts) | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BA-Spec.-Hons-Digital-Media-DMA.xlsx |
| BA Spec. Hons Digital Media (Development) | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BA-Spec.-Hons-Digital-Media-DMD-1.xlsx |
| BA Spec. Hons Digital Media (Game Arts) | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BA-Spec.-Hons-Digital-Media-DMGA.xlsx |
| BASc Hons CSSD (Co-op, Optional Stream) (PDF) | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Hons-BASc-CSSD-Co-op-Optional-Stream-Degree-Checklist.pdf |
| BASc Ordinary CSSD (PDF) | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-BASc-CSSD-Degree-Checklist.pdf |
| BEng Civil | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BEng-CIVL.xlsx |
| BEng Computer | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BEng-CMPR-3.xlsx |
| BEng Electrical | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BEng-ELCT-2.xlsx |
| BEng Mechanical | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BEng-MECH-3.xlsx |
| BEng Mechatronics | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BEng-TRON-8.xlsx |
| BEng Software (Big Data) | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BEng-SFWR-BD-1.xlsx |
| BEng Software (General) | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BEng-SFWR-GS-1.xlsx |
| BEng Software (Security) | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BEng-SFWR-SE-1.xlsx |
| BEng Space | https://lassonde.yorku.ca/wp-content/uploads/SEChecklist_2026-2027-1.xlsx |
| BEng Space with Mechatronics Certificate | https://lassonde.yorku.ca/wp-content/uploads/SEChecklistwTronCertificate_2026-2027-1.xlsx |
| BSc Earth and Atmospheric Science | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BSc-Earth-Atmospheric-Science-1.xlsx |
| BSc Honours Computer Science | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BSc-Hons-Computer-Science.xlsx |
| BSc Honours Science | https://lassonde.yorku.ca/wp-content/uploads/Lassonde-BSc-Science-Sample-Honours-New.xlsx |
| BSc Ordinary Computer Science | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BSc-Ordinary-Computer-Science.xlsx |
| BSc Science | https://lassonde.yorku.ca/wp-content/uploads/Lassonde-BSc-Science-Sample-New.xlsx |
| BSc Spec. Hons Computer Science | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BSc-Spec-Hons-Computer-Science.xlsx |
| BSc Spec. Hons Computer Science (Software Development) | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BSc-Spec-Hons-Computer-Science-SD.xlsx |
| BSc Spec. Hons Cybersecurity | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-BSc-Spec-Hons-Cybersecurity.xlsx |
| BSc Spec. Hons Earth & Atmospheric Science (Atmospheric) | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-Specialized-Hons-BSc-Earth-and-Atmospheric-Science-Atmospheric-Science-Stream.xlsx |
| BSc Spec. Hons Earth & Atmospheric Science (Space) | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-Specialized-Hon-BSc-Earth-and-Atmospheric-Science-Space-Science-Stream.xlsx |
| First Year Engineering | https://lassonde.yorku.ca/wp-content/uploads/2026/11/2026-2027-First-Year-Checklist-BENG.xlsx |
| First Year Engineering (Winter Start) | https://lassonde.yorku.ca/wp-content/uploads/2026/11/2026-2027-First-Year-Checklist-BENG-Winter-Start.xlsx |
| iBA Honours Computer Science | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-iBA-Hons-Computer-Science.xlsx |
| iBSc Honours Computer Science | https://lassonde.yorku.ca/wp-content/uploads/2026-2027-Degree-Checklist-iBSc-Hons-Computer-Science.xlsx |

## Researched but not yet scraped

### Rules and course pages

- Lassonde faculty rules 2026–2027: https://2026-2027.calendars.students.yorku.ca/faculty-rules/lassonde-school-engineering
- MATH 1000-level courses: https://www.yorku.ca/science/mathstats/1000-level-courses/
- MATH 2000-level courses: https://www.yorku.ca/science/mathstats/2000-level-courses/
- Computer Engineering BEng: https://lassonde.yorku.ca/eecs/academics/undergraduate/future-students/computer-engineering-beng/
- Electrical Engineering BEng: https://lassonde.yorku.ca/eecs/academics/undergraduate/future-students/electrical-engineering-beng/
- Physics & Astronomy handbook 2026–27 (PDF): https://www.yorku.ca/science/physics/wp-content/uploads/sites/188/2026/09/PHAS_Handbook_20260909.pdf
- Lassonde academic support (calendar-year rules): https://lassonde.yorku.ca/student-life/academic-support
- Lassonde required advising: https://lassonde.yorku.ca/student-life/required-advising
- Lassonde student FAQ: https://lassonde.yorku.ca/student-life/frequently-asked-questions

### Timetables and scheduling

- Lassonde predetermined first-year timetable page: https://lassonde.yorku.ca/discover/cn1
- Sample timetables (PDF): https://lassonde.yorku.ca/wp-content/uploads/Sample-Timetables-4.pdf
- Courses / Class Schedule entry: https://w2prod.sis.yorku.ca/Apps/WebObjects/cdm.woa/wa/DirectAction/cds (redirected to Passport York login; returned Cloudflare 403 to anonymous requests)
- Advanced course search: https://w2prod.sis.yorku.ca/Apps/WebObjects/cdm.woa/wa/hiscrs (returned 403/410 to anonymous requests)
- Course timetable FAQ: https://registrar.yorku.ca/courses_site/faq.html
- 2026–2027 Fall/Winter enrolment dates: https://registrar.yorku.ca/enrol/dates/2026-2027/fall-winter
- Visual Schedule Builder guide: https://registrar.yorku.ca/enrol/guide/vsb

### Other registrar pages (reference)

- Degree Progress Report (requires login): https://myacademicrecord.students.yorku.ca/degree-progress-report
- Applying to graduate: https://registrar.yorku.ca/graduation/apply

### Rights and usage

- Copyright: administration of York websites: https://copyright.info.yorku.ca/administration-of-york-websites/
- Copyright FAQ: https://copyright.info.yorku.ca/faq/
- Privacy and legal: https://www.yorku.ca/privacyandlegal/
