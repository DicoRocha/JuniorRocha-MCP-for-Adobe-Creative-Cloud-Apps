import { describe, expect, it } from "vitest";
import { appsFromFlags, parseEnabledAppsArg } from "../../src/index.js";

describe("app checkboxes of the extension settings", () => {
  it("lists the ticked apps; none set means the old setting applies", () => {
    expect(appsFromFlags({})).toBeUndefined();
    const env = {
      JRADB_MCP_APP_PHOTOSHOP: "true",
      JRADB_MCP_APP_ILLUSTRATOR: "false",
      JRADB_MCP_APP_INDESIGN: "true",
      JRADB_MCP_APP_LIGHTROOM: "false",
      JRADB_MCP_APP_AFTER_EFFECTS: "false",
      JRADB_MCP_APP_PREMIERE: "false"
    };
    const raw = appsFromFlags(env);
    expect(parseEnabledAppsArg(raw).sort()).toEqual(["indesign", "photoshop"]);
  });

  it("all unticked loads every app instead of none", () => {
    expect(appsFromFlags({ JRADB_MCP_APP_PHOTOSHOP: "false", JRADB_MCP_APP_PREMIERE: "false" })).toBe("all");
  });
});
