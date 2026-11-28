import { describe, expect, it } from "vitest";
import { courseQueryString, parseCourseQuery } from "./params";
import { buildWhere, prefixQuery } from "./queries";
import { courseSlug, slugToId } from "./types";

describe("slugs", () => {
  it("round-trips canonical ids", () => {
    for (const id of ["LE/EECS 2030", "AP/IT 2030", "SC/PHYS 1010A"]) {
      expect(slugToId(courseSlug(id))).toBe(id);
    }
  });
  it("rejects malformed slugs", () => {
    for (const s of ["", "LE-EECS", "x-y-z", "LE-EECS-20", "../etc/passwd", "LE-EECS-2030-9"]) {
      expect(slugToId(s)).toBeNull();
    }
  });
});

describe("parseCourseQuery", () => {
  it("keeps valid params and normalizes case", () => {
    expect(parseCourseQuery({ q: " eecs ", faculty: "le", subject: "eecs", level: "2", credits: "3", sort: "title", page: "2" })).toEqual({
      q: "eecs",
      faculty: "LE",
      subject: "EECS",
      level: 2,
      credits: "3.00",
      sort: "title",
      page: 2,
    });
  });
  it("drops invalid values instead of passing them on", () => {
    expect(parseCourseQuery({ faculty: "LEX", subject: "1;DROP", level: "99", credits: "abc", sort: "evil", page: "-3" })).toEqual({});
  });
  it("serializes without defaults and round-trips", () => {
    const q = parseCourseQuery({ q: "calc", faculty: "SC", page: "3" });
    const qs = courseQueryString(q);
    expect(qs).toBe("?q=calc&faculty=SC&page=3");
    expect(courseQueryString(q, { page: 1 })).toBe("?q=calc&faculty=SC");
  });
});

describe("buildWhere", () => {
  it("uses placeholders only, never inlining user text", () => {
    const evil = "x'; DROP TABLE course; --";
    const { sql, params } = buildWhere({ q: evil, subject: "EECS" });
    expect(sql).not.toContain("DROP");
    expect(params).not.toContain(evil);
    expect(params.join(" ")).not.toMatch(/[';]/);
  });
  it("matches word prefixes", () => {
    expect(prefixQuery("algo des")).toBe("algo:* & des:*");
    expect(prefixQuery("  !!  ")).toBe("");
    const { sql } = buildWhere({ q: "!!" });
    expect(sql).toContain("false");
  });
  it("treats code-like input as a code prefix search", () => {
    const { sql, params } = buildWhere({ q: "LE/EECS 20" });
    expect(sql).toContain("faculty_code =");
    expect(params).toEqual(expect.arrayContaining(["LE", "EECS%", "20%"]));
  });
  it("has no where clause without filters", () => {
    expect(buildWhere({}).sql).toBe("");
  });
});
