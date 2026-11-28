-- Catalogue schema. Created inside a fresh versioned schema (e.g. cat_20261128t101500) by build.
-- Publishing swaps that schema in as `catalogue` atomically. Search_path is set by the loader.

CREATE TABLE faculty (
  code text PRIMARY KEY,
  name text,
  course_count integer NOT NULL DEFAULT 0
);

CREATE TABLE subject (
  code text NOT NULL,                    -- e.g. EECS; the same code can exist in two faculties (AP/ECON, GL/ECON)
  faculty_code text NOT NULL REFERENCES faculty(code),
  name text,
  course_count integer NOT NULL DEFAULT 0,
  PRIMARY KEY (faculty_code, code)
);

-- One row per canonical course id ("LE/EECS 2030"). Fields come from the primary variant
-- (English preferred). Other credit/language variants live in course_variant and are linked, not merged.
CREATE TABLE course (
  id text PRIMARY KEY,
  faculty_code text NOT NULL REFERENCES faculty(code),
  subject_code text NOT NULL,
  number text NOT NULL,
  level smallint NOT NULL,
  title text NOT NULL,
  credits numeric(4,2),
  language text,
  description text NOT NULL DEFAULT '',
  raw_requirement_text text NOT NULL DEFAULT '',   -- verbatim lines; never deleted (specs/04 invariant)
  campuses text[] NOT NULL DEFAULT '{}',
  primary_pid text NOT NULL,
  variant_count smallint NOT NULL DEFAULT 1,
  -- provenance
  source_url text NOT NULL,
  retrieved_at timestamptz NOT NULL,
  calendar_year text NOT NULL,
  parser_version text NOT NULL,
  status text NOT NULL DEFAULT 'ok' CHECK (status IN ('ok', 'stale', 'quarantined', 'conflict')),
  -- full-text search
  search tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('simple', id || ' ' || subject_code || ' ' || number), 'A') ||
    setweight(to_tsvector('english', title), 'B') ||
    setweight(to_tsvector('english', description), 'D')
  ) STORED,
  FOREIGN KEY (faculty_code, subject_code) REFERENCES subject(faculty_code, code)
);
CREATE INDEX course_search_idx ON course USING gin (search);
CREATE INDEX course_subject_idx ON course (subject_code, number);
CREATE INDEX course_faculty_idx ON course (faculty_code);
CREATE INDEX course_level_idx ON course (level);

CREATE TABLE course_variant (
  pid text PRIMARY KEY,
  course_id text NOT NULL REFERENCES course(id),
  catalog_course_id text NOT NULL,          -- raw Kuali id, kept for re-fetching and audit
  title text NOT NULL,
  credits numeric(4,2),
  language text,
  is_primary boolean NOT NULL,
  source_url text NOT NULL,
  retrieved_at timestamptz NOT NULL
);
CREATE INDEX course_variant_course_idx ON course_variant (course_id);

-- Cross-list is not exclusion is not equivalence (specs/04). target_known = target exists in this catalogue.
CREATE TABLE course_relation (
  id serial PRIMARY KEY,
  from_course text NOT NULL REFERENCES course(id),
  to_course text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('crosslist', 'exclusion')),
  source_text text NOT NULL,
  target_known boolean NOT NULL
);
CREATE INDEX course_relation_from_idx ON course_relation (from_course);
CREATE INDEX course_relation_to_idx ON course_relation (to_course);

CREATE TABLE catalogue_meta (
  key text PRIMARY KEY,
  value text NOT NULL
);

-- Issues found while building: malformed ids, quarantined rows, unknown cross references.
CREATE TABLE build_issue (
  id serial PRIMARY KEY,
  severity text NOT NULL CHECK (severity IN ('error', 'warning')),
  code text NOT NULL,
  detail text NOT NULL
);

-- Structured requirements (specs/06). raw_text is always kept; parse_status says how far to trust tree.
CREATE TABLE requirement (
  id serial PRIMARY KEY,
  course_id text NOT NULL REFERENCES course(id),
  kind text NOT NULL CHECK (kind IN ('prerequisite', 'corequisite', 'prereq_or_coreq')),
  ord smallint NOT NULL,
  tree jsonb NOT NULL,
  parse_status text NOT NULL CHECK (parse_status IN ('structured', 'partial', 'unparsed')),
  raw_text text NOT NULL,
  parser_version text NOT NULL
);
CREATE INDEX requirement_course_idx ON requirement (course_id);

-- Reverse graph: from_course is required by to_course. firm = a structured course node;
-- not firm = the course was only mentioned inside text the parser did not structure.
CREATE TABLE course_unlock (
  from_course text NOT NULL REFERENCES course(id),
  to_course text NOT NULL REFERENCES course(id),
  kind text NOT NULL,
  firm boolean NOT NULL,
  PRIMARY KEY (from_course, to_course, kind)
);
CREATE INDEX course_unlock_to_idx ON course_unlock (to_course);
